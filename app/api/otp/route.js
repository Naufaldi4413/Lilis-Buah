import { NextResponse } from 'next/server';
import { getIp, sameOrigin, normalizePhone, isBlocked, rateLimit, waitText } from '@/lib/security';
import { otpRequired, sendOtp, verifyOtp, isPhoneVerified, trustCookie, requestWait } from '@/lib/otp';
export const dynamic = 'force-dynamic';
const err = (m, s = 400) => NextResponse.json({ error: m }, { status: s });

// status: apakah verifikasi wajib & apakah nomor ini sudah terverifikasi di browser ini
export async function GET(req) {
  const required = otpRequired();
  const phone = normalizePhone(new URL(req.url).searchParams.get('phone'));
  const verified = !required || (!!phone && (await isPhoneVerified(phone)));
  return NextResponse.json({ required, verified, requestedWait: !verified && phone ? await requestWait(phone) : 0 });
}

// kirim kode ke WhatsApp
export async function POST(req) {
  if (!sameOrigin(req)) return err('Permintaan ditolak', 403);
  if (!otpRequired()) return err('Verifikasi tidak diaktifkan');
  const d = await req.json().catch(() => ({}));
  const phone = normalizePhone(d.phone), ip = getIp(req);
  if (!phone) return err('Nomor HP tidak valid. Contoh: 081234567890');
  if (await isBlocked(phone, ip)) return err('Nomor ini tidak dapat digunakan. Hubungi penjual.', 403);
  const r = await sendOtp(phone, ip);
  if (r.error) return err(r.error, r.status || 400);
  return NextResponse.json({ ok: true, devCode: r.devCode });
}

// cek kode
export async function PUT(req) {
  if (!sameOrigin(req)) return err('Permintaan ditolak', 403);
  const d = await req.json().catch(() => ({}));
  const phone = normalizePhone(d.phone), ip = getIp(req);
  if (!phone || !/^\d{6}$/.test(String(d.code || '').trim())) return err('Masukkan 6 digit kode verifikasi');
  const lim = await rateLimit(`otpv:ip:${ip}`, 20, 600);
  if (!lim.ok) return err(`Terlalu banyak percobaan. Coba lagi dalam ${waitText(lim.retryAfter)}`, 429);
  const r = await verifyOtp(phone, d.code);
  if (r.error) return err(r.error);
  const c = await trustCookie(phone);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(c.name, c.value, c.options);
  return res;
}
