// Menambah 4 buah baru ke database yang sudah berjalan (aman dijalankan berulang).
// Pakai: node prisma/add-fruits.js
const { PrismaClient } = require('@prisma/client'); const p = new PrismaClient();
const fruits = [
  { name: 'Pisang Cavendish', price: 22000, stock: 45, description: 'Matang sempurna, manis dan lembut, per kg.', image: '/uploads/pisang-cavendish.png' },
  { name: 'Semangka Merah', price: 12000, stock: 25, description: 'Segar, banyak air dan manis, per kg.', image: '/uploads/semangka-merah.png' },
  { name: 'Stroberi Segar', price: 55000, stock: 15, description: 'Merah merekah, asam manis, per kg.', image: '/uploads/stroberi-segar.png' },
  { name: 'Nanas Madu', price: 18000, stock: 35, description: 'Daging kuning, manis dan tidak menggigit, per buah.', image: '/uploads/nanas-madu.png' },
];
(async () => {
  for (const f of fruits) {
    const ada = await p.product.findFirst({ where: { name: f.name } });
    if (ada) { console.log('Sudah ada:', f.name); continue; }
    await p.product.create({ data: f }); console.log('Ditambahkan:', f.name);
  }
  await p.$disconnect();
})();
