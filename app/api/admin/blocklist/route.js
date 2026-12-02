import { db } from '@/lib/db';
import { normalizePhone } from '@/lib/security';
import { NextResponse } from 'next/server';
const bad = (m) => NextResponse.json({ error: m }, { status: 400 });
export async function POST(req) {
  const d = await req.json().catch(() => ({}));
  const type = d.type === 'IP' ? 'IP' : 'PHONE';
  const value = type === 'PHONE' ? normalizePhone(d.value) : String(d.value || '').trim().slice(0, 64);
  if (!value) return bad(type === 'PHONE' ? 'Nomor HP tidak valid' : 'Alamat IP wajib diisi');
  try { await db.blocked.create({ data: { type, value, reason: String(d.reason || '').trim().slice(0, 200) } }); }
  catch { return bad('Sudah ada di daftar blokir'); }
  return NextResponse.json({ ok: true, message: `${value} diblokir` });
}
