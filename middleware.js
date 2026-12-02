import { NextResponse } from 'next/server';
import { readToken } from '@/lib/token';
export async function middleware(req) {
  let ok = false;
  try { ok = !!(await readToken('admin', req.cookies.get('admin')?.value)); } catch {}
  if (!ok) {
    if (req.nextUrl.pathname.startsWith('/api')) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    return NextResponse.redirect(new URL('/masuk', req.url));
  }
}
export const config = { matcher: ['/admin', '/admin/((?!login).*)', '/api/admin/:path*'] };
