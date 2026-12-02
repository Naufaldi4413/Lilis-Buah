import { db } from '@/lib/db';
import { currentUser, hash, check, sessionValue, adminCredentialsOk, adminToken, cookieOpts, USER_MAX_AGE, ADMIN_MAX_AGE } from '@/lib/auth';
import { getIp, sameOrigin, rateLimit, waitText, normalizePhone } from '@/lib/security';
import { NextResponse } from 'next/server';
const bad = (m, s = 400) => NextResponse.json({ error: m }, { status: s });
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const byEmail = (email) => db.user.findFirst({ where: { email: { equals: email, mode: 'insensitive' } } });

export async function GET() {
  const u = await currentUser();
  return NextResponse.json({ user: u ? { name: u.name, phone: u.phone, address: u.address } : null });
}
export async function POST(req) {
  if (!sameOrigin(req)) return bad('Permintaan ditolak', 403);
  const d = await req.json().catch(() => ({})); const res = NextResponse.json({ ok: true });
  if (d.action === 'logout') { res.cookies.delete('user'); return res; }
  const ip = getIp(req);
  let u;
  if (d.action === 'register') {
    const lim = await rateLimit(`reg:ip:${ip}`, 5, 3600);
    if (!lim.ok) return bad(`Terlalu banyak pendaftaran dari jaringan ini. Coba lagi dalam ${waitText(lim.retryAfter)}.`, 429);
    const name = String(d.name || '').trim(), email = String(d.email || '').trim().toLowerCase(), password = String(d.password || '');
    if (name.length < 3 || name.length > 80) return bad('Nama minimal 3 karakter');
    if (!EMAIL.test(email) || email.length > 120) return bad('Format email tidak valid');
    if (password.length < 8 || password.length > 100) return bad('Password minimal 8 karakter');
    let phone = '';
    if (String(d.phone || '').trim()) { phone = normalizePhone(d.phone); if (!phone) return bad('Nomor HP tidak valid. Contoh: 081234567890'); }
    if (await byEmail(email)) return bad('Email sudah terdaftar');
    u = await db.user.create({ data: { name, email, phone, address: String(d.address || '').trim().slice(0, 300), password: hash(password) } });
  } else {
    const id = String(d.identifier ?? d.email ?? '').trim(), password = String(d.password || '');
    // batasi tebakan password: per IP dan per akun yang dicoba
    for (const [k, max] of [[`login:ip:${ip}`, 10], [`login:id:${id.toLowerCase()}`, 8]]) {
      const lim = await rateLimit(k, max, 900);
      if (!lim.ok) return bad(`Terlalu banyak percobaan masuk. Coba lagi dalam ${waitText(lim.retryAfter)}.`, 429);
    }
    // satu pintu masuk: username + password admin (dari .env) -> dasbor admin, selain itu -> akun pembeli
    if (adminCredentialsOk(id, password)) {
      const r = NextResponse.json({ ok: true, redirect: '/admin' });
      r.cookies.set('admin', await adminToken(), cookieOpts(ADMIN_MAX_AGE)); return r;
    }
    u = id ? await byEmail(id) : null;
    // tetap hitung hash saat akun tidak ada agar waktu respon tidak membocorkan email yang terdaftar
    const ok = u ? check(password, u.password) : (check(password, '00:00'), false);
    if (!u || !ok) return bad('Email/username atau password salah');
  }
  res.cookies.set('user', sessionValue(u.id), cookieOpts(USER_MAX_AGE));
  return res;
}
