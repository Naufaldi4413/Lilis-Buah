'use client';
import { useRouter } from 'next/navigation';
export default function Act({ url, method = 'PATCH', body = {}, label, ask, askQty, go }) {
  const r = useRouter();
  const run = async () => {
    if (ask && !confirm(ask)) return;
    let b = body;
    if (askQty) { const n = parseInt(prompt(askQty, '10')); if (!(n > 0)) return; b = { ...body, qty: n }; }
    const res = await fetch(url, { method, body: JSON.stringify(b) });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) return alert(d.error || 'Gagal');
    if (d.message) alert(d.message);
    go ? (location.href = go) : r.refresh();
  };
  return <button onClick={run} className={method === 'DELETE' ? 'danger' : ''}>{label}</button>;
}
