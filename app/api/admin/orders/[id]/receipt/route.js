import { db } from '@/lib/db';
import { canReceipt } from '@/lib/receipt';
import { NextResponse } from 'next/server';
const bad = (m, s = 400) => NextResponse.json({ error: m }, { status: s });

// Admin menerbitkan struk: setelah ini pelanggan bisa melihat & mencetaknya dari akunnya.
export async function POST(_req, { params }) {
  const o = await db.order.findUnique({ where: { id: +params.id } });
  if (!o) return bad('Pesanan tidak ditemukan', 404);
  if (!canReceipt(o)) return bad('Struk hanya bisa diterbitkan untuk pesanan yang sudah dibayar / diproses.');
  if (!o.userId) return bad('Pesanan ini dibuat sebagai tamu (tanpa akun), jadi tidak ada akun pelanggan yang bisa menerima struk. Cetak saja dan berikan langsung ke pelanggan.');
  await db.order.update({ where: { id: o.id }, data: { receiptAt: new Date() } });
  return NextResponse.json({ ok: true, message: 'Struk sudah tampil di akun pelanggan.' });
}

// Tarik kembali struk dari akun pelanggan.
export async function DELETE(_req, { params }) {
  const o = await db.order.findUnique({ where: { id: +params.id } });
  if (!o) return bad('Pesanan tidak ditemukan', 404);
  await db.order.update({ where: { id: o.id }, data: { receiptAt: null } });
  return NextResponse.json({ ok: true });
}
