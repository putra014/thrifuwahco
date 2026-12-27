# Uwah&Co — Curated Thrift & Preloved

Website demo marketplace thrift/preloved. Frontend, API, dan autentikasi menggunakan Next.js App Router; **demo bisa langsung dicoba tanpa akun TiDB/MySQL**. Saat demo mode aktif, produk, akun demo, checkout, order, dan dashboard admin memakai data contoh.

## Coba demo

**Login anggota**
- Email: `member@uwahco.demo`
- Password: `DemoMember2026!`

**Login admin**
- Email: `admin@uwahco.demo`
- Password: `DemoAdmin2026!`

Di login page, akun tersebut juga ditampilkan supaya demo mudah digunakan. Pendaftaran anggota demo tersedia. Tidak ada pembayaran nyata.

## Jalankan lokal

Prasyarat hanya Node.js 20.9+ dan npm. MySQL tidak diperlukan untuk demo.

1. Salin `.env.example` menjadi `.env` dan isi `SESSION_SECRET` dengan random string minimal 32 karakter.
2. Jalankan `npm install`.
3. Jalankan `npm run dev`, lalu buka `http://localhost:3000`.

Health check demo: `http://localhost:3000/api/health` → `{"status":"ok","mode":"demo","database":false}`.

## Deployment EdgeOne

1. Pastikan project memakai build Next.js penuh dengan App Router/Route Handlers (bukan static export).
2. Atur Environment Variables berikut pada Production:

   | Variable | Value |
   |---|---|
   | `DEMO_MODE` | `true` |
   | `NEXT_PUBLIC_DEMO_MODE` | `true` |
   | `NEXT_PUBLIC_API_URL` | `/api` |
   | `SESSION_SECRET` | Secret acak baru, minimal 32 karakter |
   | `COOKIE_SAME_SITE` | `lax` |
   | `WHATSAPP_NUMBER` | `6282249085969` atau nomor toko |
   | `EDGEONE_BLOB_ENABLED` | `true` jika fitur upload demo/admin perlu menyimpan gambar di EdgeOne Blob |
   | `EDGEONE_BLOB_STORE` | `uwahco-product-images` |

3. Deploy/redeploy branch `main`; login dengan akun demo di atas.
4. Verifikasi `https://<domain>/api/health` menunjukkan `mode: demo`.

Saat `DEMO_MODE=true`, `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, dan `DB_SSL` **tidak dibutuhkan**. Hapus nilai database production yang tidak terpakai jika belum memakai mode database.

> **Batasan mode demo:** katalog awal selalu tersedia. Perubahan produk, pendaftaran demo tambahan, stok, dan pesanan disimpan sementara di memori instance dan bisa ter-reset saat cold start/redeploy atau tidak terbagi antar-instance. Gunakan data ini untuk presentasi, bukan transaksi sungguhan. Gambar yang diunggah perlu EdgeOne Blob agar tidak bergantung pada filesystem sementara.

## API Next.js

- `GET /api/health`, `GET /api/session`
- `GET /api/products?category=Semua&search=`
- `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`
- `POST /api/orders`, `GET /api/orders`
- `GET /api/admin`, `POST /api/admin/products`, `DELETE /api/admin/products/:id`
- `PATCH /api/admin/orders/:id/status`
- `GET /uploads/:filename`

Semua API berada pada Next.js Route Handlers, session menggunakan cookie terenkripsi HTTP-only `iron-session`, dan tidak ada Express server.

## Mengaktifkan database persisten nanti

Untuk menerima registrasi/pesanan yang perlu disimpan permanen, hubungkan database remote (misalnya TiDB Cloud), lalu set `DEMO_MODE=false` dan `NEXT_PUBLIC_DEMO_MODE=false`. Atur `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, dan `DB_SSL=true` bila provider mewajibkan TLS. `DB_HOST` tidak boleh `localhost` di EdgeOne. Jalankan `database.sql` pada database jika user aplikasi tidak memiliki hak membuat tabel. Batasi/hapus akun demo setelah website keluar dari mode demo.

Untuk TiDB Cloud Starter/Essential, ambil endpoint, port, dan username persis melalui **Connect** pada console TiDB. Aktifkan public endpoint dan izinkan akses jaringan EdgeOne pada IP Access List; koneksi public memerlukan TLS. Nilai koneksi berbeda untuk tiap cluster.

## Perintah

- `npm run dev` — development.
- `npm run build` — build Next.js dan API.
- `npm start` — production server.
- `npm test` — production build check.
