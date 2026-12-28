'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import ProductCard from '../components/ProductCard';
import { api } from '../lib/api';
import './home-guide.css';

const galleries = [['Kaos','photo-1583743814966-8936f37f39dc'],['Hoodie','photo-1556821840-3a63f95609a7'],['Sweater','photo-1576566588028-4147f3842f27'],['Sepatu','photo-1542291026-7eec264c27ff'],['Kemeja','photo-1596755094514-f87e34085b2c']];

export default function Home() {
  const [products, setProducts] = useState([]);

  useEffect(() => {
    api('/products').then(data => setProducts(data.products.slice(0, 3))).catch(() => {});
  }, []);

  return (
    <main>
      <section className="hero shell">
        <div className="hero-copy" data-aos="fade-up" data-aos-duration="600">
          <p className="eyebrow">Curated in Padang</p>
          <h1>Gaya yang baik punya <em>cerita.</em></h1>
          <p className="hero-lead">Temukan pakaian dan sepatu preloved unik yang telah dipilih, diperiksa, dan siap jadi bagian dari gaya harianmu.</p>
          <div className="hero-actions"><Link href="/katalog" className="button button-dark button-large">Jelajahi koleksi <span>↗</span></Link><Link href="/tentang" className="text-link">Kenali Uwah&Co <span>→</span></Link></div>
          <div className="hero-note"><div className="avatar-stack"><i>U</i><i>W</i><i>&</i></div><span>Kurasi penuh perhatian.<br /><strong>Setiap item 1 of 1.</strong></span></div>
        </div>
        <div className="hero-visual" data-aos="fade-up" data-aos-duration="600" data-aos-delay="100"><img className="hero-photo" data-gsap-parallax src="https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=1200&q=88" alt="Pilihan pakaian thrift Uwah&Co" /><div className="photo-caption"><span className="caption-dot" /> PRELOVED, RELOVED <small>01 — 05</small></div><div className="floating-card"><span className="floating-icon">✳</span><span>Temukan<br /><strong>harta karunmu.</strong></span></div></div>
      </section>
      <section className="trust-strip"><div className="shell trust-items"><span>✳ Dipilih dengan teliti</span><span>◉ Kondisi transparan</span><span>♧ Lebih ramah bumi</span><span>↗ Dikirim ke seluruh Indonesia</span></div></section>
      <section className="section shell">
        <div className="section-heading" data-aos="fade-up" data-aos-duration="600"><div><p className="eyebrow">THE EDIT</p><h2>Kurasi minggu ini</h2></div><Link href="/katalog" className="text-link">Lihat semua produk <span>→</span></Link></div>
        {products.length ? <div className="product-grid" data-aos="fade-up" data-aos-duration="600">{products.map(product => <ProductCard key={product.id} product={product} onOrder={() => window.location.assign('/katalog')} />)}</div> : <div className="empty-note" data-aos="fade-up" data-aos-duration="600">Koleksi terbaru sedang disiapkan. <Link href="/katalog">Jelajahi katalog →</Link></div>}
      </section>
      <section className="home-guide shell" aria-labelledby="home-guide-title">
        <div className="home-guide-heading" data-aos="fade-up" data-aos-duration="600"><p className="eyebrow">PANDUAN BELANJA</p><h2 id="home-guide-title">Cara memesan & QnA</h2><p className="muted">Simak video panduan, lalu temukan jawaban untuk pertanyaan yang sering ditanyakan.</p></div>
        <div className="home-guide-grid">
          <div className="home-guide-video" data-aos="fade-up" data-aos-duration="600"><iframe src="https://www.youtube.com/embed/lxyWpZA-vqw?si=9LwfTzvPJkfHkX_m" title="Video cara memesan dan QnA Uwah&Co" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen loading="lazy" /></div>
          <div className="home-guide-faq" data-aos="fade-up" data-aos-duration="600" data-aos-delay="100">
            <details><summary>Bagaimana cara memesan produk?</summary><p>Pilih produk di katalog, masuk ke akun, lalu tekan <strong>Pesan</strong>. Isi nama penerima, nomor WhatsApp, alamat pengiriman, dan metode pembayaran untuk membuat pesanan.</p></details>
            <details><summary>Apakah semua produk tersedia satu saja?</summary><p>Produk preloved umumnya item unik. Ketersediaan stok ditampilkan pada kartu produk dan dapat berubah setelah pesanan dibuat.</p></details>
            <details><summary>Bagaimana cara melihat status pesanan?</summary><p>Masuk ke akun dan buka halaman <strong>Pesanan Saya</strong> untuk melihat status pesanan.</p></details>
            <details><summary>Apakah pembayaran di website diproses?</summary><p>Metode pembayaran di checkout saat ini bersifat demo; tidak ada uang atau dana yang diproses.</p></details>
          </div>
        </div>
      </section>
      <section className="category-section"><div className="shell"><div className="section-heading" data-aos="fade-up" data-aos-duration="600"><div><p className="eyebrow">TEMUKAN CERITAMU</p><h2>Mulai dari gayamu.</h2></div><p className="muted">Jelajahi pilihan yang terasa seperti kamu.</p></div><div className="gallery-grid">{galleries.map(([name, photo], index) => <Link href={`/katalog?category=${encodeURIComponent(name)}`} className={`gallery-tile tile-${index}`} key={name} data-aos="fade-up" data-aos-duration="600" data-aos-delay={index * 70}><img src={`https://images.unsplash.com/${photo}?auto=format&fit=crop&w=700&q=82`} alt={name} /><span>{name}<b>↗</b></span></Link>)}</div></div></section>
      <section className="cta-section shell"><div data-aos="fade-up" data-aos-duration="600"><p className="eyebrow">YOUR NEXT FAVORITE</p><h2>Barang lama.<br /><em>Cerita baru.</em></h2><Link className="button button-light button-large" href="/katalog">Belanja koleksi <span>↗</span></Link></div><div className="cta-stamp" data-aos="fade-up" data-aos-duration="600" data-aos-delay="100">UW<br /><span>AH & CO</span></div></section>
    </main>
  );
}
