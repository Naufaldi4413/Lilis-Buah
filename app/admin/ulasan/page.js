import { db } from '@/lib/db';
import { Stars } from '@/components/AdminIcons';
import Act from '@/components/Act';
export const dynamic = 'force-dynamic';
export default async function Ulasan() {
  const rs = await db.review.findMany({ orderBy: { createdAt: 'desc' }, include: { product: true } });
  return (<><h1>Ulasan Pembeli</h1><table><thead><tr><th>Produk</th><th>Pembeli</th><th>Rating</th><th>Komentar</th><th></th></tr></thead><tbody>
    {rs.map((r) => <tr key={r.id}><td>{r.product.name}</td><td>{r.name}</td><td><Stars value={r.rating} /></td><td>{r.comment}{r.hidden && <b> (disembunyikan)</b>}</td>
      <td><Act url={`/api/admin/reviews/${r.id}`} body={{ hidden: !r.hidden }} label={r.hidden ? 'Tampilkan' : 'Sembunyikan'} /></td></tr>)}</tbody></table>
    {!rs.length && <p>Belum ada ulasan.</p>}</>);
}
