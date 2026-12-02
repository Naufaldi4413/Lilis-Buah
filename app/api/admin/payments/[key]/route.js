import { db } from '@/lib/db';
import { ensureMethods, isQR } from '@/lib/payments';
import { NextResponse } from 'next/server';
const bad = (m) => NextResponse.json({ error: m }, { status: 400 });
export async function PATCH(req, { params }) {
  await ensureMethods();
  const m = await db.paymentMethod.findUnique({ where: { key: params.key } });
  if (!m) return bad('Metode tidak ditemukan');
  try {
    const body = await req.json();
    if (body.removeImage) {
      await db.paymentMethod.update({ where: { id: m.id }, data: { image: '' } });
      return NextResponse.json({ ok: true });
    }
    const label = (body.label || '').trim();
    if (!label) return bad('Nama metode wajib diisi');
    const data = { label, note: body.note || '', enabled: !!body.enabled };
    if (m.key === 'TRANSFER') Object.assign(data, { bank: (body.bank || '').trim(), accountNo: (body.accountNo || '').trim(), accountName: (body.accountName || '').trim() });
    if (isQR(m.key)) {
      const phone = (body.accountNo || '').trim();
      if (!/^[0-9+\-\s]{8,20}$/.test(phone)) return bad('Nomor telepon e-wallet tidak valid. Contoh: 081234567890');
      Object.assign(data, { bank: (body.bank || '').trim(), accountNo: phone, accountName: (body.accountName || '').trim() });
      if (body.image) data.image = body.image;
    }
    await db.paymentMethod.update({ where: { id: m.id }, data });
  } catch (e) { return bad(e.message); }
  return NextResponse.json({ ok: true });
}
