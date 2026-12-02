import crypto from 'crypto';
import { cookies } from 'next/headers';
import { db } from './db';
import { rateLimit, waitText, normalizePhone } from './security';
import { currentUser } from './auth';
import { secret, makeToken, readToken } from './token';

const TTL = 5 * 60e3, MAX_TRY = 5, COOLDOWN = 300, // nomor yang sama tidak bisa minta kode lagi selama 5 menit
   TRUST_DAYS = 365, MAX_TRUSTED = 5; // verifikasi diingat 1 tahun, hingga 5 nomor per browser
const MANUAL_REQUEST_TTL = 30 * 60e3; // permintaan menunggu admin: 30 menit
const MANUAL_CODE_TTL = 15 * 60e3; // kode buatan admin berlaku 15 menit (admin kirim manual, jadi lebih longgar)
export const PV_COOKIE = 'pv';

// OTP_PROVIDER: manual (bawaan: admin membuat kode di dashboard & mengirimnya lewat WA admin) | fonnte (otomatis via WhatsApp API) | console (lokal: kode dicetak di terminal) | off (matikan verifikasi, TIDAK disarankan)
export const provider = () => (process.env.OTP_PROVIDER || 'manual').toLowerCase();
export const otpRequired = () => provider() !== 'off';

const hashCode = (phone, code) => crypto.createHmac('sha256', secret()).update(`${phone}:${code}`).digest('hex');

