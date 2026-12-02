'use client';
import { useRouter } from 'next/navigation';
export default function BlockForm() {
  const r = useRouter();
  const submit = async (e) => {
    e.preventDefault(); const f = e.target;
    const res = await fetch('/api/admin/blocklist', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type: f.type.value, value: f.value.value, reason: f.reason.value }) });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) return alert(d.error || 'Gagal');
    f.reset(); r.refresh();
  };
  return (<form className="card" onSubmit={submit}><h3>Blokir nomor HP / IP</h3>
    <select name="type" defaultValue="PHONE"><option value="PHONE">Nomor HP</option><option value="IP">Alamat IP</option></select>
    <input name="value" placeholder="Nomor HP (08xx...) atau alamat IP" required />
    <input name="reason" placeholder="Alasan (opsional)" maxLength={200} />
    <button>Blokir</button></form>);
}
