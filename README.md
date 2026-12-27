# Uwah&Co — Curated Thrift & Preloved

Marketplace thrift/preloved berbahasa Indonesia. Frontend, API, autentikasi, dan pemrosesan backend seluruhnya menggunakan **Next.js App Router**. Database MySQL/MariaDB diakses server-side oleh Next.js Route Handlers; tidak ada server Express terpisah.

## Arsitektur

```text
Browser → Next.js pages/components → Next.js Route Handlers (/api/*) → MySQL/MariaDB
                                           ├─ auth + encrypted HTTP-only session cookie
                                           ├─ katalog, checkout, order, admin
                                           └─ upload gambar → EdgeOne Blob atau filesystem lokal
```

Session dikelola oleh `iron-session`; cookie dienkripsi dan tidak ada session store Express. Database credentials dan `SESSION_SECRET` hanya digunakan di server, tidak diekspos ke client.

## Fitur

- Beranda, katalog, kategori, pencarian, dan halaman Tentang.
- Daftar anggota, login/logout, checkout demo dan riwayat pesanan.
- Dashboard admin untuk produk, anggota, dan status pesanan.
- Operasi stok checkout dan pembaruan status pesanan memakai transaksi MySQL.
- Upload JPEG/PNG/WebP sampai 5 MB; simpan di EdgeOne Blob atau filesystem lokal.
- COD, M-Banking, dan QRIS adalah metode demo; tidak ada uang yang diproses.

## Menjalankan lokal

Prasyarat: Node.js 20.9+, npm, dan MySQL/MariaDB (misalnya XAMPP).

1. Salin `.env.example` menjadi `.env`; atur database dan `SESSION_SECRET`.
2. Aktifkan MySQL di XAMPP.
3. Jalankan `npm install`, lalu `npm run dev`.
4. Buka `http://localhost:3000`. Endpoint health ada di `http://localhost:3000/api/health`.

Tabel dibuat otomatis saat route API pertama kali menginisialisasi database. Untuk hosting, buat database terlebih dahulu dan atur `DB_NAME` ke nama database yang disediakan host. `database.sql` dapat digunakan untuk setup manual.

| Variabel | Fungsi | Default |
|---|---|---|
| `PORT` | Port Next.js | `3000` |
| `NEXT_PUBLIC_API_URL` | Base path API same-origin yang dipanggil client | `/api` |
| `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` | Koneksi database server-side | `localhost`, `3306`, `uwahco`, `root`, kosong |
| `SESSION_SECRET` | Kunci enkripsi session; minimal 32 karakter | wajib diatur di production |
| `COOKIE_SAME_SITE` | Kebijakan cookie session | `lax` |
| `WHATSAPP_NUMBER` | Nomor WhatsApp admin | `6282249085969` |
| `ADMIN_PASSWORD` | Jika diisi, buat/reset akun awal `admin` saat database diinisialisasi | tidak dibuat otomatis |
| `EDGEONE_BLOB_ENABLED` | Simpan upload gambar di EdgeOne Blob | `false` |
| `EDGEONE_BLOB_STORE` | Nama EdgeOne Blob store | `uwahco-product-images` |

Jangan commit `.env`. Untuk production, gunakan Environment Variables pada pengaturan project EdgeOne. Jangan gunakan `DB_HOST=localhost` di EdgeOne; database harus berupa MySQL remote yang bisa dijangkau dari runtime EdgeOne.

## API Route Handlers

- `GET /api/health`, `GET /api/session`
- `GET /api/products?category=Semua&search=`
- `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`
- `POST /api/orders`, `GET /api/orders`
- `GET /api/admin`, `POST /api/admin/products`, `DELETE /api/admin/products/:id`
- `PATCH /api/admin/orders/:id/status`
- `GET /uploads/:filename`

Implementasi berada di folder `app/api` dan `app/uploads`; semua endpoint berjalan di Next.js, bukan Express.

## Perintah dan deployment

- `npm run dev` — development server Next.js.
- `npm run build` — build frontend dan API Route Handlers.
- `npm start` — production server Next.js.
- `npm test` — menjalankan build production.

EdgeOne Pages mendukung Next.js App Router dan Route Handlers. Deploy repository sebagai aplikasi Next.js penuh, bukan static export. Atur Environment Variables (`DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `SESSION_SECRET`, `WHATSAPP_NUMBER`) lalu deploy ulang. Set `EDGEONE_BLOB_ENABLED=true` untuk gambar di EdgeOne Blob. Karena API same-origin (`/api`), tidak perlu CORS atau layanan Express terpisah.
