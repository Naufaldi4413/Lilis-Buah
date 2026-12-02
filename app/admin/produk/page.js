import { db, rp } from '@/lib/db';
import { Icon } from '@/components/AdminIcons';
import Act from '@/components/Act';
import AdminForm from '@/components/AdminForm';
export const dynamic = 'force-dynamic';
export default async function Produk() {
  const [products, logs] = await Promise.all([db.product.findMany({ orderBy: { name: 'asc' } }), db.stockLog.findMany({ orderBy: { createdAt: 'desc' }, take: 20, include: { product: true } })]);
  return (<><h1>Manajemen Produk & Stok</h1>
    <AdminForm url="/api/admin/products" title="Tambah Produk" fields={[{ name: 'name', label: 'Nama buah', req: true }, { name: 'price', label: 'Harga', type: 'number', req: true }, { name: 'stock', label: 'Stok awal', type: 'number', req: true }, { name: 'category', label: 'Kategori' }, { name: 'description', label: 'Deskripsi', type: 'textarea' }, { name: 'image', label: 'URL foto produk (opsional)', type: 'url' }]} />
    <table style={{ margin: '16px 0' }}><thead><tr><th>Foto</th><th>Nama</th><th>Harga</th><th>Stok</th><th>Aksi</th></tr></thead><tbody>
      {products.map((p) => (<tr key={p.id}><td>{p.image ? <img src={p.image} width="50" /> : <Icon name="fruit" size={28} />}</td><td>{p.name}{p.archived && <small style={{ color: 'var(--muted)' }}> (diarsipkan, tidak tampil di toko)</small>}</td><td>{rp(p.price)}</td><td>{p.stock}</td>
        <td className="row"><a className="btn" href={`/admin/produk/${p.id}`}>Edit</a>
          <Act url={`/api/admin/products/${p.id}`} body={{ type: 'MASUK' }} askQty="Jumlah stok masuk:" label={<><Icon name="plus" size={15} /> Masuk</>} />
          <Act url={`/api/admin/products/${p.id}`} body={{ type: 'KELUAR' }} askQty="Jumlah stok keluar (rusak/dll):" label={<><Icon name="minus" size={15} /> Keluar</>} />
          {p.archived ? <Act url={`/api/admin/products/${p.id}`} body={{ archived: false }} label="Tampilkan lagi" /> : <Act url={`/api/admin/products/${p.id}`} method="DELETE" ask="Hapus produk? Jika produk sudah pernah dipesan, produk hanya disembunyikan dari toko agar riwayat pesanan tetap utuh." label="Hapus" />}</td></tr>))}</tbody></table>
    <h2>Riwayat Stok</h2><table><thead><tr><th>Waktu</th><th>Produk</th><th>Jenis</th><th>Jumlah</th><th>Catatan</th></tr></thead><tbody>
      {logs.map((l) => <tr key={l.id}><td>{l.createdAt.toLocaleString('id-ID')}</td><td>{l.product.name}</td><td>{l.type}</td><td>{l.qty}</td><td>{l.note}</td></tr>)}</tbody></table></>);
}
