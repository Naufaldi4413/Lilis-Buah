'use client';
import { useRouter } from 'next/navigation';
export default function AdminForm({ url, method = 'POST', title, fields, defaults = {}, redirect }) {
  const r = useRouter();
  const submit = async (e) => {
    e.preventDefault(); const form = e.target;
    const data = {};
    fields.forEach((f) => { const el = form.elements[f.name]; if (el) data[f.name] = el.value; });
    const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }); const d = await res.json();
    if (!res.ok) return alert(d.error);
    if (redirect) r.push(redirect); else { form.reset(); r.refresh(); }
  };
  return (<form className="card" onSubmit={submit}><h3>{title}</h3>
    {fields.map((f) => f.type === 'textarea'
      ? <textarea key={f.name} name={f.name} placeholder={f.label} defaultValue={defaults[f.name]} />
      : <label key={f.name}><input name={f.name} type={f.type === 'url' ? 'url' : f.type || 'text'} placeholder={f.label} defaultValue={defaults[f.name]} required={f.req} /></label>)}
    <button>Simpan</button></form>);
}
