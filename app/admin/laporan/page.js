import { db, rp } from '@/lib/db';
export const dynamic = 'force-dynamic';
export default async function Laporan() {
  const since = new Date(Date.now() - 13 * 864e5); since.setHours(0, 0, 0, 0);
  const [orders, top, products] = await Promise.all([
    db.order.findMany({ where: { status: 'SELESAI', createdAt: { gte: since } } }),
    db.orderItem.groupBy({ by: ['productId'], where: { order: { status: 'SELESAI' } }, _sum: { qty: true }, orderBy: { _sum: { qty: 'desc' } }, take: 10 }),
    db.product.findMany({ where: { archived: false }, orderBy: { stock: 'asc' } }),
  ]);
  const days = []; for (let i = 13; i >= 0; i--) { const d = new Date(Date.now() - i * 864e5); days.push({ k: d.toISOString().slice(0, 10), label: d.getDate() + '/' + (d.getMonth() + 1), v: 0 }); }
  orders.forEach((o) => { const d = days.find((x) => x.k === o.createdAt.toISOString().slice(0, 10)); if (d) d.v += o.total; });
  const max = Math.max(...days.map((d) => d.v), 1); const sum = days.reduce((s, d) => s + d.v, 0);
  const names = Object.fromEntries(products.map((p) => [p.id, p.name]));
  return (<><h1>Laporan</h1>
    <h2>Penjualan 14 hari terakhir ({rp(sum)} dari {orders.length} pesanan selesai)</h2>
    <div className="card"><svg viewBox="0 0 700 220" width="100%">{days.map((d, i) => { const h = (d.v / max) * 150; return (<g key={d.k}>
      <rect x={i * 49 + 10} y={180 - h} width="36" height={h} fill="#2e7d32" rx="3" />
      <text x={i * 49 + 28} y="198" fontSize="11" textAnchor="middle">{d.label}</text>
      {d.v > 0 && <text x={i * 49 + 28} y={175 - h} fontSize="9" textAnchor="middle">{Math.round(d.v / 1000)}k</text>}</g>); })}</svg></div>
    <h2>Produk terlaris</h2><table><thead><tr><th>Produk</th><th>Terjual</th></tr></thead><tbody>
      {top.map((t) => <tr key={t.productId}><td>{names[t.productId]}</td><td>{t._sum.qty}</td></tr>)}</tbody></table>
    <h2>Stok saat ini</h2><table><thead><tr><th>Produk</th><th>Stok</th></tr></thead><tbody>
      {products.map((p) => <tr key={p.id}><td>{p.name}</td><td className={p.stock <= 10 ? 'warn' : ''}>{p.stock}</td></tr>)}</tbody></table></>);
}
