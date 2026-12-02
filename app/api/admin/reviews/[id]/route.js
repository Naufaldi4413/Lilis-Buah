import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
export async function PATCH(req, { params }) {
  const { hidden } = await req.json(); await db.review.update({ where: { id: +params.id }, data: { hidden } }); return NextResponse.json({ ok: true });
}
