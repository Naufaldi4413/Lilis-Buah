import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
export async function DELETE(_req, { params }) {
  await db.blocked.deleteMany({ where: { id: +params.id } });
  return NextResponse.json({ ok: true });
}
