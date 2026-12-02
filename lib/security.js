import { db } from './db';

// Batas-batas anti pesanan fiktif. Semua bisa diubah lewat environment variable.
const num = (v, d) => (Number.isFinite(+v) && +v > 0 ? +v : d);
export const LIMITS = {
  orderPerIpHour: num(process.env.ORDER_PER_IP_HOUR, 8),       // pesanan per IP per jam
  orderPerPhoneDay: num(process.env.ORDER_PER_PHONE_DAY, 3),   // pesanan per nomor HP per 24 jam
  pendingPerPhone: num(process.env.PENDING_PER_PHONE, 2),      // pesanan belum dibayar yang boleh menumpuk
  activeCodPerPhone: num(process.env.ACTIVE_COD_PER_PHONE, 1), // COD yang belum selesai
  codMax: num(process.env.COD_MAX, 500000),                    // nilai maksimal pesanan COD (Rp)
  orderMax: num(process.env.MAX_ORDER_TOTAL, 5000000),         // nilai maksimal satu pesanan (Rp)
  maxQty: 50, maxLines: 20,
  unpaidHours: num(process.env.UNPAID_HOURS, 24),              // pesanan belum dibayar dibatalkan otomatis setelah ... jam
  minFillSeconds: 3,                                           // form yang terkirim lebih cepat dari ini dianggap bot
};

// IP asli pengunjung. Netlify mengisi x-nf-client-connection-ip, header ini tidak bisa dipalsukan klien.
export function getIp(req) {
  const h = req.headers;
  return (h.get('x-nf-client-connection-ip') || (h.get('x-forwarded-for') || '').split(',')[0] || h.get('x-real-ip') || 'unknown').trim().slice(0, 64);
}

// permintaan dari browser harus berasal dari situs ini (anti CSRF / form dari situs lain)
export function sameOrigin(req) {
  const o = req.headers.get('origin');
  if (!o) return true;
  try { return new URL(o).host === (req.headers.get('x-forwarded-host') || req.headers.get('host')); } catch { return false; }
}

// 0812-3456-7890 / +62 812 3456 7890 / 62812... -> 081234567890 ('' jika tidak valid)
export function normalizePhone(raw) {
  let d = String(raw || '').replace(/\D/g, '');
  if (d.startsWith('62')) d = '0' + d.slice(2);
  else if (d.startsWith('8')) d = '0' + d;
  return /^08\d{8,11}$/.test(d) ? d : '';
}

// Pembatasan laju. Tersimpan di database karena hosting serverless tidak punya memori bersama.
export async function rateLimit(key, max, windowSec) {
  const now = new Date();
  const resetAt = new Date(now.getTime() + windowSec * 1000);
  let row = await db.rateLimit.findUnique({ where: { key } });
  if (!row || row.resetAt <= now) {
    try { await db.rateLimit.upsert({ where: { key }, create: { key, count: 1, resetAt }, update: { count: 1, resetAt } }); return { ok: true }; }
    catch { row = await db.rateLimit.findUnique({ where: { key } }); if (!row) return { ok: true }; }
  }
  const r = await db.rateLimit.update({ where: { key }, data: { count: { increment: 1 } } });
  if (r.count > max) return { ok: false, retryAfter: Math.max(1, Math.ceil((r.resetAt - now) / 1000)) };
  return { ok: true };
}
export const waitText = (s) => (s >= 3600 ? `${Math.ceil(s / 3600)} jam` : s >= 60 ? `${Math.ceil(s / 60)} menit` : `${s} detik`);

export async function isBlocked(phone, ip) {
  const or = [];
  if (phone) or.push({ type: 'PHONE', value: phone });
  if (ip && ip !== 'unknown') or.push({ type: 'IP', value: ip });
  return or.length ? !!(await db.blocked.findFirst({ where: { OR: or } })) : false;
}

// Cari pesanan lewat kode + no. HP (no. HP lama yang belum ternormalisasi tetap bisa ditemukan)
export function findOrder(code, phone, include) {
  const raw = String(phone || '').trim();
  const n = normalizePhone(raw);
  const phones = [...new Set([raw, n].filter(Boolean))];
  const c = String(code || '').trim().toUpperCase();
  if (!c || !phones.length) return null;
  return db.order.findFirst({ where: { code: c, phone: { in: phones } }, include });
}

// Batalkan pesanan: kembalikan stok & kuota voucher. Aman dipanggil dua kali (hanya sekali yang berlaku).
export async function cancelOrder(tx, order, note = 'Pesanan dibatalkan') {
  const r = await tx.order.updateMany({ where: { id: order.id, status: { not: 'DIBATALKAN' } }, data: { status: 'DIBATALKAN' } });
  if (r.count === 0) return false;
  const items = order.items || (await tx.orderItem.findMany({ where: { orderId: order.id } }));
  for (const i of items) await tx.product.update({ where: { id: i.productId }, data: { stock: { increment: i.qty } } });
  if (items.length) await tx.stockLog.createMany({ data: items.map((i) => ({ productId: i.productId, type: 'MASUK', qty: i.qty, note: `${note} ${order.code}` })) });
  if (order.voucher) await tx.voucher.updateMany({ where: { code: order.voucher, used: { gt: 0 } }, data: { used: { decrement: 1 } } });
  return true;
}

// Pesanan non-COD yang tidak dibayar & tidak ada bukti dalam X jam dibatalkan otomatis (stok kembali).
// Dipanggil "malas" dari lalu lintas biasa, maksimal sekali tiap 10 menit.
export async function maintenance() {
  try {
    if (!(await rateLimit('maintenance', 1, 600)).ok) return;
    const cutoff = new Date(Date.now() - LIMITS.unpaidHours * 3600e3);
    const stale = await db.order.findMany({ where: { status: 'MENUNGGU_PEMBAYARAN', method: { not: 'COD' }, proof: '', createdAt: { lt: cutoff } }, include: { items: true }, take: 50 });
    for (const o of stale) await db.$transaction((tx) => cancelOrder(tx, o, 'Kedaluwarsa, belum dibayar'));
    const old = new Date(Date.now() - 864e5);
    await db.rateLimit.deleteMany({ where: { resetAt: { lt: old } } });
    await db.otp.deleteMany({ where: { createdAt: { lt: old } } });
  } catch (e) { console.error('maintenance', e); }
}
