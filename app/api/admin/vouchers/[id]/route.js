import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
export async function PATCH(req, { params }) {
  const { active } = await req.json(); await db.voucher.update({ where: { id: +params.id }, data: { active } }); return NextResponse.json({ ok: true });
}
export async function DELETE(_, { params }) { await db.voucher.delete({ where: { id: +params.id } }); return NextResponse.json({ ok: true }); }
