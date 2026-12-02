'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
export default function PaymentForm({ m }) {
  const r = useRouter(); const qr = m.key === 'QRIS'; const tf = m.key === 'TRANSFER';
  const submit = async (e) => {
    e.preventDefault(); const form = e.target;
    const data = { label: form.label.value, note: form.note.value, enabled: form.enabled.checked };
    if (tf) Object.assign(data, { bank: form.bank.value, accountNo: form.accountNo.value, accountName: form.accountName.value });
    if (qr) Object.assign(data, { bank: form.bank.value, accountNo: form.accountNo.value, accountName: form.accountName.value });
    if (qr && form.imageUrl.value.trim()) data.image = form.imageUrl.value.trim();
    const res = await fetch(`/api/admin/payments/${m.key}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }); const d = await res.json();
    if (!res.ok) return alert(d.error);
    r.refresh();
  };
  const remove = async () => {
    if (!confirm('Hapus gambar barcode QRIS ini?')) return;
    const res = await fetch(`/api/admin/payments/${m.key}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ removeImage: true }) });
    if (!res.ok) return alert((await res.json()).error || 'Gagal');
    r.refresh();
  };
  return (<form className="card" onSubmit={submit}>
    <h3>{m.label}</h3>
    <label>Nama metode<input name="label" defaultValue={m.label} required /></label>
    {tf && (<><label>Nama bank<input name="bank" defaultValue={m.bank} placeholder="Contoh: BCA" required /></label>
      <label>Nomor rekening<input name="accountNo" defaultValue={m.accountNo} placeholder="Contoh: 1234567890" required /></label>
      <label>Atas nama<input name="accountName" defaultValue={m.accountName} placeholder="Nama pemilik rekening" required /></label>
      {!m.accountNo && <p className="warn">Isi no. rekening dulu supaya Transfer Bank tampil di checkout.</p>}</>)}
    <label>{m.key === 'COD' ? 'Catatan untuk pembeli' : 'Catatan tambahan (opsional)'}
      <textarea name="note" defaultValue={m.note} /></label>
    {qr && (<>
      <label>Nama e-wallet (opsional)<input name="bank" defaultValue={m.bank} placeholder="Contoh: DANA, OVO, GoPay, ShopeePay" /></label>
      <label>Nomor telepon e-wallet<input name="accountNo" type="tel" inputMode="tel" defaultValue={m.accountNo} placeholder="Contoh: 081234567890" required /></label>
      <label>Atas nama (opsional)<input name="accountName" defaultValue={m.accountName} placeholder="Nama pemilik e-wallet" /></label></>)}
    {qr && (<div>
      <label>URL gambar barcode QRIS (opsional)
        <input type="url" name="imageUrl" placeholder="https://contoh.com/qris.png" defaultValue="" /></label>
      {m.image ? <img src={m.image} alt="Barcode QRIS" className="qrimg" /> : <p className="hint">Belum ada gambar barcode. Tidak apa-apa, pembeli akan membayar lewat nomor e-wallet di atas.</p>}
    </div>)}
    <label className="row" style={{ margin: '8px 0' }}><input type="checkbox" name="enabled" defaultChecked={m.enabled} style={{ width: 'auto', margin: 0 }} /> Aktifkan metode ini di checkout</label>
    <div className="row"><button>Simpan</button>{qr && m.image && <button type="button" onClick={remove}>Hapus gambar</button>}</div>
  </form>);
}
