'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Icon } from '@/components/AdminIcons';

const ago = (t) => { const s = Math.max(0, Math.floor((Date.now() - new Date(t)) / 1000)); if (s < 60) return 'baru saja'; const m = Math.floor(s / 60); return m < 60 ? `${m} menit lalu` : `${Math.floor(m / 60)} jam lalu`; };
const waLink = (phone, code, minutes) => `https://wa.me/62${phone.replace(/^0/, '')}?text=${encodeURIComponent(`Kode verifikasi Lilis Buah: *${code}*\nBerlaku ${minutes} menit. Jangan berikan kode ini kepada siapa pun.`)}`;

export default function OtpRequests() {
  const router = useRouter();
  const [items, setItems] = useState(null); const [codes, setCodes] = useState({}); const [busy, setBusy] = useState(0);
  const prev = useRef(-1); const base = useRef('');

  const load = async () => {
    try {
      const res = await fetch('/api/admin/otp', { cache: 'no-store' }); if (!res.ok) return;
      const d = await res.json(); setItems(d.items);
      const n = d.items.filter((i) => !i.hasCode).length;
      if (!base.current) base.current = document.title.replace(/^\(\d+\) /, '');
      document.title = (n ? `(${n}) ` : '') + base.current;
      if (prev.current !== -1 && n > prev.current) { try { const a = new (window.AudioContext || window.webkitAudioContext)(), o = a.createOscillator(); o.connect(a.destination); o.frequency.value = 880; o.start(); o.stop(a.currentTime + 0.25); } catch {} }
      if (prev.current !== -1 && n !== prev.current) router.refresh(); // perbarui lencana menu admin
      prev.current = n;
    } catch {}
  };
  useEffect(() => { load(); const t = setInterval(load, 7000); return () => { clearInterval(t); if (base.current) document.title = base.current; }; }, []);

  const make = async (id) => {
    setBusy(id);
    const res = await fetch(`/api/admin/otp/${id}`, { method: 'POST' }); const d = await res.json().catch(() => ({}));
    setBusy(0);
    if (!res.ok) { alert(d.error || 'Gagal membuat kode'); return load(); }
    setCodes((c) => ({ ...c, [id]: d })); load();
  };
  const dismiss = async (id) => { if (!confirm('Abaikan permintaan ini?')) return; await fetch(`/api/admin/otp/${id}`, { method: 'DELETE' }); load(); };

  const waiting = (items || []).filter((i) => !i.hasCode).length;
  return (<section className={'panel otpq' + (waiting ? ' hot' : '')} id="verifikasi">
    <div className="panel-h"><div><h3><Icon name="shield" size={18} className="ico-in" /> Permintaan kode verifikasi HP{waiting ? <span className="otpq-n">{waiting}</span> : null}</h3>
      <small>Pelanggan yang mengisi nomor WhatsApp di checkout muncul di sini. Buat kode, lalu kirim lewat WhatsApp Anda.</small></div></div>
    {items === null && <p className="empty">Memuat...</p>}
    {items && !items.length && <p className="empty ok"><Icon name="check" size={18} className="ico-in" /> Tidak ada permintaan kode.</p>}
    {items && items.map((i) => { const c = codes[i.id]; return (<div className="otpq-row" key={i.id}>
      <div className="otpq-who"><b>{i.phone}</b><small>{ago(i.createdAt)}{i.hasCode ? ' · kode sudah dibuat, menunggu pelanggan memasukkan' : ' · menunggu kode dari admin'}</small></div>
      {c ? (<div className="otpq-code"><span className="otpq-digits">{c.code}</span>
        <a className="otpq-wa" href={waLink(c.phone, c.code, c.minutes)} target="_blank" rel="noopener">Kirim lewat WhatsApp</a>
        <button type="button" onClick={() => navigator.clipboard?.writeText(c.code).then(() => alert('Kode disalin'))}>Salin</button></div>)
        : (<div className="otpq-act"><button type="button" disabled={busy === i.id} onClick={() => make(i.id)}>{i.hasCode ? 'Buat ulang kode' : 'Buat kode'}</button>
          <button type="button" className="danger" onClick={() => dismiss(i.id)}>Abaikan</button></div>)}
    </div>); })}
  </section>);
}
