'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '../../lib/api';

const statusLabels = {
	pending: 'Menunggu konfirmasi',
	confirmed: 'Pesanan diterima',
	completed: 'Selesai',
	cancelled: 'Dibatalkan',
};

export default function MemberPage() {
	const [user, setUser] = useState(null);
	const [orders, setOrders] = useState([]);
	const [error, setError] = useState('');
	const router = useRouter();

	useEffect(() => {
		let active = true;
		api('/session').then(async ({ user: currentUser }) => {
			if (!active) return;
			if (!currentUser) {
				router.replace('/masuk');
				return;
			}
			if (currentUser.role === 'admin') {
				router.replace('/admin');
				return;
			}
			setUser(currentUser);
			try {
				const data = await api('/orders');
				if (active) setOrders(data.orders);
			} catch (requestError) {
				if (active) setError(requestError.message);
			}
		}).catch(requestError => {
			if (active) setError(requestError.message);
		});
		return () => { active = false; };
	}, [router]);

	if (!user) return <main className="shell page-section"><p>{error || 'Memuat halaman anggota...'}</p></main>;

	const initials = user.name?.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase() || 'A';
	const pendingOrders = orders.filter(order => order.status === 'pending').length;
	const dateJoined = user.created_at ? new Intl.DateTimeFormat('id-ID', { dateStyle: 'long' }).format(new Date(user.created_at)) : 'Anggota Uwah&Co';

	return <main className="shell page-section member-page">
		<p className="eyebrow">UWAH&CO MEMBERSHIP</p>
		<h1 className="page-title">Halaman Anggota</h1>
		{error && <p className="notice error-notice">{error}</p>}
		<section className="member-profile-card">
			<div className="member-profile-avatar" aria-hidden="true">{initials}</div>
			<div className="member-profile-info"><p className="eyebrow">SELAMAT DATANG</p><h2>{user.name}</h2><p>{user.email}</p><small>Bergabung sejak {dateJoined}</small></div>
			<Link className="button button-dark" href="/katalog">Jelajahi katalog →</Link>
		</section>
		<section className="member-stats" aria-label="Ringkasan akun">
			<article><span>Total pesanan</span><strong>{orders.length}</strong></article>
			<article><span>Menunggu konfirmasi</span><strong>{pendingOrders}</strong></article>
			<Link className="member-orders-link" href="/pesanan"><span>Lihat semua pesanan</span><strong>→</strong></Link>
		</section>
		<section className="member-recent">
			<div className="section-heading"><div><p className="eyebrow">AKTIVITAS TERBARU</p><h2>Pesanan terakhir</h2></div><Link className="text-link" href="/pesanan">Riwayat pesanan ↗</Link></div>
			{orders.length ? <div className="member-recent-list">{orders.slice(0, 3).map(order => <article className="member-order-row" key={order.id}><div><strong>{order.product_name}</strong><span>{order.order_code}</span></div><span className={`status-tag ${order.status}`}>{statusLabels[order.status] || order.status}</span></article>)}</div> : <div className="member-empty"><span>✳</span><h3>Belum ada pesanan</h3><p>Temukan item preloved pilihanmu di katalog.</p><Link className="button button-dark" href="/katalog">Mulai belanja →</Link></div>}
		</section>
	</main>;
}