import { db } from '@/lib/db';
import { getIp, sameOrigin, rateLimit, findOrder } from '@/lib/security';
import { NextResponse } from 'next/server';
const bad = (m, s = 400) => NextResponse.json({ error: m }, { status: s });
export async function POST(req) {
  if (!sameOrigin(req)) return bad('Permintaan ditolak', 403);
  const lim = await rateLimit(`review:ip:${getIp(req)}`, 20, 3600);
  if (!lim.ok) return bad('Terlalu banyak percobaan. Coba lagi nanti.', 429);
  const d = await req.json().catch(() => ({})); const rating = +d.rating;
  const o = await findOrder(d.code, d.phone, { items: true });
  if (!o) return bad('Pesanan tidak ditemukan');
  if (o.status !== 'SELESAI') return bad('Ulasan hanya bisa diisi setelah pesanan selesai');
  if (!o.items.some((i) => i.productId === +d.productId)) return bad('Produk tidak ada di pesanan');
  if (!(rating >= 1 && rating <= 5)) return bad('Rating 1-5');
  try { await db.review.create({ data: { orderId: o.id, productId: +d.productId, name: o.name, rating, comment: String(d.comment || '').slice(0, 500) } }); }
  catch { return bad('Produk ini sudah kamu ulas'); }
  return NextResponse.json({ ok: true });
}
