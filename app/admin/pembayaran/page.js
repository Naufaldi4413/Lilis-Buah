import { ensureMethods } from '@/lib/payments';
import PaymentForm from '@/components/PaymentForm';
export const dynamic = 'force-dynamic';
export default async function Pembayaran() {
  const methods = await ensureMethods();
  return (<><h1>Metode Pembayaran</h1>
    <p className="hint">Isi nomor telepon e-wallet untuk QRIS (gambar barcode opsional, bisa diganti atau dihapus kapan saja), isi no. rekening untuk Transfer Bank, dan nyalakan/matikan COD. Metode yang belum lengkap tidak tampil di checkout.</p>
    <div className="grid" style={{ marginTop: 16 }}>{methods.map((m) => <PaymentForm key={m.key + m.image} m={m} />)}</div></>);
}
