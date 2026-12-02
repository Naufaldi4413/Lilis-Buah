import { db } from '@/lib/db';
import Act from '@/components/Act';
import AdminForm from '@/components/AdminForm';
export const dynamic = 'force-dynamic';
export default async function Promo() {
  const vs = await db.voucher.findMany({ orderBy: { id: 'desc' } });
  return (<><h1>Promo & Voucher</h1>
    <AdminForm url="/api/admin/vouchers" title="Buat Voucher" fields={[{ name: 'code', label: 'Kode (mis. LILIS10)', req: true }, { name: 'title', label: 'Judul promo', req: true }, { name: 'percent', label: 'Diskon (%)', type: 'number', req: true }]} />
    <table style={{ marginTop: 16 }}><thead><tr><th>Kode</th><th>Promo</th><th>Diskon</th><th>Dipakai</th><th>Status</th><th></th></tr></thead><tbody>
      {vs.map((v) => <tr key={v.id}><td>{v.code}</td><td>{v.title}</td><td>{v.percent}%</td><td>{v.used}x</td><td>{v.active ? 'Aktif' : 'Nonaktif'}</td>
        <td className="row"><Act url={`/api/admin/vouchers/${v.id}`} body={{ active: !v.active }} label={v.active ? 'Nonaktifkan' : 'Aktifkan'} />
          <Act url={`/api/admin/vouchers/${v.id}`} method="DELETE" ask="Hapus voucher?" label="Hapus" /></td></tr>)}</tbody></table></>);
}
