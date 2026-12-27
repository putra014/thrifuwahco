# Uwah&Co — Curated Thrift & Preloved

Marketplace thrift/preloved berbahasa Indonesia. Infrastruktur kini dipisah menjadi **Next.js** untuk frontend dan **Express.js** sebagai REST API yang menjadi perantara ke MySQL.

## Arsitektur

```text
Browser → Next.js frontend (port 3000) → Express REST API (port 3001) → MySQL/MariaDB
                                           └─ session, autentikasi, katalog, pesanan, admin, gambar
```

Next.js tidak mengakses database secara langsung. Semua data sensitif, validasi, autentikasi, dan operasi database tetap berada di Express API. Session login disimpan sebagai cookie HTTP-only.

## Fitur

- Beranda, katalog, kategori, pencarian, halaman Tentang.
- Daftar anggota, login/logout, checkout demo dan riwayat pesanan.
- Dashboard admin untuk produk, anggota, dan status pesanan.
- Operasi stok pesanan dijalankan dalam transaksi MySQL.
- Upload JPEG/PNG/WebP sampai 5 MB; gambar lokal di `public/uploads` saat development.
- Pembayaran COD, M-Banking, QRIS adalah demo dan tidak memproses uang.

## Menjalankan lokal

Prasyarat: Node.js 20.9+, npm, dan MySQL/MariaDB (misalnya XAMPP).

1. Salin `.env.example` menjadi `.env`, lalu atur kredensial MySQL dan `SESSION_SECRET`.
2. Jalankan `npm install`.
3. Pastikan MySQL aktif.
4. Jalankan `npm run dev`.
5. Buka frontend di `http://localhost:3000`. Express API tersedia di `http://localhost:3001/api/health`.

Database `uwahco` beserta tabel akan dibuat otomatis ketika API pertama kali menerima request. `database.sql` tetap tersedia untuk setup manual.

Variabel utama:

| Variabel | Fungsi | Default |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | URL base API yang dipakai browser Next.js | `http://localhost:3001/api` |
| `FRONTEND_URL` | Origin frontend yang diizinkan oleh CORS | `http://localhost:3000` |
| `API_PORT` | Port Express API | `3001` |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD` | Koneksi MySQL | `localhost`, `3306`, `root`, kosong |
| `SESSION_SECRET` | Secret cookie session | wajib diganti sebelum deployment |
| `COOKIE_SAME_SITE` | Kebijakan cookie, biasanya `lax`; gunakan `none` hanya jika frontend dan API benar-benar lintas-site dengan HTTPS | `lax` |
| `WHATSAPP_NUMBER` | Nomor WhatsApp admin | `6282249085969` |
| `ADMIN_PASSWORD` | Jika diisi, buat akun awal `admin` dengan password ini saat startup | tidak dibuat otomatis |
| `EDGEONE_BLOB_ENABLED` | Simpan gambar di EdgeOne Blob jika API berjalan di Node.js Functions EdgeOne | `false` |

Akun admin demo tidak lagi dibuat dengan password bawaan. Tentukan `ADMIN_PASSWORD` yang kuat untuk membuat atau mengatur ulang akun awal dengan username/email `admin` saat API mulai, kemudian simpan rahasia di environment hosting, bukan di Git.

## Perintah

- `npm run dev` — jalankan frontend Next dan API Express bersamaan.
- `npm run build` — build frontend Next.js.
- `npm start` — jalankan Next.js production dan Express API bersamaan.
- `npm run start:web` / `npm run start:api` — jalankan salah satu service saja.
- `npm test` — pemeriksaan sintaks backend dasar.

Saat deploy ke EdgeOne dengan API pada domain yang sama, set `NEXT_PUBLIC_API_URL=/api` sebelum build. URL loopback seperti `http://localhost:3001/api` diabaikan otomatis pada production; build memakai `/api`. Pastikan EdgeOne me-route `/api` dan `/uploads` ke Express. Untuk dua service pada domain berbeda, atur `NEXT_PUBLIC_API_URL` ke URL publik API (contoh `https://api.example.com/api`) **sebelum build Next.js** dan `FRONTEND_URL` ke origin publik frontend (contoh `https://shop.example.com`). Tanpa `FRONTEND_URL`, Express mengizinkan same-origin; API lintas-origin harus mengaturnya secara eksplisit. Untuk domain frontend dan API yang benar-benar lintas-site, gunakan HTTPS dan `COOKIE_SAME_SITE=none`; cookie Secure otomatis aktif saat `NODE_ENV=production`. Gunakan session store persisten (bukan MemoryStore bawaan express-session) dan storage gambar persisten/cloud dalam production multi-instance.

## Endpoint API

- `GET /api/health`, `GET /api/session`
- `GET /api/products?category=Semua&search=`
- `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`
- `POST /api/orders`, `GET /api/orders`
- `GET /api/admin`, `POST /api/admin/products`, `DELETE /api/admin/products/:id`
- `PATCH /api/admin/orders/:id/status`
- `GET /uploads/:filename`

Endpoint yang memerlukan login memeriksa session di Express. Dashboard dan mutasi admin memerlukan role admin.

## Deployment EdgeOne

`cloud-functions/[[default]].js` sekarang mengekspor Express API, bukan halaman HTML. Next.js frontend perlu dideploy ke lingkungan yang mendukung Next.js; jangan menganggap Node.js Functions EdgeOne dapat langsung menjalankan proses Next dan API bersama sebagai satu situs statis. Untuk gambar di EdgeOne Blob, atur `EDGEONE_BLOB_ENABLED=true` pada environment API. Database MySQL eksternal, CORS, session store persisten, secret environment, dan storage gambar tetap perlu dikonfigurasi.
