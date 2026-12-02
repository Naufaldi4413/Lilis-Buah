'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
export default function ReceiptActions({ orderId, admin, issued, canIssue }) {
  const r = useRouter(); const [busy, setBusy] = useState(false);
  const call = async (method) => {
    setBusy(true);
    const res = await fetch(`/api/admin/orders/${orderId}/receipt`, { method });
    const d = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return alert(d.error || 'Gagal');
    if (d.message) alert(d.message);
    r.refresh();
  };
  return (<div className="rc-bar noprint">
    <button onClick={() => window.print()}>Cetak struk</button>
    {admin && canIssue && !issued && <button className="alt" disabled={busy} onClick={() => call('POST')}>Terbitkan ke akun pelanggan</button>}
    {admin && issued && <button className="alt" disabled={busy} onClick={() => confirm('Tarik struk dari akun pelanggan?') && call('DELETE')}>Tarik dari akun pelanggan</button>}
    <a href={admin ? '/admin' : '/akun'}>Kembali</a>
    {admin && issued && <small className="rc-ok">Struk sudah tampil di akun pelanggan.</small>}
    {admin && !canIssue && <small>Pesanan tamu: cetak dan berikan langsung ke pelanggan.</small>}
  </div>);
}
