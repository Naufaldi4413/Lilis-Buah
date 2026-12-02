import { db } from '@/lib/db';
import { LIMITS, maintenance } from '@/lib/security';
import { otpRequired, provider } from '@/lib/otp';
import { Icon } from '@/components/AdminIcons';
import Act from '@/components/Act';
import BlockForm from '@/components/BlockForm';
export const dynamic = 'force-dynamic';
const rp = (n) => 'Rp ' + n.toLocaleString('id-ID');

export default async function Keamanan() {
  await maintenance();
  const since = new Date(Date.now() - 30 * 864e5);
  const [blocked, cancelled, unverified, expiredNow] = await Promise.all([
    db.blocked.findMany({ orderBy: { id: 'desc' } }),
    db.order.groupBy({ by: ['phone'], where: { status: 'DIBATALKAN', createdAt: { gte: since } }, _count: { _all: true }, having: { phone: { _count: { gte: 2 } } } }),
    db.order.count({ where: { verified: false, status: { not: 'DIBATALKAN' }, createdAt: { gte: since } } }),
    db.order.count({ where: { status: 'MENUNGGU_PEMBAYARAN', method: { not: 'COD' }, proof: '' } }),
  ]);
  const blockedPhones = new Set(blocked.filter((b) => b.type === 'PHONE').map((b) => b.value));
  const suspicious = cancelled.filter((c) => !blockedPhones.has(c.phone));
  const otpOn = otpRequired(), prov = provider();
  return (<><h1>Keamanan & Anti Pesanan Fiktif</h1>
    <p className="hint">Perlindungan berjalan otomatis. Di sini kamu bisa memblokir pembeli yang terbukti memesan palsu.</p>

    <div className="card" style={{ marginTop: 16 }}><h3>Status perlindungan</h3>
      <p>{otpOn ? <Icon name="check" size={18} className="ico-in ok" /> : <Icon name="alert" size={18} className="ico-in bad" />} Verifikasi nomor HP (OTP WhatsApp): <b>{otpOn ? 'Aktif' : 'MATI'}</b> <small>({prov || 'belum diatur'})</small></p>
      {!prov && <p className="warn">OTP_PROVIDER belum diatur di environment. Selama belum diatur, pembeli tidak bisa checkout. Lihat README.</p>}
      {prov === 'console' && <p className="warn">Mode lokal: kode OTP hanya dicetak di terminal, bukan dikirim ke pembeli. Jangan dipakai di toko sungguhan.</p>}
      <ul className="seclist">
        <li>Maks. <b>{LIMITS.orderPerIpHour}</b> pesanan per IP per jam, <b>{LIMITS.orderPerPhoneDay}</b> per nomor HP per hari</li>
        <li>Maks. <b>{LIMITS.pendingPerPhone}</b> pesanan belum dibayar dan <b>{LIMITS.activeCodPerPhone}</b> COD aktif per nomor HP</li>
        <li>COD maksimal <b>{rp(LIMITS.codMax)}</b>, satu pesanan maksimal <b>{rp(LIMITS.orderMax)}</b>, satu voucher hanya sekali per nomor HP</li>
        <li>Pesanan non-COD tanpa bukti bayar dibatalkan otomatis setelah <b>{LIMITS.unpaidHours} jam</b> (stok kembali). Saat ini ada {expiredNow} pesanan yang menunggu pembayaran</li>
        <li>Admin tidak bisa memproses pesanan transfer/QRIS sebelum ada bukti pembayaran</li>
        <li>Pesanan aktif 30 hari terakhir tanpa verifikasi OTP (pesanan lama): <b>{unverified}</b></li>
      </ul></div>

    <h3 style={{ marginTop: 24 }}>Perlu dicek: sering membatalkan pesanan</h3>
    <table><thead><tr><th>Nomor HP</th><th>Dibatalkan (30 hari)</th><th></th></tr></thead><tbody>
      {suspicious.map((s) => (<tr key={s.phone}><td>{s.phone}</td><td>{s._count._all}x</td>
        <td><Act url="/api/admin/blocklist" method="POST" body={{ type: 'PHONE', value: s.phone, reason: 'Pesanan dibatalkan berulang' }} ask={`Blokir ${s.phone}? Nomor ini tidak akan bisa memesan lagi.`} label="Blokir" /></td></tr>))}
      {!suspicious.length && <tr><td colSpan="3" className="empty">Tidak ada nomor yang mencurigakan.</td></tr>}</tbody></table>

    <div className="grid" style={{ marginTop: 24 }}><BlockForm /></div>

    <h3 style={{ marginTop: 24 }}>Daftar blokir</h3>
    <table><thead><tr><th>Jenis</th><th>Nilai</th><th>Alasan</th><th>Sejak</th><th></th></tr></thead><tbody>
      {blocked.map((b) => (<tr key={b.id}><td>{b.type === 'PHONE' ? 'No. HP' : 'IP'}</td><td>{b.value}</td><td>{b.reason || '-'}</td><td>{b.createdAt.toLocaleDateString('id-ID')}</td>
        <td><Act url={`/api/admin/blocklist/${b.id}`} method="DELETE" ask="Buka blokir?" label="Buka blokir" /></td></tr>))}
      {!blocked.length && <tr><td colSpan="5" className="empty">Belum ada yang diblokir.</td></tr>}</tbody></table></>);
}
