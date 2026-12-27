'use client';

import Link from 'next/link';
import { money } from '../../components/ProductCard';

const products = [
  { id: 'preview-1', name: 'Jaket Denim Vintage', category: 'Jaket', price: 185000, stock: 2 },
  { id: 'preview-2', name: 'Kemeja Flanel Earth Tone', category: 'Kemeja', price: 95000, stock: 1 },
  { id: 'preview-3', name: 'Sweater Rajut Cream', category: 'Sweater', price: 125000, stock: 0 },
];

const members = [
  { id: 'preview-member-1', name: 'Alya Putri', email: 'alya@example.com', role: 'member' },
  { id: 'preview-member-2', name: 'Raka Pratama', email: 'raka@example.com', role: 'member' },
];

const orders = [
  { id: 'preview-order-1', order_code: 'UW-2026-001', product_name: 'Jaket Denim Vintage', customer_name: 'Alya Putri', phone: '0812 0000 0001', total: 185000, payment_method: 'Transfer', status: 'pending' },
  { id: 'preview-order-2', order_code: 'UW-2026-002', product_name: 'Kemeja Flanel Earth Tone', customer_name: 'Raka Pratama', phone: '0812 0000 0002', total: 95000, payment_method: 'QRIS', status: 'confirmed' },
];

const statuses = { pending: 'Menunggu', confirmed: 'Diterima' };

export default function AdminPreview() {
  return (
    <main className="shell page-section">
      <div className="notice" role="status">
        Preview lokal — data contoh saja. Aksi admin dinonaktifkan; backend tetap memerlukan autentikasi.
      </div>
      <div className="section-heading">
        <div>
          <p className="eyebrow">ADMIN PANEL · PREVIEW</p>
          <h1 className="page-title">Dashboard</h1>
        </div>
        <Link className="text-link" href="/katalog">Lihat toko ↗</Link>
      </div>

      <div className="admin-stats">
        <div className="stat-card"><span>Total produk</span><strong>{products.length}</strong></div>
        <div className="stat-card"><span>Anggota</span><strong>{members.length}</strong></div>
        <div className="stat-card"><span>Pesanan</span><strong>{orders.length}</strong></div>
        <div className="stat-card"><span>Menunggu</span><strong>{orders.filter((order) => order.status === 'pending').length}</strong></div>
      </div>

      <div className="admin-layout">
        <form className="admin-panel admin-form" onSubmit={(event) => event.preventDefault()}>
          <h2>Tambah produk</h2>
          <input disabled placeholder="Nama produk" />
          <select disabled defaultValue="Jaket"><option>Jaket</option></select>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <input disabled placeholder="Harga (Rp)" />
            <input disabled placeholder="Ukuran" />
          </div>
          <input disabled placeholder="Kondisi, contoh: Like 90%" />
          <input disabled type="number" defaultValue="1" />
          <textarea disabled rows="3" placeholder="Deskripsi produk" />
          <input disabled type="file" />
          <button className="button button-dark full-width" disabled>Simpan produk →</button>
          <small className="muted">Form dinonaktifkan dalam mode preview.</small>
        </form>

        <div className="admin-content">
          <section className="admin-panel">
            <h2>Produk</h2>
            <div className="table-wrap"><table className="data-table">
              <thead><tr><th>PRODUK</th><th>KATEGORI</th><th>HARGA</th><th>STOK</th><th></th></tr></thead>
              <tbody>{products.map((product) => <tr key={product.id}><td>{product.name}</td><td>{product.category}</td><td>{money(product.price)}</td><td>{product.stock}</td><td><button className="table-action danger" disabled>Hapus</button></td></tr>)}</tbody>
            </table></div>
          </section>
          <section className="admin-panel">
            <h2>Anggota</h2>
            <div className="table-wrap"><table className="data-table">
              <thead><tr><th>NAMA</th><th>EMAIL</th><th>PERAN</th></tr></thead>
              <tbody>{members.map((member) => <tr key={member.id}><td>{member.name}</td><td>{member.email}</td><td>{member.role}</td></tr>)}</tbody>
            </table></div>
          </section>
        </div>
      </div>

      <section className="admin-panel" style={{ marginTop: 18 }}>
        <h2>Pesanan & transaksi</h2>
        <div className="table-wrap"><table className="data-table">
          <thead><tr><th>KODE</th><th>PRODUK</th><th>PELANGGAN</th><th>TOTAL</th><th>METODE</th><th>STATUS / AKSI</th></tr></thead>
          <tbody>{orders.map((order) => <tr key={order.id}>
            <td>{order.order_code}</td><td>{order.product_name}</td>
            <td>{order.customer_name}<br /><small>{order.phone}</small></td>
            <td>{money(order.total)}</td><td>{order.payment_method}</td>
            <td><span className={`status-tag ${order.status}`}>{statuses[order.status]}</span><br /><button className="table-action" disabled>{order.status === 'pending' ? 'Terima' : 'Selesaikan'}</button><button className="table-action danger" disabled>Batalkan</button></td>
          </tr>)}</tbody>
        </table></div>
      </section>
    </main>
  );
}
