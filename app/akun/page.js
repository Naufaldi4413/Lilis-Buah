import { db, rp } from '@/lib/db';
import { currentUser } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { Icon } from '@/components/AdminIcons';
import Act from '@/components/Act';
import { canReceipt } from '@/lib/receipt';
export const dynamic = 'force-dynamic';

const LABEL = { MENUNGGU_PEMBAYARAN: 'Menunggu pembayaran', DIPROSES: 'Diproses', DIKIRIM: 'Dikirim', SELESAI: 'Selesai', DIBATALKAN: 'Dibatalkan' };
const ACTION = { SELESAI: 'Beri ulasan', MENUNGGU_PEMBAYARAN: 'Bayar sekarang' };

export default async function Akun() {
  const u = await currentUser(); if (!u) redirect('/masuk');
  const orders = await db.order.findMany({ where: { userId: u.id }, orderBy: { createdAt: 'desc' } });
  const aktif = orders.filter((o) => ['MENUNGGU_PEMBAYARAN', 'DIPROSES', 'DIKIRIM'].includes(o.status)).length;
  const selesai = orders.filter((o) => o.status === 'SELESAI');
  const belanja = selesai.reduce((s, o) => s + o.total, 0);

  return (<div className="akunpage">
    <section className="ak-hero">
      <div className="ak-ava" aria-hidden="true">{(u.name || '?').trim().charAt(0).toUpperCase()}</div>
      <div className="ak-id">
        <small>Akun saya</small>
        <h1>Halo, {u.name}</h1>
        <ul className="ak-info">
          <li><Icon name="mail" size={17} />{u.email}</li>
          {u.phone && <li><Icon name="phone" size={17} />{u.phone}</li>}
          {u.address && <li><Icon name="pin" size={17} />{u.address}</li>}
        </ul>
      </div>
      <div className="ak-act">
        <a className="btn ak-shop" href="/"><Icon name="cart" size={17} /> Belanja lagi</a>
        <span className="ak-out"><Act url="/api/auth" method="POST" body={{ action: 'logout' }} label={<><Icon name="out" size={17} /> Keluar</>} go="/" /></span>
      </div>
    </section>

    <div className="ak-stats">
      <div><b>{orders.length}</b><span>Total pesanan</span></div>
      <div><b>{aktif}</b><span>Sedang berjalan</span></div>
      <div><b>{selesai.length}</b><span>Selesai</span></div>
      <div><b>{rp(belanja)}</b><span>Total belanja</span></div>
    </div>

    <div className="ak-head"><h2>Riwayat Pesanan</h2><a href="/pesanan">Cek pesanan lain</a></div>
    {orders.length ? (<div className="ak-list">
      {orders.map((o) => (<div key={o.id} className="ak-row"><a className="ak-order" href={`/pesanan?code=${o.code}&phone=${encodeURIComponent(o.phone)}`}>
        <div className="ak-o1"><b>{o.code}</b><small>{o.createdAt.toLocaleDateString('id-ID', { dateStyle: 'long' })}</small></div>
        <div className="ak-o2"><b>{rp(o.total)}</b><span className={'badge ' + o.status}>{LABEL[o.status] || o.status}</span></div>
        <span className="ak-o3">{ACTION[o.status] || 'Detail'} <Icon name="arrowR" size={16} /></span>
      </a>
        {o.receiptAt && canReceipt(o) && <a className="ak-struk" href={`/struk/${o.code}`} target="_blank" rel="noopener"><Icon name="doc" size={16} /> Lihat & cetak struk pembayaran</a>}
      </div>))}
    </div>) : (<div className="ak-empty"><div className="ak-empty-ic"><Icon name="bag" size={34} /></div><h3>Belum ada pesanan</h3><p>Pesanan pertamamu akan muncul di sini.</p><a className="btn" href="/">Mulai belanja</a></div>)}
  </div>);
}
