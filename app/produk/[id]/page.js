import { db, rp, avg } from '@/lib/db';
import { tint } from '@/lib/emoji';
import { Icon, Stars } from '@/components/AdminIcons';
import FruitArt from '@/components/FruitArt';
import { notFound } from 'next/navigation';
import AddToCart from '@/components/AddToCart';
export const dynamic = 'force-dynamic';
export default async function Detail({ params }) {
  const p = await db.product.findUnique({ where: { id: +params.id }, include: { reviews: { where: { hidden: false }, orderBy: { createdAt: 'desc' } } } });
  if (!p || p.archived) notFound();
  return (<><p><a href="/"><Icon name="arrowL" size={16} /> Kembali ke katalog</a></p>
    <div className="card" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(280px,100%),1fr))', gap: 28 }}>
      <div style={{ background: tint(p.id), borderRadius: 16, minHeight: 300, display: 'grid', placeItems: 'center', overflow: 'hidden' }}>
        {p.image ? <img src={p.image} alt={p.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <FruitArt name={p.name} size={220} />}</div>
      <div><h1 style={{ marginTop: 0 }}>{p.name}</h1>
        <p className="meta" style={{ justifyContent: 'flex-start', gap: 14 }}><span className="price">{rp(p.price)}</span><span className={'stock' + (p.stock <= 10 ? ' low' : '')}>{p.stock < 1 ? 'Stok habis' : `Stok ${p.stock}`}</span></p>
        <p>{p.description}</p><p className="rate">Kategori: {p.category}</p><AddToCart p={p} /></div></div>
    <h2>Ulasan pembeli {avg(p.reviews) && <>(<Icon name="star" size={18} fill className="ico-in star-on" /> {avg(p.reviews)})</>}</h2>
    {p.reviews.map((r) => <div className="card" style={{ marginBottom: 10 }} key={r.id}><b>{r.name}</b> <Stars value={r.rating} /><br />{r.comment}</div>)}
    {!p.reviews.length && <p>Belum ada ulasan untuk buah ini.</p>}</>);
}
