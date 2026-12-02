'use client';
import { useState } from 'react';
import { Icon } from '@/components/AdminIcons';
export default function AuthForm({ mode }) {
  const [f, setF] = useState({}); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false); const [show, setShow] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const reg = mode === 'register';
  const submit = async (e) => {
    e.preventDefault(); setErr(''); setBusy(true);
    try {
      const r = await fetch('/api/auth', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...f, action: mode }) });
      const d = await r.json().catch(() => ({}));
      if (r.ok) location.href = d.redirect || '/akun'; else { setErr(d.error || 'Gagal, coba lagi'); setBusy(false); }
    } catch { setErr('Tidak dapat terhubung, coba lagi'); setBusy(false); }
  };
  return (<div className="authpage">
    <aside className="auth-art" aria-hidden="true">
      <div><img src="/logo.png" alt="" className="auth-logo2" /><h2>Buah segar, langsung ke rumahmu.</h2><p>Pilih, pesan, dan pantau pesananmu sampai tiba.</p></div>
    </aside>
    <section className="auth-pane">
      <a className="auth-back" href="/"><Icon name="arrowL" size={16} /> Kembali ke toko</a>
      <form className="auth-card" onSubmit={submit}>
        <img src="/logo.png" alt="Lilis Buah" className="auth-logo" />
        <h1>{reg ? 'Daftar Akun' : 'Masuk'}</h1>
        <p className="auth-sub">{reg ? 'Buat akun agar data pengiriman terisi otomatis.' : 'Pembeli maupun admin masuk lewat sini.'}</p>
        {reg && <label>Nama<input placeholder="Nama lengkap" autoComplete="name" onChange={set('name')} required /></label>}
        {reg
          ? <label>Email<input placeholder="nama@email.com" type="email" autoComplete="email" onChange={set('email')} required /></label>
          : <label>Email atau username<input placeholder="Email pembeli / username admin" autoComplete="username" onChange={set('identifier')} required /></label>}
        {reg && <label>No. HP<input placeholder="08xxxxxxxxxx" autoComplete="tel" onChange={set('phone')} /></label>}
        {reg && <label>Alamat pengiriman<textarea placeholder="Alamat lengkap" autoComplete="street-address" onChange={set('address')} /></label>}
        <label>Password
          <span className="pw"><input placeholder={reg ? 'Minimal 8 karakter' : 'Password'} type={show ? 'text' : 'password'} autoComplete={reg ? 'new-password' : 'current-password'} onChange={set('password')} required minLength={reg ? 8 : undefined} />
            <button type="button" className="pw-t" onClick={() => setShow(!show)}>{show ? 'Sembunyi' : 'Lihat'}</button></span></label>
        {err && <p className="auth-err" role="alert">{err}</p>}
        <button className="auth-go" disabled={busy}>{busy ? 'Memproses...' : reg ? 'Daftar' : 'Masuk'}</button>
        <a className="auth-alt" href={reg ? '/masuk' : '/daftar'}>{reg ? 'Sudah punya akun? Masuk' : 'Belum punya akun? Daftar'}</a>
      </form>
    </section>
  </div>);
}
