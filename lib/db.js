import { PrismaClient } from '@prisma/client';
export const db = globalThis.prisma || new PrismaClient();
if (process.env.NODE_ENV !== 'production') globalThis.prisma = db;
export const rp = (n) => 'Rp ' + n.toLocaleString('id-ID');
export const STATUS = ['MENUNGGU_PEMBAYARAN', 'DIPROSES', 'DIKIRIM', 'SELESAI', 'DIBATALKAN'];
export const avg = (rs) => (rs.length ? (rs.reduce((s, r) => s + r.rating, 0) / rs.length).toFixed(1) : null);
