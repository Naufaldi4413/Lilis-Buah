import { db, STATUS } from '@/lib/db';
import { cancelOrder } from '@/lib/security';
import { NextResponse } from 'next/server';
const bad = (m, s = 400) => NextResponse.json({ error: m }, { status: s });

export async function PATCH(req, { params }) {
  const { status } = await req.json().catch(() => ({})); const id = +params.id;
  if (!STATUS.includes(status)) return bad('Status tidak valid');
  const o = await db.order.findUnique({ where: { id }, include: { items: true } });
  if (!o) return bad('Pesanan tidak ditemukan', 404);
  if (o.status === status) return NextResponse.json({ ok: true });
  // pesanan batal / selesai sudah final (stok sudah dikembalikan atau barang sudah terkirim)
  if (o.status === 'DIBATALKAN') return bad('Pesanan yang dibatalkan tidak bisa dibuka lagi. Minta pembeli membuat pesanan baru.');
  if (o.status === 'SELESAI') return bad('Pesanan yang sudah selesai tidak bisa diubah');
  // verifikasi pembayaran: non-COD wajib ada bukti bayar sebelum diproses / dikirim
  if (o.method !== 'COD' && !o.proof && ['DIPROSES', 'DIKIRIM', 'SELESAI'].includes(status)) return bad('Belum ada bukti pembayaran. Pesanan tidak bisa diproses sebelum pembeli mengirim bukti dan kamu memeriksanya.');
  if (status === 'DIBATALKAN') await db.$transaction((tx) => cancelOrder(tx, o, 'Dibatalkan admin'));
  else await db.order.update({ where: { id }, data: { status } });
  return NextResponse.json({ ok: true });
}
