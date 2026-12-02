import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getIp, sameOrigin, rateLimit, findOrder, waitText } from '@/lib/security';
const bad = (m, s = 400) => NextResponse.json({ error: m }, { status: s });

function cleanUrl(v) {
  try { const u = new URL(String(v || '').trim()); return u.protocol === 'https:' && u.href.length <= 500 ? u.href : ''; } catch { return ''; }
}

export async function POST(req) {
  if (!sameOrigin(req)) return bad('Permintaan ditolak', 403);
  const ip = getIp(req);
  const lim = await rateLimit(`proof:ip:${ip}`, 15, 3600);
  if (!lim.ok) return bad(`Terlalu banyak percobaan. Coba lagi dalam ${waitText(lim.retryAfter)}.`, 429);
  const d = await req.json().catch(() => ({}));
  const o = await findOrder(d.code, d.phone);
  if (!o) return bad('Pesanan tidak ditemukan', 404);
  const lc = await rateLimit(`proof:code:${o.code}`, 5, 3600);
  if (!lc.ok) return bad('Bukti pembayaran terlalu sering diganti. Coba lagi nanti.', 429);
  if (o.method === 'COD') return bad('Pesanan COD dibayar di tempat, tidak perlu bukti bayar');
  if (o.status !== 'MENUNGGU_PEMBAYARAN') return bad('Pesanan sudah tidak menunggu pembayaran');
  const proof = cleanUrl(d.proof);
  if (!proof) return bad('URL bukti pembayaran harus diawali https:// (maks. 500 karakter)');
  await db.order.update({ where: { id: o.id }, data: { proof } });
  return NextResponse.json({ ok: true });
}
