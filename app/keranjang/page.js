'use client';
import { useEffect, useRef, useState } from 'react';
import { Icon } from '@/components/AdminIcons';
const clampQty = (v) => Math.max(1, Math.min(50, Math.floor(+v) || 1));
export default function Cart() {
  const [cart, setCart] = useState([]); const [f, setF] = useState({ name: '', phone: '', address: '', voucher: '' }); const [err, setErr] = useState(''); const [pays, setPays] = useState([]); const [loggedIn, setLoggedIn] = useState(false); const [method, setMethod] = useState('');
  const [busy, setBusy] = useState(false); const [ft, setFt] = useState(''); const [hp, setHp] = useState('');
  // verifikasi nomor HP (OTP WhatsApp)
  const [otp, setOtp] = useState({ required: true, verified: false, sent: false, code: '', msg: '', err: '', busy: false, wait: 0, dev: '' });
  const patch = (p) => setOtp((o) => ({ ...o, ...p }));
  const timer = useRef(null);
  useEffect(() => {
    fetch('/api/payments').then((r) => r.json()).then((l) => { setPays(l); setMethod(l[0]?.key || ''); });
    fetch('/api/form-token').then((r) => r.json()).then((d) => setFt(d.ft));
    setCart(JSON.parse(localStorage.getItem('cart') || '[]'));
    fetch('/api/auth').then((r) => r.json()).then(({ user }) => { if (user) { setLoggedIn(true); setF((x) => ({ ...x, name: user.name, phone: user.phone, address: user.address })); } });
  }, []);
  // cek status verifikasi setiap nomor HP berubah
  useEffect(() => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      fetch('/api/otp?phone=' + encodeURIComponent(f.phone)).then((r) => r.json()).then((d) => setOtp((o) => ({ ...o, required: d.required, verified: !!d.verified, sent: !d.verified && d.requestedWait > 0, wait: d.verified ? 0 : d.requestedWait || 0, dev: '', msg: !d.verified && d.requestedWait > 0 ? 'Kode sudah diminta untuk nomor ini. Tunggu admin mengirim kode ke WhatsApp, lalu masukkan di bawah. Tidak perlu minta lagi.' : '' })));
    }, 400);
    return () => clearTimeout(timer.current);
  }, [f.phone]);
  useEffect(() => { if (otp.wait <= 0) return; const t = setTimeout(() => patch({ wait: otp.wait - 1 }), 1000); return () => clearTimeout(t); }, [otp.wait]);

  const save = (c) => { setCart(c); localStorage.setItem('cart', JSON.stringify(c)); };
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const total = cart.reduce((s, c) => s + c.price * c.qty, 0);

  const sendCode = async () => {
    patch({ busy: true, err: '', msg: '', dev: '' });
    const r = await fetch('/api/otp', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ phone: f.phone }) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) return patch({ busy: false, err: d.error || 'Gagal mengirim kode' });
    patch({ busy: false, sent: true, wait: 300, msg: d.manual ? 'Permintaan terkirim ke admin. Admin akan mengirim kode 6 digit ke WhatsApp ' + f.phone + '. Mohon tunggu sebentar, lalu masukkan kodenya di sini.' : 'Kode 6 digit dikirim ke WhatsApp ' + f.phone + '. Berlaku 5 menit.', dev: d.devCode ? 'Mode lokal, kode: ' + d.devCode : '' });
  };
  const checkCode = async () => {
    patch({ busy: true, err: '' });
    const r = await fetch('/api/otp', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ phone: f.phone, code: otp.code }) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) return patch({ busy: false, err: d.error || 'Kode salah' });
    patch({ busy: false, verified: true, sent: false, code: '', msg: '', dev: '' });
  };

  const submit = async () => {
    if (busy) return; setErr('');
    if (otp.required && !otp.verified) return setErr('Verifikasi nomor HP dulu (tombol "Minta kode" di bawah kolom No. HP).');
    setBusy(true);
    try {
      const r = await fetch('/api/orders', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...f, items: cart.map((c) => ({ id: c.id, qty: c.qty })), method, website: hp, ft }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) { if (d.needVerify) patch({ verified: false }); setBusy(false); return setErr(d.error || 'Gagal membuat pesanan'); }
      localStorage.removeItem('cart'); location.href = `/pesanan?code=${d.code}&phone=${encodeURIComponent(d.phone)}`;
    } catch { setBusy(false); setErr('Tidak dapat terhubung, coba lagi'); }
  };
  if (!cart.length) return <div className="nofoot"><p>Keranjang kosong.</p></div>;
  return (<div className="nofoot"><h1>Keranjang & Checkout</h1>
    <table className="carttbl"><tbody>{cart.map((c, i) => (<tr key={c.id}><td>{c.name}</td>
      <td><input type="number" min="1" max="50" value={c.qty} onChange={(e) => save(cart.map((x, j) => j === i ? { ...x, qty: clampQty(e.target.value) } : x))} /></td>
      <td>Rp {(c.price * c.qty).toLocaleString('id-ID')}</td><td><button onClick={() => save(cart.filter((_, j) => j !== i))}>Hapus</button></td></tr>))}</tbody></table>
    <h3>Subtotal: Rp {total.toLocaleString('id-ID')}</h3>
    <div className="card">
      <input placeholder="Nama penerima" value={f.name} onChange={set('name')} maxLength={80} autoComplete="name" />
      <input placeholder="No. HP (contoh: 081234567890)" value={f.phone} onChange={set('phone')} inputMode="tel" autoComplete="tel" maxLength={20} />
      {otp.required && (otp.verified
        ? <p className="otp-ok"><Icon name="check" size={18} className="ico-in" /> Nomor HP terverifikasi</p>
        : (<div className="otpbox">
          <p><b>Verifikasi nomor HP</b><small>Admin akan mengirim kode 6 digit ke WhatsApp nomor ini untuk memastikan pesanan asli.</small></p>
          <button type="button" onClick={sendCode} disabled={otp.busy || otp.wait > 0 || f.phone.replace(/\D/g, '').length < 9}>{otp.wait > 0 ? `Minta ulang (${Math.floor(otp.wait / 60)}:${String(otp.wait % 60).padStart(2, '0')})` : otp.sent ? 'Minta ulang kode' : 'Minta kode'}</button>
          {otp.sent && (<div className="otprow"><input placeholder="6 digit kode" value={otp.code} onChange={(e) => patch({ code: e.target.value.replace(/\D/g, '').slice(0, 6) })} inputMode="numeric" autoComplete="one-time-code" maxLength={6} />
            <button type="button" onClick={checkCode} disabled={otp.busy || otp.code.length !== 6}>Verifikasi</button></div>)}
          {otp.msg && <small className="otp-msg">{otp.msg}</small>}
          {otp.dev && <small className="otp-msg">{otp.dev}</small>}
          {otp.err && <p className="warn" role="alert">{otp.err}</p>}
        </div>))}
      <textarea placeholder="Alamat pengiriman lengkap" value={f.address} onChange={set('address')} maxLength={300} autoComplete="street-address" />
      <input placeholder="Kode voucher (opsional)" value={f.voucher} onChange={set('voucher')} maxLength={30} />
      {/* kolom jebakan untuk bot: disembunyikan dari pengguna asli */}
      <div aria-hidden="true" style={{ position: 'absolute', left: '-9999px', width: 1, height: 1, overflow: 'hidden' }}>
        <label>Website<input tabIndex={-1} autoComplete="off" value={hp} onChange={(e) => setHp(e.target.value)} /></label></div>
      <h3>Metode pembayaran</h3>
      <div className="paymeth">{pays.map((p) => (<label key={p.key}><input type="radio" name="method" value={p.key} checked={method === p.key} onChange={() => setMethod(p.key)} />
        <span><b>{p.label}</b>{p.key === 'COD' && <small>Bayar tunai ke kurir saat pesanan tiba (ada batas nilai pesanan)</small>}{p.key === 'QRIS' && <small>Barcode / nomor e-wallet muncul setelah pesanan dibuat</small>}{p.key === 'TRANSFER' && <small>No. rekening muncul setelah pesanan dibuat</small>}</span></label>))}
        {!pays.length && <p className="warn">Belum ada metode pembayaran aktif. Hubungi penjual.</p>}</div>
      {err && <p className="warn" role="alert">{err}</p>}<button onClick={submit} disabled={!method || busy || !ft}>{busy ? 'Memproses...' : 'Konfirmasi Pesanan'}</button>
      {loggedIn ? <p><small>Masuk sebagai akunmu. Data pengiriman terisi otomatis dan pesanan tersimpan di riwayat.</small></p> : <p><small>Punya akun? <a href="/masuk">Masuk</a> agar data terisi otomatis dan riwayat tersimpan.</small></p>}</div></div>);
}
