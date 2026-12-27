# Uwah&Co — Curated Thrift & Preloved

Uwah&Co adalah aplikasi marketplace thrift/preloved berbasis web untuk menampilkan katalog pakaian bekas berkualitas, menerima pendaftaran anggota, membuat pesanan, serta mengelola produk dan pesanan melalui dashboard admin.

Aplikasi dibangun dengan Node.js, Express, EJS, MySQL, dan Tailwind CSS (melalui CDN). Tampilan dan fungsi utamanya tersedia dalam bahasa Indonesia.

## Fitur

### Untuk pengunjung dan anggota

- Beranda berisi katalog unggulan dan informasi singkat toko.
- Pencarian produk berdasarkan nama atau deskripsi.
- Filter katalog berdasarkan kategori.
- Registrasi anggota dengan validasi password minimal 6 karakter.
- Login dan logout menggunakan session Express.
- Password anggota disimpan dengan hashing bcrypt.
- Checkout produk untuk anggota terdaftar.
- Riwayat pesanan beserta status dan detail pembayaran.
- Halaman informasi toko, lokasi, dan tautan WhatsApp.
- Halaman 404 untuk route yang tidak ditemukan.
- Pemilihan metode pembayaran demo: COD, M-Banking, atau QRIS.

> Pembayaran pada aplikasi ini bersifat demo. Tidak ada transaksi uang atau dana yang diproses.

### Untuk admin

- Dashboard ringkasan produk, anggota, pesanan, dan transaksi.
- Menambah produk lengkap dengan gambar, harga, ukuran, kondisi, deskripsi, dan stok.
- Mengunggah gambar produk dengan batas ukuran maksimum 5 MB.
- Menghapus produk.
- Melihat daftar anggota.
- Melihat semua pesanan beserta data pelanggan.
- Mengubah status pesanan: menunggu, diterima, selesai, atau dibatalkan.
- Pengembalian stok otomatis ketika pesanan dibatalkan.
- Pengurangan stok otomatis ketika pesanan baru dibuat.
- Pemrosesan pesanan dibungkus transaksi database untuk mengurangi risiko stok ganda.

### Akun demo admin

Saat aplikasi berhasil terhubung ke MySQL, akun berikut dibuat secara otomatis:

- **Email:** `admin`
- **Password:** `AdminDemo2026!`

Ganti atau hapus kredensial demo sebelum dipublikasikan. Admin harus dibuat melalui mekanisme yang aman untuk lingkungan produksi.

## Teknologi

- **Backend:** Node.js dan Express 5
- **Template:** EJS
- **Database:** MySQL/MariaDB
- **Sesi:** express-session
- **Password:** bcryptjs
- **Upload file:** Multer
- **Konfigurasi:** dotenv
- **Frontend:** HTML, Tailwind CSS CDN, dan JavaScript
- **Ikon:** Lucide Icons

## Struktur Proyek

```text
thrifuwahco/
├── app.js              # Server Express, route, autentikasi, pesanan, dan admin
├── database.sql        # Skema database MySQL
├── package.json        # Dependensi dan script npm
├── package-lock.json   # Versi dependensi terkunci
├── public/
│   ├── css/            # Aset CSS lokal
│   └── uploads/        # Folder hasil unggahan gambar produk
└── views/
    ├── partials/       # Header dan footer EJS
    ├── home.ejs
    ├── catalog.ejs
    ├── auth.ejs
    ├── orders.ejs
    ├── admin.ejs
    ├── about.ejs
    └── 404.ejs
```

## Menjalankan Secara Lokal

### Prasyarat

- Node.js versi 18 atau lebih baru.
- XAMPP atau server MySQL/MariaDB.
- npm.

### 1. Aktifkan MySQL

Aktifkan **Apache** dan **MySQL** melalui XAMPP Control Panel. Apache tidak mutlak diperlukan karena aplikasi dijalankan oleh Node.js.

### 2. Instal dependensi

Buka terminal pada folder proyek, kemudian jalankan:

```bash
npm install
```

### 3. Siapkan konfigurasi

Contoh isi file `.env`:

```env
PORT=3000
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
SESSION_SECRET=ubah-ke-random-string-panjang
WHATSAPP_NUMBER=6282249085969
```

Variabel dapat disesuaikan:

| Variabel | Fungsi | Default |
|---|---|---|
| `PORT` | Port server Node.js | `3000` |
| `DB_HOST` | Host MySQL | `localhost` |
| `DB_PORT` | Port MySQL | `3306` |
| `DB_USER` | Username MySQL | `root` |
| `DB_PASSWORD` | Password MySQL | kosong |
| `SESSION_SECRET` | Secret cookie session | secret lokal bawaan |
| `WHATSAPP_NUMBER` | Nomor WhatsApp admin tanpa `+` atau spasi | `6282249085969` |

