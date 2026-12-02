import { ensureMethods, available } from '@/lib/payments';
import { maintenance } from '@/lib/security';
import { NextResponse } from 'next/server';
export const dynamic = 'force-dynamic';
export async function GET() {
  await maintenance(); // batalkan otomatis pesanan yang tidak dibayar (maks. sekali per 10 menit)
  const list = (await ensureMethods()).filter(available).map(({ key, label, note }) => ({ key, label, note }));
  return NextResponse.json(list);
}
