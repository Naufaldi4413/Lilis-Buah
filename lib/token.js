// Token bertanda tangan HMAC-SHA256. Hanya memakai Web Crypto supaya bisa dipakai
// di middleware (Edge runtime) maupun di route handler (Node).
const enc = new TextEncoder();

export function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 16) {
    if (process.env.NODE_ENV === 'production') throw new Error('SESSION_SECRET belum diatur (minimal 16 karakter acak)');
    return 'dev-secret-hanya-untuk-lokal';
  }
  return s;
}

export async function hmac(msg) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret()), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(String(msg)));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

// perbandingan waktu-konstan
export function safeEqual(a, b) {
  a = String(a); b = String(b);
  let d = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) d |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return d === 0;
}

// format: payload.exp.signature  (payload tidak boleh mengandung titik)
export async function makeToken(scope, payload, ttlMs) {
  const exp = Date.now() + ttlMs;
  return `${payload}.${exp}.${await hmac(`${scope}:${payload}:${exp}`)}`;
}

export async function readToken(scope, token) {
  try {
    const [payload, exp, sig] = String(token || '').split('.');
    if (!payload || !/^\d+$/.test(exp || '') || !sig) return null;
    if (+exp < Date.now()) return null;
    if (!safeEqual(sig, await hmac(`${scope}:${payload}:${exp}`))) return null;
    return { payload, exp: +exp };
  } catch { return null; }
}
