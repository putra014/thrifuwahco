'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '../lib/api';
import { createClient } from '../utils/supabase/client';

export default function AuthPage({ mode }) {
	const register = mode === 'register';
	const demoMode = process.env.NEXT_PUBLIC_DEMO_MODE === 'true';
	const [error, setError] = useState('');
	const [busy, setBusy] = useState(false);
	const [registered, setRegistered] = useState(false);
	const [oauthFailed, setOauthFailed] = useState(false);
	const [showPassword, setShowPassword] = useState(false);
	const router = useRouter();

	useEffect(() => {
		const params = new URLSearchParams(window.location.search);
		setRegistered(params.get('registered') === '1');
		setOauthFailed(params.get('error') === 'oauth');
	}, []);

	async function submit(event) {
		event.preventDefault();
		setBusy(true);
		setError('');
		const values = Object.fromEntries(new FormData(event.currentTarget).entries());
		try {
			if (register) {
				await api('/auth/register', { method: 'POST', body: values });
				router.push('/masuk?registered=1');
			} else {
				const data = await api('/auth/login', { method: 'POST', body: values });
				router.push(data.user.role === 'admin' ? '/admin' : '/katalog');
				router.refresh();
			}
		} catch (requestError) {
			setError(requestError.message);
		} finally {
			setBusy(false);
		}
	}

	async function signInWithGoogle() {
		setBusy(true);
		setError('');
		try {
			const supabase = createClient();
			const { error: oauthError } = await supabase.auth.signInWithOAuth({
				provider: 'google',
				options: { redirectTo: `${window.location.origin}/auth/callback?next=/katalog` },
			});
			if (oauthError) throw oauthError;
		} catch (oauthError) {
			setError(oauthError.message);
			setBusy(false);
		}
	}

	return <main className="shell auth-wrap"><section className="auth-card">
		<img className="auth-photo" src="https://images.unsplash.com/photo-1558769132-cb1aea458c5e?auto=format&fit=crop&w=900&q=85" alt="Koleksi fashion preloved" />
		<div className="auth-content">
			<p className="eyebrow">UWAH&CO MEMBERSHIP</p>
			<h1>{register ? 'Gabung sebagai anggota' : 'Selamat datang kembali'}</h1>
			<p>{register ? 'Daftar dengan email untuk mulai menemukan item pilihan.' : 'Masuk menggunakan email untuk melanjutkan.'}</p>
			{demoMode && !register && <aside className="demo-credentials"><strong>Akun demo siap dicoba</strong><span>Anggota: member@uwahco.demo · DemoMember2026!</span><span>Admin: admin@uwahco.demo · DemoAdmin2026!</span></aside>}
			{registered && <p className="notice" style={{ background: '#e9f4e9', color: '#326e42' }}>Pendaftaran berhasil. Silakan masuk.</p>}
			{oauthFailed && <p className="notice error-notice">Login Google gagal. Silakan coba lagi.</p>}
			{error && <p className="notice error-notice">{error}</p>}
			<form className="auth-form" onSubmit={submit}>
				{register && <label>Nama lengkap<input name="name" required autoComplete="name" maxLength="100" /></label>}
				<label>Email<input name="email" type="email" required autoComplete="email" placeholder="nama@email.com" /></label>
				<label htmlFor="auth-password">Password</label>
				<div className="password-field"><input id="auth-password" name="password" type={showPassword ? 'text' : 'password'} required minLength={register ? 6 : 1} autoComplete={register ? 'new-password' : 'current-password'} /><button className="password-toggle" type="button" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'} aria-pressed={showPassword}>{showPassword ? 'Sembunyikan' : 'Tampilkan'}</button></div>
				<button className="button button-dark full-width" disabled={busy}>{busy ? 'Memproses...' : register ? 'Buat akun →' : 'Masuk →'}</button>
			</form>
			<button className="button full-width" type="button" onClick={signInWithGoogle} disabled={busy} style={{ marginTop: 12 }}>Lanjutkan dengan Google</button>
			<p className="auth-switch">{register ? 'Sudah punya akun? ' : 'Belum punya akun? '}<Link href={register ? '/masuk' : '/daftar'}>{register ? 'Masuk' : 'Daftar sekarang'}</Link></p>
		</div>
	</section></main>;
}
