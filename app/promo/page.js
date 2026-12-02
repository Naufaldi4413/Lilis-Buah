import { db } from '@/lib/db';
export const dynamic = 'force-dynamic';
export default async function Promo() {
  const vs = await db.voucher.findMany({ where: { active: true } });
  return (<div className="nofoot"><h1>Promo Aktif</h1>{vs.map((v) => <div className="card promo" key={v.id}><h3>{v.title}</h3><p>Diskon {v.percent}% — kode: <b>{v.code}</b></p></div>)}
    {!vs.length && <p>Belum ada promo.</p>}</div>);
}
