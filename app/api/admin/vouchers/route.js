import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
export async function POST(req) {
  const f = await req.formData(); const percent = +f.get('percent');
  if (!(percent > 0 && percent <= 100)) return NextResponse.json({ error: 'Diskon 1-100%' }, { status: 400 });
  try { await db.voucher.create({ data: { code: String(f.get('code')).trim().toUpperCase(), title: f.get('title'), percent } }); }
  catch { return NextResponse.json({ error: 'Kode sudah dipakai' }, { status: 400 }); }
  return NextResponse.json({ ok: true });
}
