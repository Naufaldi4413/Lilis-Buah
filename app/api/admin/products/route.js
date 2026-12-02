import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
export async function POST(req) {
  try {
    const f = await req.json();
    const stock = +f.stock || 0;
    const p = await db.product.create({ data: { name: f.name, price: +f.price, stock, category: f.category || 'Buah', description: f.description || '', image: f.image || '' } });
    if (stock > 0) await db.stockLog.create({ data: { productId: p.id, type: 'MASUK', qty: stock, note: 'Stok awal' } });
    return NextResponse.json({ ok: true });
  } catch (e) { return NextResponse.json({ error: e.message }, { status: 400 }); }
}
