import './globals.css';
import { currentUser, isAdmin } from '@/lib/auth';
import SiteHeader from '@/components/SiteHeader';
import CartToast from '@/components/CartToast';
export const viewport = { width: 'device-width', initialScale: 1, themeColor: '#2E7D32' };
export const metadata = { title: 'Lilis Buah', description: 'Toko buah segar Lilis Buah' };
export default async function Layout({ children }) {
  const u = await currentUser();
  const admin = await isAdmin();
  return (
    <html lang="id" suppressHydrationWarning>
      <body suppressHydrationWarning>
        <SiteHeader userName={u?.name} isAdmin={admin} />
        <CartToast />
        <main>{children}</main>
        <footer>
          <div className="foot">
            <div className="foot-brand">
              <img src="/logo.png" alt="Lilis Buah" className="logo-foot" />
              <p>Buah segar pilihan, dipanen setiap hari dan diantar langsung ke depan pintu Anda.</p>
            </div>
            <div>
              <span className="foot-title">Belanja</span>
              <a href="/">Katalog buah</a><a href="/promo">Promo</a><a href="/keranjang">Keranjang</a>
            </div>
            <div>
              <span className="foot-title">Akun</span>
              <a href="/pesanan">Cek pesanan</a>
              {admin ? <a href="/admin">Dashboard admin</a> : u ? <a href="/akun">Akun saya</a> : <><a href="/masuk">Masuk</a><a href="/daftar">Daftar</a></>}
            </div>
            <div>
              <span className="foot-title">Pembayaran</span>
              <div className="paychips"><span>QRIS</span><span>Transfer Bank</span><span>COD</span></div>
            </div>
          </div>
          <div className="copy">© {new Date().getFullYear()} Lilis Buah. Semua hak dilindungi.</div>
        </footer>
      </body>
    </html>
  );
}
