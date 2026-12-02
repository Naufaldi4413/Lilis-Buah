const { PrismaClient } = require('@prisma/client'); const p = new PrismaClient();
(async () => {
  if (!(await p.product.count())) await p.product.createMany({ data: [
    { name: 'Apel Fuji', price: 35000, stock: 40, description: 'Manis dan renyah, harga per kg.' },
    { name: 'Jeruk Mandarin', price: 28000, stock: 50, description: 'Segar, kaya vitamin C, per kg.' },
    { name: 'Mangga Harum Manis', price: 25000, stock: 30, description: 'Daging tebal dan manis, per kg.' },
    { name: 'Anggur Hijau', price: 60000, stock: 8, description: 'Tanpa biji, per kg.' },
    { name: 'Pisang Cavendish', price: 22000, stock: 45, description: 'Matang sempurna, manis dan lembut, per kg.', image: '/uploads/pisang-cavendish.png' },
    { name: 'Semangka Merah', price: 12000, stock: 25, description: 'Segar, banyak air dan manis, per kg.', image: '/uploads/semangka-merah.png' },
    { name: 'Stroberi Segar', price: 55000, stock: 15, description: 'Merah merekah, asam manis, per kg.', image: '/uploads/stroberi-segar.png' },
    { name: 'Nanas Madu', price: 18000, stock: 35, description: 'Daging kuning, manis dan tidak menggigit, per buah.', image: '/uploads/nanas-madu.png' } ]});
  if (!(await p.voucher.count())) await p.voucher.create({ data: { code: 'LILIS10', title: 'Diskon 10% semua buah', percent: 10 } });
  const pm = [['QRIS', 'QRIS', 'Scan barcode QRIS dengan aplikasi e-wallet atau mobile banking.'], ['TRANSFER', 'Transfer Bank', ''], ['COD', 'Bayar di Tempat (COD)', 'Bayar tunai ke kurir saat pesanan tiba. Siapkan uang pas.']];
  for (const [key, label, note] of pm) if (!(await p.paymentMethod.findUnique({ where: { key } }))) await p.paymentMethod.create({ data: { key, label, note } });
  console.log('Seed selesai');
})();
