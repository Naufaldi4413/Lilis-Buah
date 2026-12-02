import { db, rp } from '@/lib/db';
import { canReceipt } from '@/lib/receipt';
import { provider } from '@/lib/otp';
import OtpRequests from '@/components/OtpRequests';
import StatusSelect from '@/components/StatusSelect';
import { Icon } from '@/components/AdminIcons';
import { AreaChart, StackedBars } from '@/components/AdminCharts';
const METHOD = { TRANSFER: 'Transfer', QRIS: 'QRIS', COD: 'COD' };
export const dynamic = 'force-dynamic';

const WIB = 7 * 3600e3; // hari mengikuti WIB
const dayKey = (t) => new Date(new Date(t).getTime() + WIB).toISOString().slice(0, 10);
const trend = (cur, prev) => (prev === 0 ? (cur > 0 ? 100 : 0) : Math.round(((cur - prev) / prev) * 1000) / 10);

function Stat({ icon, value, label, pct, note }) {
  return (<div className="st-card">
    <div className="st-ico"><Icon name={icon} /></div>
    <div className="st-val">{value}</div>
    <div className="st-foot"><span>{label}</span>
      {pct !== undefined ? <span className={'st-tr ' + (pct >= 0 ? 'up' : 'down')} title="7 hari terakhir dibanding 7 hari sebelumnya">{Math.abs(pct)}% <Icon name={pct >= 0 ? 'up' : 'down'} size={14} /></span> : note ? <span className="st-note">{note}</span> : null}</div>
  </div>);
}

