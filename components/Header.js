'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { api } from '../lib/api';

export default function Header() {
  const [user, setUser] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  useEffect(() => { api('/session').then(data => setUser(data.user)).catch(() => {}); }, [pathname]);
  async function logout() {
    try { await api('/auth/logout', { method: 'POST' }); setUser(null); router.push('/'); router.refresh(); }
    catch (error) { window.alert(error.message); }
  }
  const closeMenu = () => setMenuOpen(false);
  const initials = user?.name?.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase() || 'A';
  return <header className="site-header"><nav className="nav shell">
    <Link href="/" className="brand" onClick={closeMenu}><span className="brand-mark">U</span><span>Uwah<span className="brand-amp">&</span>Co</span></Link>
    <button className="menu-toggle" aria-label="Buka menu" onClick={() => setMenuOpen(!menuOpen)}>☰</button>
    <div className={`nav-links ${menuOpen ? 'nav-open' : ''}`}>
      <Link href="/" onClick={closeMenu}>Beranda</Link><Link href="/katalog" onClick={closeMenu}>Katalog</Link><Link href="/tentang" onClick={closeMenu}>Tentang</Link>
      {user ? <>{user.role === 'admin' ? <Link className="member-avatar-link" href="/admin" onClick={closeMenu} aria-label={`Buka dashboard admin ${user.name}`} title={`Admin · ${user.name}`}><span className="member-avatar">{initials}</span><span className="member-avatar-label">Admin</span></Link> : <><Link href="/pesanan" onClick={closeMenu}>Pesanan Saya</Link><Link className="member-avatar-link" href="/anggota" onClick={closeMenu} aria-label={`Buka akun ${user.name}`} title={user.name}><span className="member-avatar">{initials}</span><span className="member-avatar-label">Akun</span></Link></>}<button className="link-button" onClick={logout}>Keluar</button></> : <><Link href="/masuk" onClick={closeMenu}>Masuk</Link><Link className="button button-dark nav-cta" href="/daftar" onClick={closeMenu}>Daftar Anggota</Link></>}
    </div>
  </nav></header>;
}
