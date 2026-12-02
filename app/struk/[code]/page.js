import { db, rp } from '@/lib/db';
import { currentUser, isAdmin } from '@/lib/auth';
import { canReceipt, payStatus } from '@/lib/receipt';
import { notFound, redirect } from 'next/navigation';
import ReceiptActions from '@/components/ReceiptActions';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Struk pembayaran - Lilis Buah' };

const wib = (d) => new Date(d).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }) + ' WIB';

export default async function Struk({ params }) {
  const admin = await isAdmin();
  const u = admin ? null : await currentUser();
  if (!admin && !u) redirect('/masuk');
  const o = await db.order.findUnique({ where: { code: params.code.toUpperCase() }, include: { items: { include: { product: true } } } });
  if (!o) notFound();
  // pelanggan hanya boleh melihat struk miliknya yang sudah diterbitkan admin
  if (!admin && (o.userId !== u.id || !o.receiptAt || !canReceipt(o))) notFound();
  const pm = await db.paymentMethod.findUnique({ where: { key: o.method } });
  const ok = canReceipt(o);

  return (<div className="strukpage">
    <ReceiptActions orderId={o.id} admin={admin} issued={!!o.receiptAt} canIssue={ok && !!o.userId} />
    {!ok ? <p className="warn noprint">Struk hanya tersedia untuk pesanan yang sudah dibayar / diproses. Status pesanan ini: {o.status.replaceAll('_', ' ')}.</p> : (
      <article className="rc">
        <div className="rc-head">
          <img src="/logo.png" alt="Lilis Buah" />
          <b>Lilis Buah</b><small>Struk pembayaran</small>
        </div>
        <dl className="rc-meta">
          <div><dt>No. struk</dt><dd>STR-{o.code}</dd></div>
          <div><dt>Tanggal pesan</dt><dd>{wib(o.createdAt)}</dd></div>
          <div><dt>Pelanggan</dt><dd>{o.name}</dd></div>
          <div><dt>No. HP</dt><dd>{o.phone}</dd></div>
        </dl>
        <table className="rc-items"><thead><tr><th>Item</th><th>Qty</th><th>Harga</th><th>Jumlah</th></tr></thead><tbody>
          {o.items.map((i) => (<tr key={i.id}><td>{i.product.name}</td><td>{i.qty}</td><td>{rp(i.price)}</td><td>{rp(i.price * i.qty)}</td></tr>))}
        </tbody></table>
        <div className="rc-sum">
          <div><span>Subtotal</span><span>{rp(o.subtotal || o.total)}</span></div>
          {o.discount > 0 && <div><span>Diskon ({o.voucher})</span><span>-{rp(o.discount)}</span></div>}
          <div className="rc-total"><span>Total</span><span>{rp(o.total)}</span></div>
          <div><span>Metode bayar</span><span>{pm?.label || o.method}</span></div>
        </div>
        <div className={'rc-stamp' + (payStatus(o) === 'LUNAS' ? ' paid' : '')}>{payStatus(o)}</div>
        <p className="rc-addr"><b>Dikirim ke:</b> {o.address}</p>
        <p className="rc-foot">Terima kasih sudah berbelanja di Lilis Buah.<br />Struk ini sah tanpa tanda tangan.</p>
      </article>)}
  </div>);
}
