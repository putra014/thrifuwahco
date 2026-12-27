# Uwah&Co — Curated Thrift & Preloved

Website marketplace thrift/preloved. Frontend dan API menggunakan Next.js App Router; autentikasi, Google OAuth, dan data produk/pesanan menggunakan Supabase.

## Jalankan lokal

Prasyarat Node.js 20.9+ dan npm.

1. Isi `.env.local` dengan `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` dari project Supabase.
2. Jalankan `supabase/schema.sql` pada Supabase SQL Editor untuk membuat tabel, termasuk `admin_accounts`, RLS, trigger profil, RPC checkout, dan data produk awal.
3. Jalankan `npm install`, lalu `npm run dev` dan buka `http://localhost:3000`.
4. Daftarkan dan verifikasi `mohdwayudiakbarr@gmail.com` melalui halaman **Daftar**. Setelah itu jalankan [supabase/promote-admin.sql](supabase/promote-admin.sql) di Supabase SQL Editor untuk memasukkan akun ke `admin_accounts`. Tabel tersebut menjadi sumber otorisasi admin; `profiles.role` hanya disinkronkan untuk tampilan. Tetapkan password langsung di Supabase Auth atau halaman pendaftaran—jangan simpan password di repository.

Untuk Google OAuth, aktifkan provider Google di **Supabase Dashboard → Authentication → Providers**. Atur URL callback provider Google menjadi `https://<project-ref>.supabase.co/auth/v1/callback`. Tambahkan URL situs serta redirect `http://localhost:3000/auth/callback` dan domain production `/auth/callback` pada Authentication URL Configuration / Redirect URLs.

Health check: `http://localhost:3000/api/health`.

## Deployment EdgeOne

1. Pastikan project memakai build Next.js penuh dengan App Router/Route Handlers (bukan static export).
2. Jalankan [supabase/schema.sql](supabase/schema.sql) satu kali pada SQL Editor agar tabel, RLS, dan fungsi tersedia. Setelah itu akun admin dibuat/dipastikan otomatis saat build deployment.
3. Atur Environment Variables berikut pada Production. `SUPABASE_SERVICE_ROLE_KEY` dan `ADMIN_PASSWORD` harus disimpan sebagai secret server-side, bukan variabel `NEXT_PUBLIC_*`:

   | Variable | Value |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | Project URL Supabase |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable key Supabase |
   | `SUPABASE_SERVICE_ROLE_KEY` | Secret key service role dari Supabase; server/build only |
   | `ADMIN_EMAIL` | `mohdwayudiakbarr@gmail.com` |
   | `ADMIN_PASSWORD` | Password kuat dan unik, minimal 12 karakter |
   | `WHATSAPP_NUMBER` | `6282249085969` atau nomor toko |
   | `EDGEONE_BLOB_ENABLED` | `true` jika fitur upload demo/admin perlu menyimpan gambar di EdgeOne Blob |
   | `EDGEONE_BLOB_STORE` | `uwahco-product-images` |

Saat build, script mencari akun berdasarkan email. Jika belum ada, akun Supabase Auth dibuat; jika sudah ada, password-nya disinkronkan ke `ADMIN_PASSWORD`. Email akun ditandai terverifikasi, lalu akun dimasukkan ke `admin_accounts` dan role profil disinkronkan. Karena password disetel ulang pada setiap build, pastikan secret `ADMIN_PASSWORD` adalah password yang ingin dipakai setelah deployment tersebut. Pastikan environment variables rahasia tersedia pada tahap build di hosting. Tanpa konfigurasi provisioning yang lengkap, script melewati pembuatan admin.

4. Konfigurasikan redirect OAuth production.
5. Deploy/redeploy branch `main`; verifikasi `https://<domain>/api/health` menunjukkan `mode: supabase`.

API selalu dipanggil pada origin situs melalui path relatif `/api`; `NEXT_PUBLIC_API_URL` tidak diperlukan. API menggunakan kunci publishable dan Row Level Security; jangan menaruh service role key di variabel `NEXT_PUBLIC_*` atau di browser. File `.env.local` lokal diabaikan Git; isi environment variables Supabase yang sama di hosting.

## API Next.js

- `GET /api/health`, `GET /api/session`
- `GET /api/products?category=Semua&search=`
- `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`
- `POST /api/orders`, `GET /api/orders`
- `GET /api/admin`, `POST /api/admin/products`, `DELETE /api/admin/products/:id`
- `PATCH /api/admin/orders/:id/status`
- `GET /uploads/:filename`

Semua API berada pada Next.js Route Handlers dan menggunakan session cookie Supabase SSR. OAuth callback ditangani pada `/auth/callback`; tidak ada Express server.

## Migrasi data lama

API baru memakai UUID pengguna Supabase Auth dan tabel pada project Supabase. Data akun/pesanan MySQL lama tidak dipindahkan otomatis; migrasikan produk/pesanan dengan pemetaan user yang tepat sebelum menghapus database lama. Password lama tidak boleh disalin ke tabel profil.

## Perintah

- `npm run dev` — development.
- `npm run build` — build Next.js dan API.
- `npm start` — production server.
- `npm test` — production build check.
