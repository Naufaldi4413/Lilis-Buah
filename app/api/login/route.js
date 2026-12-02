import { NextResponse } from 'next/server';
import { adminCredentialsOk, adminToken, cookieOpts, ADMIN_MAX_AGE } from '@/lib/auth';
import { getIp, sameOrigin, rateLimit, waitText } from '@/lib/security';

export async function POST(req) {
  if (!sameOrigin(req)) return NextResponse.json({ error: 'Permintaan ditolak' }, { status: 403 });
  const lim = await rateLimit(`login:ip:${getIp(req)}`, 10, 900);
  if (!lim.ok) return NextResponse.json({ error: `Terlalu banyak percobaan masuk. Coba lagi dalam ${waitText(lim.retryAfter)}.` }, { status: 429 });
  const { username, password } = await req.json().catch(() => ({}));
  if (!adminCredentialsOk(username, password)) return NextResponse.json({ error: 'Username atau password salah' }, { status: 401 });
  const res = NextResponse.json({ ok: true });
  res.cookies.set('admin', await adminToken(), cookieOpts(ADMIN_MAX_AGE)); return res;
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete('admin');
  return res;
}
