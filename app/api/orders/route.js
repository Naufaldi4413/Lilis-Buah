import crypto from 'crypto';
import { db, rp } from '@/lib/db';
import { currentUser } from '@/lib/auth';
import { ensureMethods, available } from '@/lib/payments';
import { LIMITS, getIp, sameOrigin, normalizePhone, rateLimit, waitText, isBlocked, findOrder, maintenance } from '@/lib/security';
import { otpRequired, isPhoneVerified } from '@/lib/otp';
import { readToken } from '@/lib/token';
import { NextResponse } from 'next/server';
export const dynamic = 'force-dynamic';

const fail = (m, s = 400, extra = {}) => NextResponse.json({ error: m, ...extra }, { status: s });
const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // tanpa 0/O/1/I agar mudah dibaca
const newCode = () => 'LB' + Array.from(crypto.randomBytes(6), (b) => ALPHA[b % ALPHA.length]).join('');

export async function POST(req) {
  if (!sameOrigin(req)) return fail('Permintaan ditolak', 403);
  const ip = getIp(req);
  const lim = await rateLimit(`order:ip:${ip}`, LIMITS.orderPerIpHour, 3600);
  if (!lim.ok) return fail(`Terlalu banyak pesanan dari jaringan ini. Coba lagi dalam ${waitText(lim.retryAfter)}.`, 429);
  const d = await req.json().catch(() => null);
  if (!d || typeof d !== 'object') return fail('Data tidak valid');

  // 1) lapisan anti-bot: kolom jebakan (honeypot) + token waktu dari server
  if (d.website) return fail('Permintaan ditolak', 403);
  const ft = await readToken('form', d.ft);
  if (!ft) return fail('Halaman sudah kedaluwarsa. Muat ulang halaman lalu coba lagi.', 400);
  if (Date.now() - (ft.exp - 6 * 3600e3) < LIMITS.minFillSeconds * 1000) return fail('Terlalu cepat. Periksa data pesananmu lalu kirim lagi.', 429);

  // 2) validasi data
  const name = String(d.name || '').trim().replace(/\s+/g, ' '), address = String(d.address || '').trim();
  const phone = normalizePhone(d.phone);
  if (name.length < 3 || name.length > 80 || /https?:|www\./i.test(name)) return fail('Nama penerima tidak valid');
  if (!phone) return fail('Nomor HP tidak valid. Contoh: 081234567890');
  if (address.length < 10 || address.length > 300) return fail('Alamat pengiriman harus lengkap (10-300 karakter)');
  if (!Array.isArray(d.items) || !d.items.length || d.items.length > LIMITS.maxLines) return fail('Keranjang tidak valid');
  const want = new Map();
  for (const it of d.items) {
    const id = Number(it?.id), qty = Number(it?.qty);
    if (!Number.isInteger(id) || id <= 0 || !Number.isInteger(qty) || qty < 1 || qty > LIMITS.maxQty) return fail(`Jumlah per produk harus 1-${LIMITS.maxQty}`);
    want.set(id, (want.get(id) || 0) + qty);
  }
  if ([...want.values()].some((q) => q > LIMITS.maxQty)) return fail(`Jumlah per produk maksimal ${LIMITS.maxQty}`);

  // 3) daftar blokir
  if (await isBlocked(phone, ip)) return fail('Pesanan tidak dapat diproses. Hubungi penjual.', 403);

  // 4) verifikasi nomor HP (OTP WhatsApp)
  if (otpRequired() && !(await isPhoneVerified(phone))) return fail('Verifikasi nomor HP dulu sebelum memesan.', 403, { needVerify: true });

  const pm = (await ensureMethods()).find((m) => m.key === d.method);
  if (!pm || !available(pm)) return fail('Pilih metode pembayaran yang tersedia');

  // 5) batas per nomor HP
  const [today, pending, activeCod] = await Promise.all([
    db.order.count({ where: { phone, createdAt: { gte: new Date(Date.now() - 864e5) } } }),
    db.order.count({ where: { phone, status: 'MENUNGGU_PEMBAYARAN', method: { not: 'COD' } } }),
    db.order.count({ where: { phone, method: 'COD', status: { in: ['DIPROSES', 'DIKIRIM'] } } }),
  ]);
  if (today >= LIMITS.orderPerPhoneDay) return fail('Nomor ini sudah mencapai batas pesanan harian. Coba lagi besok.', 429);
  if (pending >= LIMITS.pendingPerPhone) return fail('Masih ada pesanan yang belum dibayar. Selesaikan atau tunggu pesanan itu kedaluwarsa dulu.');
  if (pm.key === 'COD' && activeCod >= LIMITS.activeCodPerPhone) return fail('Masih ada pesanan COD yang belum selesai. Selesaikan dulu atau gunakan QRIS/Transfer.');

  const user = await currentUser();
  await maintenance(); // bersihkan pesanan kedaluwarsa (maks. sekali per 10 menit)
  try {
    const order = await db.$transaction(async (tx) => {
      let subtotal = 0; const rows = [];
      for (const [id, qty] of want) {
        const p = await tx.product.findUnique({ where: { id } });
        if (!p || p.archived) throw new Error('Ada produk yang sudah tidak tersedia');
        // pengurangan stok atomik: gagal jika stok sudah diambil pesanan lain
        const u = await tx.product.updateMany({ where: { id, stock: { gte: qty } }, data: { stock: { decrement: qty } } });
        if (u.count !== 1) throw new Error(`Stok ${p.name} tidak cukup`);
        subtotal += p.price * qty; rows.push({ productId: id, qty, price: p.price });
      }
      let discount = 0, vcode = '';
      const vin = String(d.voucher || '').trim();
      if (vin) {
        const v = await tx.voucher.findUnique({ where: { code: vin.toUpperCase() } });
        if (!v || !v.active) throw new Error('Kode voucher tidak valid');
        if (await tx.order.findFirst({ where: { phone, voucher: v.code, status: { not: 'DIBATALKAN' } } })) throw new Error('Voucher ini sudah pernah kamu pakai');
        discount = Math.floor((subtotal * v.percent) / 100); vcode = v.code;
        await tx.voucher.update({ where: { id: v.id }, data: { used: { increment: 1 } } });
      }
      const total = subtotal - discount;
      if (total > LIMITS.orderMax) throw new Error(`Nilai pesanan maksimal ${rp(LIMITS.orderMax)}. Hubungi penjual untuk pesanan besar.`);
      if (pm.key === 'COD' && total > LIMITS.codMax) throw new Error(`Pesanan COD maksimal ${rp(LIMITS.codMax)}. Gunakan QRIS atau Transfer untuk nominal lebih besar.`);
      const code = newCode();
      const o = await tx.order.create({ data: { code, name, phone, address, subtotal, discount, voucher: vcode, total, method: pm.key, status: pm.key === 'COD' ? 'DIPROSES' : 'MENUNGGU_PEMBAYARAN', userId: user?.id, verified: otpRequired(), ip, items: { create: rows } } });
      await tx.stockLog.createMany({ data: rows.map((r) => ({ productId: r.productId, type: 'KELUAR', qty: r.qty, note: 'Pesanan ' + code })) });
      return o;
    });
    return NextResponse.json({ code: order.code, phone });
  } catch (e) {
    const known = /Stok|produk|voucher|Voucher|maksimal/.test(e.message);
    if (!known) console.error('order gagal', e);
    return fail(known ? e.message : 'Pesanan gagal dibuat, coba lagi');
  }
}

export async function GET(req) {
  const ip = getIp(req); const q = new URL(req.url).searchParams;
  const code = (q.get('code') || '').trim().toUpperCase();
  for (const [k, max] of [[`cek:ip:${ip}`, 30], [`cek:code:${code}`, 10]]) {
    const r = await rateLimit(k, max, 600);
    if (!r.ok) return fail(`Terlalu banyak percobaan. Coba lagi dalam ${waitText(r.retryAfter)}.`, 429);
  }
  const o = await findOrder(code, q.get('phone'), { items: { include: { product: true } }, reviews: true });
  if (!o) return fail('Pesanan tidak ditemukan', 404);
  const pm = (await ensureMethods()).find((m) => m.key === o.method);
  const { ip: _ip, verified: _v, ...safe } = o; // data internal tidak dikirim ke pembeli
  return NextResponse.json({ ...safe, pay: pm ? { key: pm.key, label: pm.label, note: pm.note, image: pm.image, bank: pm.bank, accountNo: pm.accountNo, accountName: pm.accountName } : null });
}
