'use client';
import { useRouter } from 'next/navigation';
const S = ['MENUNGGU_PEMBAYARAN', 'DIPROSES', 'DIKIRIM', 'SELESAI', 'DIBATALKAN'];
export default function StatusSelect({ id, status }) {
  const r = useRouter();
  const change = async (e) => {
    const res = await fetch(`/api/admin/orders/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: e.target.value }) });
    if (!res.ok) alert((await res.json().catch(() => ({}))).error || 'Gagal mengubah status');
    r.refresh();
  };
  return <select value={status} onChange={change} style={{ margin: 0 }}>{S.map((s) => <option key={s}>{s}</option>)}</select>;
}
