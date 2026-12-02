import crypto from 'crypto';
import { cookies } from 'next/headers';
import { db } from './db';
import { secret, makeToken, readToken, safeEqual } from './token';

const sign = (v) => crypto.createHmac('sha256', secret()).update(String(v)).digest('hex');
export const hash = (pw) => { const s = crypto.randomBytes(16).toString('hex'); return s + ':' + crypto.scryptSync(pw, s, 32).toString('hex'); };
export const check = (pw, h) => {
  try { const [s, k] = h.split(':'); return crypto.timingSafeEqual(Buffer.from(k, 'hex'), crypto.scryptSync(pw, s, 32)); } catch { return false; }
};
export const sessionValue = (id) => `${id}.${sign(id)}`;

const secure = process.env.NODE_ENV === 'production';
export const cookieOpts = (maxAge) => ({ httpOnly: true, sameSite: 'lax', secure, path: '/', maxAge });
export const USER_MAX_AGE = 30 * 86400;
export const ADMIN_MAX_AGE = 12 * 3600;

export async function currentUser() {
  const v = cookies().get('user')?.value; if (!v) return null;
  try {
    const [id, sig] = v.split('.');
    if (!/^\d+$/.test(id || '') || !safeEqual(sig || '', sign(id))) return null;
    return await db.user.findUnique({ where: { id: +id } });
  } catch { return null; } // cookie rusak / DB belum siap: jangan sampai layout (header) ikut gagal
}

// cek username & password admin (dari .env) tanpa bocor lewat perbedaan waktu
export function adminCredentialsOk(user, password) {
  const u = process.env.ADMIN_USER || 'admin', p = process.env.ADMIN_PASSWORD || '';
  const h = (x) => crypto.createHash('sha256').update(String(x)).digest();
  const a = crypto.timingSafeEqual(h(user), h(u)), b = crypto.timingSafeEqual(h(password), h(p));
  return !!p && a && b;
}

// cookie admin berisi token bertanda tangan & berkedaluwarsa (bukan lagi password mentah)
export const adminToken = () => makeToken('admin', 'a', ADMIN_MAX_AGE * 1000);
export async function isAdmin() {
  const v = cookies().get('admin')?.value;
  return !!v && !!(await readToken('admin', v));
}
