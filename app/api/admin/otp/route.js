import { NextResponse } from 'next/server';
import { provider, listManualRequests } from '@/lib/otp';
export const dynamic = 'force-dynamic';
// dipakai panel "Permintaan kode verifikasi" di dashboard admin (dilindungi middleware admin)
export async function GET() {
  if (provider() !== 'manual') return NextResponse.json({ manual: false, items: [] });
  return NextResponse.json({ manual: true, items: await listManualRequests() });
}
