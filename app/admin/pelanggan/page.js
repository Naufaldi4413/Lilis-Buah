import { db } from '@/lib/db';
export const dynamic = 'force-dynamic';
export default async function Pelanggan() {
  const [users, guests] = await Promise.all([db.user.findMany({ include: { _count: { select: { orders: true } } } }), db.order.groupBy({ by: ['name', 'phone'], where: { userId: null }, _count: { _all: true } })]);
  return (<><h1>Pelanggan</h1><h3>Pembeli dengan akun</h3><table><thead><tr><th>Nama</th><th>Email</th><th>HP</th><th>Pesanan</th></tr></thead><tbody>
    {users.map((u) => <tr key={u.id}><td>{u.name}</td><td>{u.email}</td><td>{u.phone}</td><td>{u._count.orders}</td></tr>)}</tbody></table>
    <h3>Pembeli tamu</h3><table><thead><tr><th>Nama</th><th>HP</th><th>Pesanan</th></tr></thead><tbody>
    {guests.map((g, i) => <tr key={i}><td>{g.name}</td><td>{g.phone}</td><td>{g._count._all}</td></tr>)}</tbody></table></>);
}
