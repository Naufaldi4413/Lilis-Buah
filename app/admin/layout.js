import AdminShell from '@/components/AdminShell';
import { db } from '@/lib/db';
export const dynamic = 'force-dynamic';
export default async function AdminLayout({ children }) {
  let badges = {};
  try {
    const [waiting, low, otpWait] = await Promise.all([
      db.order.count({ where: { status: 'MENUNGGU_PEMBAYARAN', proof: { not: '' } } }),
      db.product.count({ where: { archived: false, stock: { lte: 10 } } }),
      db.otp.count({ where: { used: false, codeHash: '', expiresAt: { gt: new Date() } } }), // permintaan kode HP menunggu admin
    ]);
    badges = { '': waiting + otpWait, '/produk': low };
  } catch (e) {}
  return <AdminShell badges={badges}>{children}</AdminShell>;
}
