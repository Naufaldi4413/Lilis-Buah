import { NextResponse } from 'next/server';
import { makeToken } from '@/lib/token';
export const dynamic = 'force-dynamic';
// token waktu: server memastikan form checkout tidak terkirim terlalu cepat (ciri bot)
export async function GET() {
  return NextResponse.json({ ft: await makeToken('form', 'f', 6 * 3600e3) }, { headers: { 'Cache-Control': 'no-store' } });
}