async function deliver(phone, code) {
  const p = provider();
  if (p === 'console') { console.log(`[OTP] ${phone} -> ${code}`); return { dev: true }; }
  if (p === 'fonnte') {
    if (!process.env.FONNTE_TOKEN) throw new Error('FONNTE_TOKEN belum diatur');
    const r = await fetch('https://api.fonnte.com/send', {
      method: 'POST', headers: { Authorization: process.env.FONNTE_TOKEN },
      body: new URLSearchParams({ target: phone, countryCode: '62', message: `Kode verifikasi Lilis Buah: *${code}*\nBerlaku 5 menit. Jangan berikan kode ini kepada siapa pun.` }),
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok || d.status !== true) throw new Error('Fonnte: ' + (d.reason || r.status));
    return {};
  }
  throw new Error('OTP_PROVIDER belum diatur');
}

export async function sendOtp(phone, ip) {
  const manual = provider() === 'manual';
  // mode manual: kalau permintaan sebelumnya belum ditangani admin, jangan buat permintaan ganda
  if (manual && (await db.otp.findFirst({ where: { phone, used: false, codeHash: '', expiresAt: { gt: new Date() } } }))) return { ok: true, manual: true };
  const last = await db.otp.findFirst({ where: { phone }, orderBy: { createdAt: 'desc' } });
  if (last) { const wait = COOLDOWN - Math.floor((Date.now() - last.createdAt.getTime()) / 1000); if (wait > 0) return { error: `Kode sudah diminta untuk nomor ini. Anda bisa meminta lagi dalam ${wait > 60 ? Math.ceil(wait / 60) + ' menit' : wait + ' detik'}. Cek WhatsApp Anda atau tunggu admin mengirim kode.`, status: 429, wait }; }
  for (const [k, max] of [[`otp:phone:${phone}`, 5], [`otp:ip:${ip}`, 10]]) {
    const r = await rateLimit(k, max, 3600);
    if (!r.ok) return { error: `Terlalu banyak permintaan kode. Coba lagi dalam ${waitText(r.retryAfter)}`, status: 429 };
  }
  // mode manual: hanya mencatat permintaan (kode dibuat admin dari dashboard)
  if (manual) { await db.otp.create({ data: { phone, codeHash: '', ip, expiresAt: new Date(Date.now() + MANUAL_REQUEST_TTL) } }); return { ok: true, manual: true }; }
  const code = String(crypto.randomInt(0, 1e6)).padStart(6, '0');
  const row = await db.otp.create({ data: { phone, codeHash: hashCode(phone, code), ip, expiresAt: new Date(Date.now() + TTL) } });
  try {
    const d = await deliver(phone, code);
    return { ok: true, devCode: d.dev && process.env.NODE_ENV !== 'production' ? code : undefined };
  } catch (e) {
    console.error('OTP gagal dikirim', e.message);
    await db.otp.delete({ where: { id: row.id } }).catch(() => {});
    return { error: 'Kode verifikasi gagal dikirim. Coba lagi atau hubungi penjual.', status: 502 };
  }
}

export async function verifyOtp(phone, code) {
  const row = await db.otp.findFirst({ where: { phone, used: false, codeHash: { not: '' }, expiresAt: { gt: new Date() } }, orderBy: { createdAt: 'desc' } });
  if (!row) {
    const pending = await db.otp.findFirst({ where: { phone, used: false, codeHash: '', expiresAt: { gt: new Date() } } });
    return { error: pending ? 'Kode belum dikirim admin. Tunggu admin mengirim kode lewat WhatsApp, lalu coba lagi.' : 'Kode kedaluwarsa. Minta kode baru.' };
  }
  if (row.attempts >= MAX_TRY) return { error: 'Terlalu banyak percobaan salah. Minta kode baru.' };
  await db.otp.update({ where: { id: row.id }, data: { attempts: { increment: 1 } } });
  const a = Buffer.from(hashCode(phone, String(code || '').trim())), b = Buffer.from(row.codeHash);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return { error: 'Kode salah' };
  const r = await db.otp.updateMany({ where: { id: row.id, used: false }, data: { used: true } });
  return r.count === 1 ? { ok: true } : { error: 'Kode sudah dipakai' };
}

// Tanda "nomor ini sudah terverifikasi" di browser pembeli: cookie bertanda tangan berisi daftar nomor (maks 5), berlaku 1 tahun.
// Nomor yang sudah diverifikasi tidak perlu diverifikasi lagi di browser yang sama.
const trustedPhones = async () => { const t = await readToken('pv', cookies().get(PV_COOKIE)?.value); return t ? t.payload.split('_').filter(Boolean) : []; };
export async function trustCookie(phone) {
  const list = [...new Set([...(await trustedPhones()), phone])].slice(-MAX_TRUSTED);
  return { name: PV_COOKIE, value: await makeToken('pv', list.join('_'), TRUST_DAYS * 864e5), options: { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: TRUST_DAYS * 86400 } };
}
export async function isPhoneVerified(phone) {
  if ((await trustedPhones()).includes(phone)) return true;
  // pelanggan yang login di perangkat lain: nomor akunnya sama dengan nomor yang dulu sudah diverifikasi lewat pesanan akunnya
  try {
    const u = await currentUser();
    if (u && normalizePhone(u.phone) === phone) {
      const done = await db.order.findFirst({ where: { userId: u.id, verified: true, phone: { in: [...new Set([phone, u.phone])] } }, select: { id: true } });
      if (done) return true;
    }
  } catch {}
  return false;
}

// ---- Mode manual: dipakai dashboard admin ----
// daftar permintaan kode yang masih berlaku (kode asli tidak pernah disimpan, hanya hash-nya)
export async function listManualRequests() {
  const rows = await db.otp.findMany({ where: { used: false, expiresAt: { gt: new Date() } }, orderBy: { createdAt: 'desc' }, take: 30 });
  return rows.map((r) => ({ id: r.id, phone: r.phone, createdAt: r.createdAt, hasCode: r.codeHash !== '', expiresAt: r.expiresAt, attempts: r.attempts }));
}
// admin membuat kode untuk satu permintaan; kode asli dikembalikan SEKALI untuk dikirim lewat WA admin
export async function issueManualCode(id) {
  const row = await db.otp.findUnique({ where: { id } });
  if (!row || row.used || row.expiresAt < new Date()) return { error: 'Permintaan sudah kedaluwarsa atau selesai.' };
  const code = String(crypto.randomInt(0, 1e6)).padStart(6, '0');
  await db.otp.update({ where: { id }, data: { codeHash: hashCode(row.phone, code), attempts: 0, expiresAt: new Date(Date.now() + MANUAL_CODE_TTL) } });
  return { ok: true, code, phone: row.phone, minutes: MANUAL_CODE_TTL / 60e3 };
}
export const dismissManualRequest = (id) => db.otp.updateMany({ where: { id, used: false }, data: { used: true } });

// sisa detik cooldown permintaan kode untuk nomor ini (0 = boleh minta). Dipakai halaman keranjang agar tidak minta ulang.
export async function requestWait(phone) {
  const last = await db.otp.findFirst({ where: { phone }, orderBy: { createdAt: 'desc' } });
  if (!last || last.used) return 0;
  return Math.max(0, COOLDOWN - Math.floor((Date.now() - last.createdAt.getTime()) / 1000));
}
