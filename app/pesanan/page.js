'use client';
import { useEffect, useState } from 'react';
import { Icon } from '@/components/AdminIcons';
const STEPS = [['MENUNGGU_PEMBAYARAN', 'Menunggu pembayaran'], ['DIPROSES', 'Diproses'], ['DIKIRIM', 'Dikirim'], ['SELESAI', 'Selesai']];
const INFO = { MENUNGGU_PEMBAYARAN: 'Selesaikan pembayaran sesuai total pesanan, lalu upload bukti pembayaran di bawah.', DIPROSES: 'Pembayaran diterima. Buahmu sedang disiapkan.', DIKIRIM: 'Pesanan dalam perjalanan ke alamatmu.', SELESAI: 'Pesanan selesai. Terima kasih sudah berbelanja!' };
const rp = (n) => 'Rp ' + n.toLocaleString('id-ID');

function Review({ item, send }) {
  const [rating, setRating] = useState(5); const [comment, setComment] = useState('');
  return (<div className="rv"><b>{item.product.name}</b>
    <div className="stars" role="radiogroup" aria-label="Rating">{[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" className={n <= rating ? 'on' : ''} onClick={() => setRating(n)} aria-label={`${n} bintang`}><Icon name="star" size={30} fill={n <= rating} /></button>)}</div>
    <textarea placeholder="Ceritakan kualitas buahnya (opsional)" value={comment} onChange={(e) => setComment(e.target.value)} />
    <button onClick={() => send('/api/reviews', JSON.stringify({ rating, comment, productId: item.productId }))}>Kirim ulasan</button></div>);
}

export default function Cek() {
  const [q, setQ] = useState({ code: '', phone: '' }); const [o, setO] = useState(null); const [err, setErr] = useState('');
  const cek = async (v = q) => {
    if (!v.code || !v.phone) return setErr('Isi kode pesanan dan nomor HP dulu.');
    const r = await fetch(`/api/orders?code=${encodeURIComponent(v.code.trim())}&phone=${encodeURIComponent(v.phone.trim())}`); const d = await r.json();
    if (r.ok) { setO(d); setErr(''); } else { setO(null); setErr(r.status === 429 ? d.error : 'Pesanan tidak ditemukan. Periksa kembali kode pesanan dan nomor HP yang dipakai saat checkout.'); }
  };
  useEffect(() => { const s = new URLSearchParams(location.search); if (s.get('code')) { const v = { code: s.get('code'), phone: s.get('phone') || '' }; setQ(v); cek(v); } }, []);
  const post = async (url, body, headers) => {
    const r = await fetch(url, { method: 'POST', body, headers }); const d = await r.json();
    r.ok ? cek({ code: o.code, phone: o.phone }) : alert(d.error);
  };
  const upload = (e) => { e.preventDefault(); const url = e.target.elements.proofUrl.value.trim(); if (!/^https:\/\//i.test(url)) return alert('URL bukti pembayaran harus diawali https://'); post('/api/orders/proof', JSON.stringify({ code: o.code, phone: o.phone, proof: url }), { 'Content-Type': 'application/json' }); };
  const send = (url, body) => { const b = JSON.parse(body); post(url, JSON.stringify({ ...b, code: o.code, phone: o.phone })); };
  const idx = o ? STEPS.findIndex(([k]) => k === o.status) : -1;
  return (<div className="nofoot">
    <h1>Cek status pesanan</h1>
    <p className="hint">Masukkan kode pesanan dan nomor HP yang kamu pakai saat checkout.</p>
    <div className="card" style={{ marginTop: 16 }}>
      <form className="cek-form" onSubmit={(e) => { e.preventDefault(); cek(); }}>
        <div><label htmlFor="c">Kode pesanan</label><input id="c" placeholder="Contoh: LBA7K3Q9" value={q.code} onChange={(e) => setQ({ ...q, code: e.target.value })} /></div>
        <div><label htmlFor="p">No. HP</label><input id="p" placeholder="08xxxxxxxxxx" value={q.phone} onChange={(e) => setQ({ ...q, phone: e.target.value })} /></div>
        <button>Cek pesanan</button></form>
      {err && <div className="err" role="alert">{err}</div>}</div>
    {o && (<div className="order">
      <div className="stack">
        <div className="card"><div className="ohead"><div><h2 style={{ margin: 0 }}>Pesanan {o.code}</h2><p className="hint" style={{ margin: 0 }}>{new Date(o.createdAt).toLocaleDateString('id-ID', { dateStyle: 'long' })}</p></div>
          <span className={'badge ' + o.status}>{o.status.replaceAll('_', ' ')}</span></div>
          {o.status === 'DIBATALKAN' ? <div className="cancel">Pesanan ini dibatalkan. Stok buah sudah dikembalikan.</div> : (<>
            <ol className="track">{STEPS.map(([k, label], i) => <li key={k} className={i < idx ? 'done' : i === idx ? 'now' : ''}>{label}</li>)}</ol>
            <p className="note">{o.method === 'COD' && o.status === 'DIPROSES' ? 'Pesanan diterima dan sedang disiapkan. Bayar tunai ke kurir saat pesanan tiba.' : INFO[o.status]}</p></>)}</div>
        {o.method === 'COD' && !['SELESAI', 'DIBATALKAN'].includes(o.status) && (<div className="card pay"><h3>Bayar di tempat (COD)</h3>
          <p>Siapkan uang tunai <b>{rp(o.total)}</b> untuk dibayarkan ke kurir saat pesanan tiba.</p>{o.pay?.note && <p className="hint">{o.pay.note}</p>}</div>)}
        {o.method !== 'COD' && o.status === 'MENUNGGU_PEMBAYARAN' && (<form className="card pay" onSubmit={upload}><h3>Bayar pesanan{o.pay ? ` (${o.pay.label})` : ''}</h3>
          {o.method === 'QRIS' ? (<div className="qrbox"><p>{o.pay?.image ? <>Scan barcode QRIS di bawah untuk membayar <b>{rp(o.total)}</b>, lalu upload bukti pembayarannya.</> : <>Kirim <b>{rp(o.total)}</b> ke nomor e-wallet di bawah, lalu upload bukti pembayarannya.</>}</p>
            {o.pay?.image ? <><img className="qrimg" src={o.pay.image} alt="Barcode QRIS" /><p><a href={o.pay.image} download>Unduh barcode</a></p></> : !o.pay?.accountNo && <p className="warn">Detail pembayaran belum tersedia, hubungi penjual.</p>}
            {o.pay?.accountNo && (<div className="rek" style={{ marginTop: 12 }}><small>{o.pay.image ? 'Atau kirim' : 'Kirim'} ke e-wallet{o.pay.bank ? ` ${o.pay.bank}` : ''}</small><b>{o.pay.accountNo}</b>{o.pay.accountName && <small>a.n. {o.pay.accountName}</small>}
              <button type="button" onClick={() => navigator.clipboard?.writeText(o.pay.accountNo).then(() => alert('No. e-wallet disalin'))}>Salin nomor</button></div>)}
            {o.pay?.note && <p className="hint">{o.pay.note}</p>}</div>)
            : (<><p>Transfer sebesar <b>{rp(o.total)}</b>, lalu upload foto bukti transfernya.</p><div className="rek"><small>{o.pay?.bank}</small><b>{o.pay?.accountNo}</b><small>a.n. {o.pay?.accountName}</small>
              <button type="button" onClick={() => navigator.clipboard?.writeText(o.pay.accountNo).then(() => alert('No. rekening disalin'))}>Salin no. rekening</button></div>
              {o.pay?.note && <p className="hint" style={{ whiteSpace: 'pre-line' }}>{o.pay.note}</p>}</>)}
          {o.proof && <><p><Icon name="check" size={18} className="ico-in ok" /> Bukti sudah terkirim, menunggu dicek admin.</p><img className="proof" src={o.proof} alt="Bukti pembayaran" /></>}
          <input type="url" name="proofUrl" placeholder="Paste URL gambar bukti pembayaran" required /><button>{o.proof ? 'Ganti bukti' : 'Kirim bukti'}</button></form>)}
        <div className="card"><h3>Isi pesanan</h3>
          {o.items.map((i) => <div className="line" key={i.id}><span>{i.product.name} <small style={{ color: 'var(--muted)' }}>x{i.qty}</small></span><b>{rp(i.price * i.qty)}</b></div>)}</div>
        {o.status === 'SELESAI' && (<div className="card"><h3>Bagaimana buahnya?</h3><p className="hint">Memberi ulasan itu opsional.</p>
          {o.items.map((i) => o.reviews.some((r) => r.productId === i.productId)
            ? <p key={i.id} className="rv"><Icon name="check" size={16} className="ico-in ok" /> Ulasan untuk {i.product.name} sudah terkirim.</p> : <Review key={i.id} item={i} send={send} />)}</div>)}
      </div>
      <div className="stack">
        <div className="card sum"><h3>Ringkasan</h3>
          <div className="line"><span>Pembayaran</span><span>{o.pay?.label || o.method}</span></div>
          <div className="line"><span>Subtotal</span><span>{rp(o.subtotal || o.total)}</span></div>
          {o.discount > 0 && <div className="line disc"><span>Diskon ({o.voucher})</span><span>-{rp(o.discount)}</span></div>}
          <div className="line total"><span>Total</span><span>{rp(o.total)}</span></div></div>
        <div className="card"><h3>Pengiriman</h3><p className="dl"><b>{o.name}</b>{o.phone}</p><p className="dl">{o.address}</p></div>
      </div></div>)}
  </div>);
}
