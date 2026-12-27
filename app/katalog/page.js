'use client';
import { Suspense, useCallback, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import ProductCard from '../../components/ProductCard';
import { api } from '../../lib/api';
import { money } from '../../components/ProductCard';

const categories = ['Semua','Jaket','Kemeja','Sweater','Sepatu','Celana','Hoodie','Kaos'];
function Catalog() {
  const params = useSearchParams(); const router = useRouter();
  const [products, setProducts] = useState([]); const [category, setCategory] = useState(params.get('category') || 'Semua'); const [search, setSearch] = useState(params.get('search') || '');
  const [user, setUser] = useState(null); const [selected, setSelected] = useState(null); const [busy, setBusy] = useState(false); const [message, setMessage] = useState('');
  const load = useCallback(() => api(`/products?category=${encodeURIComponent(category)}&search=${encodeURIComponent(search)}`).then(data => setProducts(data.products)).catch(error => setMessage(error.message)), [category, search]);
  useEffect(() => { load(); api('/session').then(data => setUser(data.user)).catch(() => {}); }, [load]);
  async function checkout(event) {
    event.preventDefault(); setBusy(true); setMessage('');
    const form = new FormData(event.currentTarget); const body = Object.fromEntries(form.entries());
    try { const result = await api('/orders', { method:'POST', body }); setSelected(null); router.push(`/pesanan?success=${encodeURIComponent(result.orderCode)}`); }
    catch (error) { setMessage(error.message); }
    finally { setBusy(false); }
  }
  function order(product) { if (!user) { router.push('/masuk'); return; } setSelected(product); setMessage(''); }
  return <main className="shell page-section"><div className="catalog-top"><div><p className="eyebrow">READY STOCK · HANDPICKED</p><h1>Katalog Produk</h1><p className="muted">Temukan item unik yang terasa seperti milikmu.</p></div><form className="search-box" onSubmit={e => e.preventDefault()}><span>⌕</span><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Cari item favorit..." aria-label="Cari produk"/><button aria-label="Cari">↗</button></form></div><div className="category-pills">{categories.map(cat => <button className={category===cat?'pill active':'pill'} key={cat} onClick={() => setCategory(cat)}>{cat}</button>)}</div>{message && !selected && <p className="notice error-notice">{message}</p>}{products.length ? <><p className="results-label">MENAMPILKAN {products.length} ITEM</p><div className="product-grid">{products.map(p => <ProductCard key={p.id} product={p} onOrder={order}/>)}</div></> : <div className="empty-state"><span>✳</span><h2>Belum ada produk</h2><p>Coba kategori atau kata pencarian lain.</p></div>}
    {selected && <div className="modal-backdrop" onMouseDown={e => e.target === e.currentTarget && setSelected(null)}><section className="checkout-modal"><button className="modal-close" onClick={() => setSelected(null)} aria-label="Tutup">×</button><p className="eyebrow">CHECKOUT WEBSITE</p><h2>Lengkapi pemesanan</h2><div className="checkout-product"><span>{selected.name}<small>{selected.category} · {selected.size || 'One size'} · item 1 of 1</small></span><strong>{money(selected.price)}</strong></div>{message && <p className="notice error-notice">{message}</p>}<form className="form-stack" onSubmit={checkout}><input type="hidden" name="product_id" value={selected.id}/><label>Nama penerima<input name="customer_name" defaultValue={user?.name || ''} required maxLength="100"/></label><label>Nomor WhatsApp<input name="phone" required placeholder="08xxxxxxxxxx" maxLength="30"/></label><label>Alamat pengiriman<textarea name="address" required rows="3"/></label><label>Catatan <span className="muted">(opsional)</span><input name="note"/></label><fieldset className="payment-options"><legend>Metode pembayaran <span className="muted">(demo)</span></legend>{['COD','M-BANKING','QRIS'].map((method,i)=><label key={method}><input type="radio" name="payment_method" value={method} defaultChecked={!i}/><span>{method}</span></label>)}</fieldset><p className="demo-note">Pembayaran demo: tidak ada uang atau dana yang diproses.</p><button className="button button-dark full-width" disabled={busy}>{busy?'Memproses...':'Buat Pesanan →'}</button></form></section></div>}
  </main>;
}
export default function CatalogPage() { return <Suspense fallback={<main className="shell page-section">Memuat katalog...</main>}><Catalog/></Suspense>; }