export default async function Dashboard() {
  const since = new Date(Date.now() - 27 * 864e5);
  const [orders, groups, waiting, low, done, top, users, rv, recent, allProducts] = await Promise.all([
    db.order.findMany({ orderBy: { createdAt: 'desc' }, take: 10 }),
    db.order.groupBy({ by: ['status'], _count: { _all: true } }),
    db.order.count({ where: { status: 'MENUNGGU_PEMBAYARAN', proof: { not: '' } } }),
    db.product.findMany({ where: { archived: false, stock: { lte: 10 } }, orderBy: { stock: 'asc' } }),
    db.order.aggregate({ where: { status: 'SELESAI' }, _sum: { total: true } }),
    db.orderItem.groupBy({ by: ['productId'], where: { order: { status: 'SELESAI' } }, _sum: { qty: true }, orderBy: { _sum: { qty: 'desc' } }, take: 5 }),
    db.user.count(), db.review.aggregate({ _avg: { rating: true }, _count: { _all: true } }),
    db.order.findMany({ where: { createdAt: { gte: since } }, select: { total: true, status: true, createdAt: true } }),
    db.product.findMany(),
  ]);
  const names = Object.fromEntries(allProducts.map((p) => [p.id, p.name]));
  const n = (s) => groups.find((g) => g.status === s)?._count._all || 0;
  const totalOrders = groups.reduce((s, g) => s + g._count._all - (g.status === 'DIBATALKAN' ? g._count._all : 0), 0);

  // data harian (28 hari ke belakang)
  const by = {};
  recent.forEach((o) => {
    if (o.status === 'DIBATALKAN') return;
    const d = (by[dayKey(o.createdAt)] ||= { sales: 0, done: 0, other: 0 });
    if (o.status === 'SELESAI') { d.sales += o.total; d.done++; } else d.other++;
  });
  const at = (i) => by[dayKey(Date.now() - i * 864e5)] || { sales: 0, done: 0, other: 0 };
  const range = (a, b, f) => { let s = 0; for (let i = a; i <= b; i++) s += f(at(i)); return s; };
  const lab = (i) => { const k = dayKey(Date.now() - i * 864e5); return +k.slice(8) + '/' + +k.slice(5, 7); };
  const days14 = []; for (let i = 13; i >= 0; i--) days14.push({ label: lab(i), v: at(i).sales });
  const days7 = []; for (let i = 6; i >= 0; i--) days7.push({ label: lab(i), a: at(i).done, b: at(i).other });
  const sales7 = range(0, 6, (d) => d.sales), salesP = range(7, 13, (d) => d.sales);
  const ord7 = range(0, 6, (d) => d.done + d.other), ordP = range(7, 13, (d) => d.done + d.other);
  const sum14 = days14.reduce((s, d) => s + d.v, 0);
  const maxTop = Math.max(...top.map((t) => t._sum.qty || 0), 1);

  return (<>
    {provider() === 'manual' && <OtpRequests />}
    <div className="st-grid">
      <Stat icon="cash" value={rp(done._sum.total || 0)} label="Total penjualan (selesai)" pct={trend(sales7, salesP)} />
      <Stat icon="bag" value={totalOrders} label="Total pesanan" pct={trend(ord7, ordP)} />
      <Stat icon="users" value={users} label="Pelanggan akun" />
      <Stat icon="star" value={rv._avg.rating ? rv._avg.rating.toFixed(1) : '-'} label="Rating rata-rata" note={rv._count._all + ' ulasan'} />
    </div>

    <div className="todo">
      <a href="/admin#pesanan" className={'todo-i' + (waiting ? ' hot' : '')}><span className="todo-ic"><Icon name="alert" /></span><div><b>{waiting}</b><small>Perlu diverifikasi (bukti masuk)</small></div></a>
      <div className="todo-i"><span className="todo-ic"><Icon name="clock" /></span><div><b>{n('MENUNGGU_PEMBAYARAN')}</b><small>Menunggu pembayaran</small></div></div>
      <div className="todo-i"><span className="todo-ic"><Icon name="truck" /></span><div><b>{n('DIPROSES')} / {n('DIKIRIM')}</b><small>Diproses / Dikirim</small></div></div>
      <div className="todo-i"><span className="todo-ic"><Icon name="check" /></span><div><b>{n('SELESAI')}</b><small>Pesanan selesai</small></div></div>
    </div>

    <div className="ch-grid">
      <section className="panel">
        <div className="panel-h"><div><h3>Penjualan 14 hari terakhir</h3><small>{rp(sum14)} dari pesanan selesai</small></div></div>
        <AreaChart data={days14} />
      </section>
      <section className="panel">
        <div className="panel-h"><div><h3>Pesanan minggu ini</h3><small>7 hari terakhir</small></div></div>
        <div className="legend"><span><i style={{ background: '#2E7D32' }} />Selesai</span><span><i style={{ background: '#FFB74D' }} />Dalam proses</span></div>
        <StackedBars data={days7} />
      </section>
    </div>

    <div className="two">
      <section className="panel">
        <div className="panel-h"><h3>Produk terlaris</h3></div>
        {top.map((t) => (<div className="bar-row" key={t.productId}><div className="bar-top"><span>{names[t.productId]}</span><b>{t._sum.qty}</b></div><div className="bar-track"><div style={{ width: ((t._sum.qty || 0) / maxTop) * 100 + '%' }} /></div></div>))}
        {!top.length && <p className="empty">Belum ada penjualan selesai.</p>}
      </section>
      <section className="panel">
        <div className="panel-h"><h3>Peringatan stok</h3><a href="/admin/produk">Kelola</a></div>
        {low.map((p) => (<div className="stock-row" key={p.id}><span>{p.name}</span><b className={p.stock <= 3 ? 'crit' : 'low'}>{p.stock === 0 ? 'Habis' : 'Sisa ' + p.stock}</b></div>))}
        {!low.length && <p className="empty ok"><Icon name="check" size={18} className="ico-in" /> Semua stok aman</p>}
      </section>
    </div>

    <section className="panel" id="pesanan">
      <div className="panel-h"><h3>Pesanan terbaru</h3></div>
      <div className="tbl"><table><thead><tr><th>Kode</th><th>Pelanggan</th><th>Total</th><th>Metode</th><th>Bukti bayar</th><th>Status</th><th>Struk</th></tr></thead><tbody>
        {orders.map((o) => (<tr key={o.id}><td><b>{o.code}</b></td><td>{o.name}<br /><small>{o.phone} {o.userId ? '(akun)' : '(tamu)'} {o.verified ? <span title="Nomor HP terverifikasi OTP" style={{ color: '#2E7D32' }}><Icon name="shield" size={13} className="ico-in" /> OTP</span> : <span title="Pesanan lama / OTP belum aktif" style={{ color: '#b26a00' }}>belum OTP</span>}</small></td><td>{rp(o.total)}{o.voucher && <><br /><small>{o.voucher}</small></>}</td>
          <td>{METHOD[o.method] || o.method}</td>
          <td>{o.method === 'COD' ? 'Bayar di tempat' : o.proof ? <a href={o.proof} target="_blank">Lihat</a> : '-'}</td><td><StatusSelect id={o.id} status={o.status} /></td>
          <td>{canReceipt(o) ? <><a className="btn-struk" href={`/struk/${o.code}`} target="_blank" rel="noopener"><Icon name="doc" size={15} className="ico-in" /> Cetak struk</a>{o.receiptAt ? <><br /><small className="struk-ok">Sudah di akun pelanggan</small></> : null}</> : <small>-</small>}</td></tr>))}
        {!orders.length && <tr><td colSpan="7" className="empty">Belum ada pesanan.</td></tr>}</tbody></table></div>
    </section>
  </>);
}
