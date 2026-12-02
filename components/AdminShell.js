'use client';
import { useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { Icon } from '@/components/AdminIcons';

const GROUPS = [
  ['MENU', [['', 'Dashboard', 'grid'], ['/produk', 'Produk & Stok', 'box'], ['/promo', 'Promo', 'tag'], ['/pembayaran', 'Pembayaran', 'card']]],
  ['MANAJEMEN', [['/ulasan', 'Ulasan', 'star'], ['/pelanggan', 'Pelanggan', 'users'], ['/laporan', 'Laporan', 'chart'], ['/keamanan', 'Keamanan', 'shield']]],
];
const TITLES = { '': 'Dashboard', '/produk': 'Produk & Stok', '/promo': 'Promo & Voucher', '/pembayaran': 'Pembayaran', '/ulasan': 'Ulasan', '/pelanggan': 'Pelanggan', '/laporan': 'Laporan', '/keamanan': 'Keamanan & Blokir' };

export default function AdminShell({ children, badges = {} }) {
  const path = usePathname() || '';
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  if (path.startsWith('/admin/login')) return children;
  const sub = path.replace(/^\/admin/, '');
  const base = '/' + sub.split('/')[1];
  const active = (h) => (h === '' ? sub === '' : sub === h || sub.startsWith(h + '/'));
  const title = sub === '' ? 'Dashboard' : TITLES[base] || 'Admin';
  const logout = async () => { await fetch('/api/login', { method: 'DELETE' }); location.href = '/masuk'; };

  return (<div className="adm">
    <div className={'adm-scrim' + (open ? ' on' : '')} onClick={() => setOpen(false)} />
    <aside className={'adm-side' + (open ? ' open' : '')}>
      <a className="adm-brand" href="/admin" aria-label="Lilis Buah"><img src="/logo.png" alt="Lilis Buah" /></a>
      <div className="adm-nav" role="navigation" aria-label="Menu admin">
        {GROUPS.map(([g, items]) => (<div key={g}><div className="adm-grp">{g}</div>
          {items.map(([h, t, ic]) => (<a key={h} href={'/admin' + h} className={active(h) ? 'on' : ''} aria-current={active(h) ? 'page' : undefined}>
            <Icon name={ic} /><span>{t}</span>{badges[h] > 0 && <em className={h === '/produk' ? 'warn' : ''}>{badges[h]}</em>}</a>))}
        </div>))}
        <div><div className="adm-grp">LAINNYA</div>
          <a href="/"><Icon name="store" /><span>Lihat Toko</span></a>
          <button type="button" onClick={logout}><Icon name="out" /><span>Keluar Admin</span></button></div>
      </div>
    </aside>
    <div className="adm-body">
      <header className="adm-top">
        <button type="button" className="adm-burger" onClick={() => setOpen(true)} aria-label="Buka menu"><Icon name="menu" /></button>
        <div className="adm-title">{title}</div>
        <a className="adm-shop" href="/"><Icon name="store" size={18} /><span>Lihat toko</span></a>
        <div className="adm-user"><div className="adm-ava">A</div><div><b>Admin</b><small>Pemilik Toko</small></div></div>
      </header>
      <div className="adm-content">{children}</div>
    </div>
  </div>);
}
