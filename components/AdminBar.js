'use client';
import { usePathname } from 'next/navigation';
import Act from '@/components/Act';
const MENU = [['', 'Dashboard'], ['/produk', 'Produk & Stok'], ['/promo', 'Promo'], ['/pembayaran', 'Pembayaran'], ['/ulasan', 'Ulasan'], ['/pelanggan', 'Pelanggan'], ['/laporan', 'Laporan']];
export default function AdminBar() {
  // menu admin disembunyikan di halaman login
  if ((usePathname() || '').startsWith('/admin/login')) return null;
  return (<div className="bar">
    {MENU.map(([h, t]) => <a key={h} href={'/admin' + h}>{t}</a>)}
    <Act url="/api/login" method="DELETE" label="Keluar Admin" go="/admin/login" />
  </div>);
}
