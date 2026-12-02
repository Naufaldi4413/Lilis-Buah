import { db } from './db';
export const DEFAULTS = [
  { key: 'QRIS', label: 'QRIS', note: 'Scan barcode QRIS dengan aplikasi e-wallet atau mobile banking.' },
  { key: 'TRANSFER', label: 'Transfer Bank', note: '' },
  { key: 'COD', label: 'Bayar di Tempat (COD)', note: 'Bayar tunai ke kurir saat pesanan tiba. Siapkan uang pas.' },
];
export const isQR = (key) => key === 'QRIS';
export async function ensureMethods() {
  const have = new Set((await db.paymentMethod.findMany({ select: { key: true } })).map((m) => m.key));
  for (const d of DEFAULTS) if (!have.has(d.key)) await db.paymentMethod.create({ data: d });
  const all = await db.paymentMethod.findMany();
  return DEFAULTS.map((d) => all.find((m) => m.key === d.key));
}
// metode yang boleh dipilih pembeli: QRIS cukup punya gambar barcode ATAU no. e-wallet, Transfer harus sudah ada no. rekening
export const available = (m) => m.enabled && (m.key === 'QRIS' ? !!(m.image || m.accountNo) : m.key === 'TRANSFER' ? !!m.accountNo : true);
