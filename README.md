# Uwah&Co — Curated Thrift & Preloved

Website marketplace thrift/preloved. Frontend dan API menggunakan Next.js App Router; autentikasi, Google OAuth, dan data produk/pesanan menggunakan Supabase.

## Jalankan lokal

Prasyarat Node.js 20.9+ dan npm.

1. Isi `.env.local` dengan `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` dari project Supabase.
2. Jalankan `supabase/schema.sql` pada Supabase SQL Editor untuk membuat tabel, RLS, trigger profil, RPC checkout, dan data produk awal.
3. Jalankan `npm install`, lalu `npm run dev` dan buka `http://localhost:3000`.
4. Daftarkan dan verifikasi `mohdwahyudiakbarr@gmail.com` melalui halaman **Daftar**. Setelah itu jalankan [supabase/promote-admin.sql](supabase/promote-admin.sql) di Supabase SQL Editor agar akun tersebut mendapat role admin. Password dibuat sendiri di halaman pendaftaran dan tidak disimpan di repository.

Untuk Google OAuth, aktifkan provider Google di **Supabase Dashboard → Authentication → Providers**. Atur URL callback provider Google menjadi `https://<project-ref>.supabase.co/auth/v1/callback`. Tambahkan URL situs serta redirect `http://localhost:3000/auth/callback` dan domain production `/auth/callback` pada Authentication URL Configuration / Redirect URLs.

Health check: `http://localhost:3000/api/health`.

## Deployment EdgeOne

1. Pastikan project memakai build Next.js penuh dengan App Router/Route Handlers (bukan static export).
2. Atur Environment Variables berikut pada Production:

   | Variable | Value |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | Project URL Supabase |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable key Supabase |
   | `WHATSAPP_NUMBER` | `6282249085969` atau nomor toko |
   | `EDGEONE_BLOB_ENABLED` | `true` jika fitur upload demo/admin perlu menyimpan gambar di EdgeOne Blob |
   | `EDGEONE_BLOB_STORE` | `uwahco-product-images` |

3. Jalankan [supabase/schema.sql](supabase/schema.sql) pada project Supabase production, buat/promosikan akun admin, dan konfigurasi redirect OAuth production.
4. Deploy/redeploy branch `main`; verifikasi `https://<domain>/api/health` menunjukkan `mode: supabase`.

API selalu dipanggil pada origin situs melalui path relatif `/api`; `NEXT_PUBLIC_API_URL` tidak diperlukan. API menggunakan kunci publishable dan Row Level Security; jangan menaruh `service_role` key di variabel `NEXT_PUBLIC_*` atau di browser. File `.env.local` lokal diabaikan Git; isi environment variables Supabase yang sama di hosting.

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
