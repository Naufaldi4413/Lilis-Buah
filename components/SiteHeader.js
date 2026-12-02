'use client';
import { usePathname } from 'next/navigation';
import { Icon } from '@/components/AdminIcons';
export default function SiteHeader({ userName, isAdmin }) {
  const path = usePathname() || '';
  // di semua halaman admin (termasuk halaman login admin) header hanya berisi logo toko, tanpa menu publik
  const admin = path.startsWith('/admin');
  return (
    <header>
      <nav>
        {admin ? <a className="brand" href="/admin" aria-label="Lilis Buah"><img src="/logo.png" alt="Lilis Buah" className="logo" /></a> : (<>
          <a className="brand" href="/" aria-label="Lilis Buah"><img src="/logo.png" alt="Lilis Buah" className="logo" /></a>
          <span className="nbreak" aria-hidden="true" />
          <a href="/" className="navi"><Icon name="fruit" size={18} /><span className="nl">Katalog</span></a>
          <a href="/promo" className="navi"><Icon name="tag" size={18} /><span className="nl">Promo</span></a>
          <a href="/pesanan" className="navi"><Icon name="search" size={18} /><span className="nl">Cek Pesanan</span></a>
          <a href="/keranjang" className="navi"><Icon name="cart" size={18} /><span className="nl">Keranjang</span></a>
          {isAdmin ? <a className="cta navi" href="/admin"><Icon name="grid" size={18} /><span className="nl">Dashboard</span></a> : userName ? <a className="cta navi" href="/akun"><Icon name="user" size={18} /><span className="nl">{userName}</span></a> : <a className="cta navi" href="/masuk"><Icon name="user" size={18} /><span className="nl">Masuk</span></a>}
        </>)}
      </nav>
    </header>
  );
}
