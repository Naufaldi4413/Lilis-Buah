import { db } from '@/lib/db';
import { notFound } from 'next/navigation';
import AdminForm from '@/components/AdminForm';
export default async function Edit({ params }) {
  const p = await db.product.findUnique({ where: { id: +params.id } }); if (!p) notFound();
  return (<><h1>Edit {p.name}</h1>{p.image && <img src={p.image} width="120" />}
    <AdminForm url={`/api/admin/products/${p.id}`} method="PATCH" redirect="/admin/produk" title="Edit Produk" defaults={p}
      fields={[{ name: 'name', label: 'Nama', req: true }, { name: 'price', label: 'Harga', type: 'number', req: true }, { name: 'category', label: 'Kategori' }, { name: 'description', label: 'Deskripsi', type: 'textarea' }, { name: 'image', label: 'URL foto (opsional)', type: 'url' }]} /></>);
}