Database `uwahco` beserta tabel akan dibuat otomatis ketika aplikasi dijalankan. Anda juga dapat mengimpor `database.sql` secara manual melalui phpMyAdmin.

### 4. Jalankan aplikasi

```bash
npm start
```

Buka `http://localhost:3000` pada browser.

Untuk pengembangan, script berikut juga memulai server secara langsung:

```bash
npm run dev
```

## Struktur Database

Aplikasi menggunakan tiga tabel utama:

- `users`: data anggota, password terenkripsi, dan peran (`member` atau `admin`).
- `products`: nama, kategori, harga, ukuran, kondisi, deskripsi, gambar, dan stok.
- `orders`: kode pesanan, pelanggan, produk, metode pembayaran, total, alamat, catatan, dan status.

Status pesanan menggunakan nilai:

- `pending`: menunggu diterima.
- `confirmed`: pesanan diterima admin.
- `completed`: pesanan selesai.
- `cancelled`: pesanan dibatalkan dan stok dikembalikan.

## Tentang Hosting di InfinityFree

**Proyek ini saat ini tidak dapat di-upload apa adanya ke InfinityFree.** InfinityFree umumnya menyediakan shared hosting PHP dan MySQL, sedangkan proyek ini adalah aplikasi server **Node.js/Express** yang memerlukan proses Node.js aktif, npm, dan port aplikasi.

Karena itu, langkah berikut **tidak akan cukup**:

- Meng-upload folder proyek ke `htdocs`.
- Membuka `app.js` melalui URL browser.
- Menjalankan `npm install` atau `npm start` dari panel hosting biasa.
- Mengubah file EJS menjadi `.php` otomatis.

### Pilihan yang dapat digunakan

#### 1. Konversi ke PHP untuk InfinityFree

Agar website benar-benar berjalan di InfinityFree, aplikasi perlu dikonversi dari Node.js ke PHP:

1. Buat akun atau domain aktif di InfinityFree.
2. Tambahkan hosting account dan catat nama host, database, username, dan password MySQL.
3. Buka Control Panel → **MySQL Databases**.
4. Buat database baru.
5. Buka phpMyAdmin, pilih database tersebut, lalu impor isi `database.sql`.
6. Ubah route Express menjadi PHP atau struktur MVC PHP.
7. Ganti EJS dengan template PHP/HTML.
8. Ganti sistem session Express dengan `session_start()`.
9. Ganti bcryptjs dengan `password_hash()` dan `password_verify()`.
10. Ganti Multer dengan upload PHP dan pindahkan file ke folder yang dapat diakses web.
11. Ganti koneksi `mysql2/promise` dengan PDO atau `mysqli`.
12. Upload file PHP dan aset publik ke folder `htdocs`.

Catatan: konversi ini merupakan implementasi ulang, bukan sekadar perubahan ekstensi file.

#### 2. Host Node.js di layanan Node.js

Gunakan layanan yang mendukung Node.js, misalnya Railway, Render, VPS, atau hosting PaaS lain. Kemudian:

1. Aktifkan MySQL/MariaDB pada penyedia Node.js atau MySQL terpisah.
2. Tambahkan variabel lingkungan `PORT`, `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `SESSION_SECRET`, dan `WHATSAPP_NUMBER`.
3. Deploy seluruh proyek dengan perintah:

   ```bash
   npm install
   npm start
   ```

4. Hubungkan domain khusus ke host Node.js melalui konfigurasi DNS atau domain forwarding yang didukung penyedia hosting.
5. Pastikan folder `public/uploads` menggunakan penyimpanan persisten atau penyimpanan cloud; penyimpanan lokal pada beberapa layanan dapat terhapus saat deployment baru.

InfinityFree dapat tetap digunakan sebagai domain hanya jika penyedia DNS atau fitur forwardingnya dapat mengarahkan domain ke aplikasi Node.js. Jangan menganggap InfinityFree dapat menjalankan proses Node.js sendiri.

## Tentang Hosting di Tencent Cloud EdgeOne

Project ini menggunakan Express melalui Node.js Functions EdgeOne Pages, sehingga harus dideploy sebagai aplikasi Node.js Functions, bukan sebagai situs statis biasa. Aplikasi tetap memerlukan database MySQL eksternal yang dapat dijangkau dari runtime EdgeOne.

### Penyimpanan gambar produk

Gambar upload disimpan ke **EdgeOne Blob** saat production. Blob memang dirancang untuk gambar dan file; KV adalah key-value store untuk data kecil dan pada EdgeOne hanya tersedia dari Edge Functions, bukan Node.js Functions yang menjalankan Express di project ini. Route `/uploads/<nama-file>` membaca gambar dari Blob. Saat development lokal, upload tetap disimpan di `public/uploads`.

1. Pastikan dependency `@edgeone/pages-blob` ikut terpasang dari `package.json` saat build.
2. Di pengaturan environment project EdgeOne, atur `NODE_ENV=production` atau `EDGEONE_BLOB_ENABLED=true` agar aplikasi menggunakan Blob.
3. Secara opsional, atur `EDGEONE_BLOB_STORE=uwahco-product-images` untuk memilih nama store. Jika tidak diatur, nama tersebut menjadi default; Blob SDK membuat store untuk project saat pertama dipakai.
4. Atur juga `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `SESSION_SECRET`, dan `WHATSAPP_NUMBER` melalui environment project, bukan dengan mengunggah file `.env`.
5. Build menggunakan `npm run build`. EdgeOne Pages Node.js Functions akan menemukan entry Express di folder `cloud-functions`.

