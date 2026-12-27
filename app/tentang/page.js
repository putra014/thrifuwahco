import Link from 'next/link';

export default function AboutPage() {
  return (
    <main>
      <section className="about-hero shell">
        <div>
          <p className="eyebrow">TENTANG UWAH&CO</p>
          <h1>Pakaian preloved dengan cerita baru.</h1>
          <p>Uwah&Co adalah marketplace thrift yang merawat gaya dan keberlanjutan melalui koleksi pakaian, sepatu, dan aksesoris pilihan. Setiap barang diperiksa secara teliti, didokumentasikan dengan jujur, dan ditawarkan sebagai item 1 of 1.</p>
          <Link className="button button-dark" href="/katalog">Jelajahi koleksi ↗</Link>
        </div>
        <img src="https://images.unsplash.com/photo-1445205170230-053b83016050?auto=format&fit=crop&w=1200&q=85" alt="Koleksi fashion pilihan Uwah&Co" />
      </section>
      <section className="feature-band">
        <div className="shell feature-grid">
          <article className="feature-card"><span>✳</span><h2>Kurasi Berkualitas</h2><p>Kondisi, ukuran, bahan, dan detail fisik diperiksa sebelum dipublikasikan.</p></article>
          <article className="feature-card"><span>◉</span><h2>Transparan & Jujur</h2><p>Foto, ukuran, dan catatan kondisi disampaikan jelas agar pelanggan memilih dengan percaya diri.</p></article>
          <article className="feature-card"><span>♧</span><h2>Gaya Berkelanjutan</h2><p>Memperpanjang usia pakaian dan membantu gaya personal menjadi lebih unik serta ramah lingkungan.</p></article>
        </div>
      </section>
      <section className="shell section">
        <div className="section-heading"><div><p className="eyebrow">KAMI PERCAYA</p><h2>Belanja dengan cerita.</h2></div></div>
        <p className="muted" style={{ maxWidth: 650 }}>Memilih preloved adalah cara menemukan gaya yang lebih personal sekaligus memberi pakaian kesempatan kedua. Dari Padang, Uwah&Co mengkurasi item terpilih untuk menemani cerita berikutnya.</p>
        <div className="feature-grid" style={{ marginTop: 30 }}>
          <article className="feature-card"><p className="eyebrow">JADWAL BUKA</p><h2>Datang & temukan favoritmu.</h2><p>Senin–Jumat · 09.00–17.00 WIB<br />Sabtu · 09.00–15.00 WIB<br />Minggu · Tutup</p></article>
          <article className="feature-card"><p className="eyebrow">LOKASI</p><h2>BLACKBOX THRIFT</h2><p>Padang, Sumatera Barat.</p><iframe title="Lokasi BLACKBOX THRIFT di Google Maps" src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3153.028796661163!2d100.34997947372511!3d-0.8921801353197788!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x2fd4b928fca164fd%3A0x20c7f78ef0e57ab5!2sBLACKBOX%20THRIFT!5e1!3m2!1sid!2sid!4v1798390974261!5m2!1sid!2sid" width="600" height="360" style={{ border: 0, width: '100%', maxWidth: '100%', borderRadius: 4 }} allowFullScreen loading="lazy" referrerPolicy="strict-origin-when-cross-origin" /></article>
          <article className="feature-card"><p className="eyebrow">FOUNDER & CURATOR</p><h2>Uwah</h2><p>“Barang bekas berkualitas bukan sekadar pilihan hemat, tetapi cara menemukan gaya yang lebih personal sekaligus menjaga bumi.”</p></article>
        </div>
      </section>
    </main>
  );
}
