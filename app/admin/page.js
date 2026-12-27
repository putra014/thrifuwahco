'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '../../lib/api';
import { money } from '../../components/ProductCard';
import AdminPreview from './AdminPreview';

const statuses = { pending: 'Menunggu', confirmed: 'Diterima', completed: 'Selesai', cancelled: 'Dibatalkan' };
const categories = ['Jaket', 'Kemeja', 'Sweater', 'Sepatu', 'Celana', 'Hoodie', 'Kaos'];

export default function AdminPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [editingMember, setEditingMember] = useState(null);
  const router = useRouter();

  const load = useCallback(async () => {
    try {
      const result = await api('/admin');
      setData(result);
      setError('');
    } catch (e) {
      setError(e.message);
      if (e.message.includes('Akses')) router.replace('/katalog');
      else if (e.message.includes('masuk')) router.replace('/masuk');
    }
  }, [router]);

  useEffect(() => {
    const isLocalPreview = new URLSearchParams(window.location.search).get('preview') === '1';
    if (isLocalPreview && process.env.NODE_ENV !== 'production') {
      setPreviewMode(true);
      return;
    }
    load();
  }, [load]);

  async function saveProduct(event) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    setError('');
    try {
      const isEditing = Boolean(editingProduct);
      const path = isEditing ? `/admin/products/${editingProduct.id}` : '/admin/products';
      await api(path, { method: isEditing ? 'PATCH' : 'POST', body: new FormData(form) });
      form.reset();
      setEditingProduct(null);
      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function removeProduct(id) {
    if (!window.confirm('Hapus produk ini? Produk dengan riwayat pesanan tidak dapat dihapus.')) return;
    try {
      await api(`/admin/products/${id}`, { method: 'DELETE' });
      await load();
    } catch (e) {
      setError(e.message);
    }
  }

  async function saveMember(event, id) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form));
    setBusy(true);
    setError('');
    try {
      await api(`/admin/members/${id}`, { method: 'PATCH', body: values });
      setEditingMember(null);
      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function removeMember(member) {
    if (!window.confirm(`Hapus akun anggota ${member.name} (${member.email})? Tindakan ini tidak dapat dibatalkan.`)) return;
    setError('');
    try {
      await api(`/admin/members/${member.id}`, { method: 'DELETE' });
      await load();
    } catch (e) {
      setError(e.message);
    }
  }

  async function updateStatus(id, status) {
    if (!window.confirm(`Ubah status pesanan menjadi “${statuses[status]}”?`)) return;
    try {
      await api(`/admin/orders/${id}/status`, { method: 'PATCH', body: { status } });
      await load();
    } catch (e) {
      setError(e.message);
    }
  }

  if (previewMode) return <AdminPreview />;
  if (!data) return <main className="shell page-section"><p>{error || 'Memuat dashboard...'}</p></main>;

  const { products, members, orders } = data;
  return (
    <main className="shell page-section">
      <div className="section-heading">
        <div><p className="eyebrow">ADMIN PANEL</p><h1 className="page-title">Dashboard</h1></div>
        <Link className="text-link" href="/katalog">Lihat toko ↗</Link>
      </div>
      {error && <p className="notice error-notice">{error}</p>}
      <div className="admin-stats">
        <div className="stat-card"><span>Total produk</span><strong>{products.length}</strong></div>
        <div className="stat-card"><span>Anggota</span><strong>{members.length}</strong></div>
        <div className="stat-card"><span>Pesanan</span><strong>{orders.length}</strong></div>
        <div className="stat-card"><span>Menunggu</span><strong>{orders.filter(order => order.status === 'pending').length}</strong></div>
      </div>
      <div className="admin-layout">
        <form key={editingProduct?.id || 'new-product'} className="admin-panel admin-form" onSubmit={saveProduct}>
          <h2>{editingProduct ? 'Edit produk' : 'Tambah produk'}</h2>
          <input name="name" required maxLength="150" placeholder="Nama produk" defaultValue={editingProduct?.name || ''} />
          <select name="category" defaultValue={editingProduct?.category || 'Jaket'}>
            {editingProduct && !categories.includes(editingProduct.category) && <option>{editingProduct.category}</option>}
            {categories.map(category => <option key={category}>{category}</option>)}
          </select>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <input name="price" type="number" min="0" step="0.01" required placeholder="Harga (Rp)" defaultValue={editingProduct?.price ?? ''} />
            <input name="size" maxLength="50" placeholder="Ukuran" defaultValue={editingProduct?.size || ''} />
          </div>
          <input name="condition_text" maxLength="100" placeholder="Kondisi, contoh: Like 90%" defaultValue={editingProduct?.condition_text || ''} />
          <input name="stock" type="number" min="0" step="1" defaultValue={editingProduct?.stock ?? 1} />
          <textarea name="description" rows="3" placeholder="Deskripsi produk" defaultValue={editingProduct?.description || ''} />
          <input name="image" type="file" accept="image/jpeg,image/png,image/webp" />
          {editingProduct && <small className="muted">Gambar lama tetap digunakan jika gambar baru tidak dipilih.</small>}
          <button className="button button-dark full-width" disabled={busy}>{busy ? 'Menyimpan...' : editingProduct ? 'Simpan perubahan →' : 'Simpan produk →'}</button>
          {editingProduct && <button className="button full-width" type="button" onClick={() => setEditingProduct(null)}>Batal edit</button>}
          <small className="muted">JPG, PNG, WebP · maksimal 5 MB</small>
        </form>
        <div className="admin-content">
          <section className="admin-panel">
            <h2>Produk</h2>
            <div className="table-wrap"><table className="data-table">
              <thead><tr><th>PRODUK</th><th>KATEGORI</th><th>HARGA</th><th>STOK</th><th>AKSI</th></tr></thead>
              <tbody>{products.map(product => <tr key={product.id}>
                <td>{product.name}</td><td>{product.category}</td><td>{money(product.price)}</td><td>{product.stock}</td>
                <td><button className="table-action" onClick={() => setEditingProduct(product)}>Edit</button><button className="table-action danger" onClick={() => removeProduct(product.id)}>Hapus</button></td>
              </tr>)}</tbody>
            </table></div>
          </section>
          <section className="admin-panel">
            <h2>Anggota</h2>
            <div className="table-wrap"><table className="data-table">
              <thead><tr><th>NAMA</th><th>EMAIL</th><th>PERAN</th><th>AKSI</th></tr></thead>
              <tbody>{members.map(member => editingMember?.id === member.id ? (
                <tr key={member.id}><td colSpan="4"><form className="member-edit-form" style={{ display: 'grid', gridTemplateColumns: 'minmax(120px, 1fr) minmax(180px, 1fr) auto auto', gap: 8, alignItems: 'center' }} onSubmit={event => saveMember(event, member.id)}>
                  <input name="name" required maxLength="100" defaultValue={member.name} aria-label="Nama anggota" style={{ width: '100%', minWidth: 0, padding: '9px 10px', border: '1px solid #dedbd3' }} />
                  <input name="email" type="email" required maxLength="254" defaultValue={member.email} aria-label="Email anggota" style={{ width: '100%', minWidth: 0, padding: '9px 10px', border: '1px solid #dedbd3' }} />
                  <button className="table-action" type="submit" disabled={busy}>Simpan</button>
                  <button className="table-action" type="button" onClick={() => setEditingMember(null)}>Batal</button>
                </form></td></tr>
              ) : <tr key={member.id}>
                <td>{member.name}</td><td>{member.email}</td><td>{member.role}</td>
                <td>{member.role !== 'admin' && <><button className="table-action" onClick={() => setEditingMember(member)}>Edit</button><button className="table-action danger" onClick={() => removeMember(member)}>Hapus</button></>}</td>
              </tr>)}</tbody>
            </table></div>
          </section>
        </div>
      </div>
      <section className="admin-panel" style={{ marginTop: 18 }}>
        <h2>Pesanan & transaksi</h2>
        <div className="table-wrap"><table className="data-table">
          <thead><tr><th>KODE</th><th>PRODUK</th><th>PELANGGAN</th><th>TOTAL</th><th>METODE</th><th>STATUS / AKSI</th></tr></thead>
          <tbody>{orders.map(order => <tr key={order.id}>
            <td>{order.order_code}</td><td>{order.product_name}</td>
            <td>{order.customer_name || order.member_name}<br /><small>{order.phone || order.member_email}</small></td>
            <td>{money(order.total)}</td><td>{order.payment_method}</td>
            <td><span className={`status-tag ${order.status}`}>{statuses[order.status]}</span><br />
              {order.status === 'pending' && <><button className="table-action" onClick={() => updateStatus(order.id, 'confirmed')}>Terima</button><button className="table-action danger" onClick={() => updateStatus(order.id, 'cancelled')}>Batalkan</button></>}
              {order.status === 'confirmed' && <><button className="table-action" onClick={() => updateStatus(order.id, 'completed')}>Selesaikan</button><button className="table-action danger" onClick={() => updateStatus(order.id, 'cancelled')}>Batalkan</button></>}
            </td>
          </tr>)}</tbody>
        </table></div>
      </section>
    </main>
  );
}
