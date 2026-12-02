'use client';
export default function AddToCart({ p }) {
  const add = () => {
    const cart = JSON.parse(localStorage.getItem('cart') || '[]');
    const it = cart.find((c) => c.id === p.id);
    let full = false;
    if (it) { if (it.qty >= p.stock) full = true; else it.qty += 1; } else cart.push({ id: p.id, name: p.name, price: p.price, qty: 1 });
    localStorage.setItem('cart', JSON.stringify(cart));
    window.dispatchEvent(new CustomEvent('cart-toast', { detail: { name: p.name, image: p.image || '', full } }));
  };
  return <button onClick={add} disabled={p.stock < 1}>{p.stock < 1 ? 'Stok habis' : 'Tambah ke Keranjang'}</button>;
}
