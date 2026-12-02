import { NextResponse } from 'next/server';
import { issueManualCode, dismissManualRequest } from '@/lib/otp';
const bad = (m, s = 400) => NextResponse.json({ error: m }, { status: s });

// admin membuat (atau membuat ulang) kode verifikasi
export async function POST(_req, { params }) {
  const id = +params.id; if (!id) return bad('ID tidak valid');
  const r = await issueManualCode(id);
  if (r.error) return bad(r.error, 404);
  return NextResponse.json(r);
}
// admin mengabaikan permintaan (misalnya nomor mencurigakan)
export async function DELETE(_req, { params }) {
  await dismissManualRequest(+params.id);
  return NextResponse.json({ ok: true });
}
