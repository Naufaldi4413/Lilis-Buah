import { db, rp, avg } from '@/lib/db';
import { Icon } from '@/components/AdminIcons';
import FruitArt from '@/components/FruitArt';
import AddToCart from '@/components/AddToCart';
export const dynamic = 'force-dynamic';
const ico = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', viewBox: '0 0 64 48', width: 64, height: 48, 'aria-hidden': true };
const STEPS = [
  { t: 'Pilih Buah', d: 'Masukkan buah favoritmu ke keranjang.', i: <svg {...ico}><path d="M4 6h8l6 24h28l6-18H14" /><circle cx="22" cy="40" r="3" /><circle cx="42" cy="40" r="3" /></svg> },
  { t: 'Data Diri', d: 'Isi nama, nomor HP, dan alamat. Boleh sebagai tamu.', i: <svg {...ico}><circle cx="32" cy="14" r="8" /><path d="M14 42c0-10 8-16 18-16s18 6 18 16z" /></svg> },
  { t: 'Pembayaran', d: 'Bayar lewat QRIS, transfer bank, atau COD.', i: <svg {...ico}><rect x="6" y="8" width="52" height="32" rx="5" /><path d="M6 18h52M14 31h12" /></svg> },
  { t: 'Pengiriman', d: 'Pantau status pesanan sampai tiba di rumahmu.', i: <svg {...ico}><path d="M4 10h30v26H4zM34 20h12l8 8v8H34" /><circle cx="16" cy="38" r="4" /><circle cx="44" cy="38" r="4" /></svg> },
];
export default async function Home({ searchParams }) {
  const q = searchParams.q || ''; const cat = searchParams.cat || '';
  const [products, promos, cats] = await Promise.all([
    db.product.findMany({ where: { archived: false, name: { contains: q }, ...(cat && { category: cat }) }, orderBy: { name: 'asc' }, include: { reviews: { where: { hidden: false }, select: { rating: true } } } }),
    db.voucher.findMany({ where: { active: true } }),
    db.product.findMany({ where: { archived: false }, distinct: ['category'], select: { category: true } }),
  ]);
  return (<>
    <section className="hero2">
      <div className="hero2-text">
        <h1>Buah Segar Langsung ke Rumahmu</h1>
        <p>Nikmati kesegaran buah-buahan pilihan terbaik, dipanen setiap hari dan diantar langsung ke depan pintu Anda.</p>
        <a className="btn" href="#katalog">Pesan Sekarang</a>
      </div>
      <img className="hero2-img" src="/hero.jpg" alt="Semangkuk buah segar" />
    </section>

    <section id="katalog">
      <div className="sechead">
        <h2>{q ? `Hasil untuk "${q}"` : 'Pilihan Buah Segar'}</h2>
        <form className="searchbar"><input name="q" defaultValue={q} placeholder="Cari apel, jeruk, mangga..." aria-label="Cari buah" />{cat && <input type="hidden" name="cat" value={cat} />}<button>Cari</button></form>
      </div>
      {promos.map((v) => <div className="promo" key={v.id}><Icon name="gift" size={18} className="ico-in" /> {v.title}. Pakai kode <b>{v.code}</b> saat checkout.</div>)}
      <div className="chips"><a href="/" className={!cat ? 'on' : ''}>Semua</a>{cats.map((c) => <a key={c.category} href={`/?cat=${encodeURIComponent(c.category)}`} className={cat === c.category ? 'on' : ''}>{c.category}</a>)}</div>
      <div className="pgrid">{products.map((p) => (<div className="pcard" key={p.id}>
        <a href={`/produk/${p.id}`} className="pimg">{p.image ? <img src={p.image} alt={p.name} /> : <FruitArt name={p.name} size={150} />}</a>
        <a href={`/produk/${p.id}`} className="pname"><h3>{p.name}</h3></a>
        <div className="pprice">{rp(p.price)}</div>
        <div className="pmeta"><span className={p.stock <= 10 ? 'low' : ''}>{p.stock < 1 ? 'Stok habis' : `Stok ${p.stock}`}</span><span>{avg(p.reviews) ? <><Icon name="star" size={14} fill className="ico-in star-on" /> {avg(p.reviews)} ({p.reviews.length})</> : 'Belum ada ulasan'}</span></div>
        <AddToCart p={p} /></div>))}</div>
      {!products.length && <p>Buah tidak ditemukan. Coba kata kunci lain.</p>}
    </section>

    <section>
      <h2>Cara memesan</h2>
      <div className="how">{STEPS.map((s, n) => (<div key={s.t}>
        <div className="how-top"><span className="how-n">{String(n + 1).padStart(2, '0')}</span>{s.i}</div>
        <h3>{s.t}</h3><p>{s.d}</p></div>))}</div>
    </section>
  </>);
}