Upload gambar menerima JPEG, PNG, dan WebP, dengan ukuran maksimal 5 MB. Pastikan fungsi Node.js di project EdgeOne dapat mengakses database MySQL eksternal.

### Opsi A — Deploy Node.js terpisah, EdgeOne sebagai CDN/domain

Cara yang paling aman untuk aplikasi saat ini:

1. Deploy backend Node.js dan MySQL ke layanan yang mendukung Node.js, seperti VPS, Tencent Cloud, Railway, Render, atau platform PaaS lain.
2. Tambahkan variabel lingkungan pada server aplikasi:

   ```env
   PORT=3000
   DB_HOST=alamat-database
   DB_PORT=3306
   DB_USER=username-database
   DB_PASSWORD=password-database
   SESSION_SECRET=secret-session-yang-panjang-dan-acak
   WHATSAPP_NUMBER=6282249085969
   ```

3. Pastikan server backend menjalankan:

   ```bash
   npm install
   npm start
   ```

4. Hubungkan domain ke server Node.js melalui EdgeOne DNS atau konfigurasi domain/forwarding yang tersedia pada paket EdgeOne.
5. Buat origin berupa alamat hosting Node.js atau VPS.
6. Aktifkan HTTPS, cache policy, dan redirect HTTP ke HTTPS pada EdgeOne.
7. Periksa bahwa EdgeOne tidak men-cache route dinamis seperti `/masuk`, `/daftar`, `/pesan`, `/pesanan`, dan `/admin`. Route yang berubah karena session atau database sebaiknya memiliki cache `bypass` atau `no-cache`.

Dengan pola ini, EdgeOne berfungsi sebagai lapisan DNS/CDN/proxy, sementara proses Express dan MySQL tetap dijalankan di server Node.js.

### Opsi B — Deploy langsung ke EdgeOne Pages

Gunakan Node.js Functions dengan entry Express di `cloud-functions`. Aplikasi sudah memakai EdgeOne Blob untuk gambar di production; KV tidak digunakan untuk file upload. Siapkan environment, database MySQL eksternal, dan pengaturan session sebelum deployment. Ketersediaan fitur runtime dapat bergantung pada paket dan konfigurasi project EdgeOne.

### Yang perlu diperhatikan

- Jangan hanya meng-upload folder proyek ke EdgeOne dan berharap `app.js` dapat dijalankan.
- Untuk deployment sebagai Node.js Functions, EdgeOne menggunakan entry di `cloud-functions`; perintah `npm start` hanya untuk menjalankan server lokal atau hosting Node.js konvensional.
- Jangan membuka database MySQL ke internet secara sembarangan; gunakan koneksi privat atau aturan firewall yang membatasi asal koneksi.
- Aktifkan aturan keamanan untuk path admin dan upload file.
- Jangan menyimpan `SESSION_SECRET` atau password database di repository atau file frontend.
- Production menggunakan EdgeOne Blob untuk gambar; filesystem lokal hanya digunakan saat development.
- Setelah deployment, uji login, registrasi, penambahan produk, upload gambar, checkout, pengubahan status pesanan, dan pengembalian stok.

## Keamanan untuk Produksi

- Ganti `SESSION_SECRET` dengan string acak yang panjang.
- Ganti dan batasi akun admin demo.
- Gunakan HTTPS untuk seluruh situs dan cookie session.
- Jangan menyimpan kredensial database dalam repository.
- Tambahkan validasi dan pembatasan upload gambar pada server.
- Gunakan penyimpanan gambar permanen, bukan folder lokal sementara bila hosting mendukung storage ephemeral.
- Untuk pembayaran nyata, tambahkan gateway pembayaran resmi dan verifikasi server-to-server.

## Catatan

- Gambar bawaan produk menggunakan gambar Unsplash sebagai fallback saat tidak ada upload.
- Nomor WhatsApp bawaan dapat diganti melalui variabel lingkungan `WHATSAPP_NUMBER`.
- Tidak ada sistem pengiriman atau integrasi payment gateway nyata pada versi saat ini.
