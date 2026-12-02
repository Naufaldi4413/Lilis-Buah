'use client';
import { useEffect, useRef, useState } from 'react';
import { Icon } from '@/components/AdminIcons';
import FruitArt from '@/components/FruitArt';
export default function CartToast() {
  const [t, setT] = useState(null); const timer = useRef();
  useEffect(() => {
    const on = (e) => { setT({ ...e.detail, k: Date.now() }); clearTimeout(timer.current); timer.current = setTimeout(() => setT(null), 5000); };
    window.addEventListener('cart-toast', on);
    return () => { window.removeEventListener('cart-toast', on); clearTimeout(timer.current); };
  }, []);
  if (!t) return null;
  return (<div className="toast" key={t.k} role="status" aria-live="polite">
    <span className="toast-ok"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg></span>
    <div className="toast-body">
      <b>{t.full ? 'Stok sudah maksimal' : 'Berhasil ditambahkan!'}</b>
      <p>{t.full ? `Jumlah ${t.name} di keranjang sudah sebesar stok yang tersedia.` : `${t.name} berhasil ditambahkan ke keranjang belanja Anda.`}</p>
      <a href="/keranjang">Lihat Keranjang</a>
    </div>
    <div className="toast-pic">{t.image ? <img src={t.image} alt="" /> : <FruitArt name={t.name} size={52} />}</div>
    <button className="toast-x" onClick={() => setT(null)} aria-label="Tutup"><Icon name="close" size={18} /></button>
  </div>);
}
