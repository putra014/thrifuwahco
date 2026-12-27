import { NextResponse } from 'next/server';
import { createClient } from '../../../../../utils/supabase/server';
import { getSupabaseAdminContext } from '../../../../../lib/server/supabase-auth';
import { jsonError, serverError } from '../../../../../lib/server/responses';
import { saveProductImage, detectImageType } from '../../../../../lib/server/images';
import { invalidateProductCache } from '../../../../../lib/server/product-cache';

export const dynamic = 'force-dynamic';
const maxImageBytes = 5 * 1024 * 1024;

export async function PATCH(request, { params }) {
  try {
    const { user, isAdmin } = await getSupabaseAdminContext();
    if (!user) return jsonError('Silakan masuk terlebih dahulu.', 401);
    if (!isAdmin) return jsonError('Akses admin diperlukan.', 403);

    const { id } = await params;
    if (!/^\d+$/.test(id)) return jsonError('ID produk tidak valid.', 400);
    const form = await request.formData();
    const name = String(form.get('name') || '').trim();
    const category = String(form.get('category') || '').trim();
    const price = Number(form.get('price'));
    const stock = Number.parseInt(String(form.get('stock') || '0'), 10);
    if (!name || name.length > 150 || !category || category.length > 100 || !Number.isFinite(price) || price < 0 || !Number.isInteger(stock) || stock < 0) {
      return jsonError('Nama, kategori, harga, dan stok harus valid.', 400);
    }

    const updates = {
      name,
      category,
      price,
      size: String(form.get('size') || '').slice(0, 50) || null,
      condition_text: String(form.get('condition_text') || '').slice(0, 100) || null,
      description: String(form.get('description') || '') || null,
      stock,
    };
    const file = form.get('image');
    if (file && typeof file.arrayBuffer === 'function' && file.size > 0) {
      if (file.size > maxImageBytes) return jsonError('Ukuran gambar maksimal 5 MB.', 413);
      const buffer = Buffer.from(await file.arrayBuffer());
      const detectedType = detectImageType(buffer);
      if (!detectedType || detectedType !== file.type) return jsonError('File harus gambar JPEG, PNG, atau WebP yang valid.', 400);
      updates.image = await saveProductImage(buffer, detectedType);
    }

    const supabase = await createClient();
    const { data, error } = await supabase.from('products').update(updates).eq('id', id).select('id').maybeSingle();
    if (error) throw error;
    if (!data) return jsonError('Produk tidak ditemukan.', 404);
    invalidateProductCache();
    return NextResponse.json({ message: 'Produk diperbarui.' });
  } catch (error) {
    if (error instanceof TypeError) return jsonError('Data formulir tidak valid.', 400);
    return serverError(error, 'Supabase product update failed');
  }
}

export async function DELETE(_request, { params }) {
  try {
    const { user, isAdmin } = await getSupabaseAdminContext();
    if (!user) return jsonError('Silakan masuk terlebih dahulu.', 401);
    if (!isAdmin) return jsonError('Akses admin diperlukan.', 403);
    const { id } = await params;
    const supabase = await createClient();
    const { data, error } = await supabase.from('products').delete().eq('id', id).select('id').maybeSingle();
    if (error?.code === '23503') return jsonError('Produk memiliki riwayat pesanan dan tidak dapat dihapus.', 409);
    if (error) throw error;
    if (!data) return jsonError('Produk tidak ditemukan.', 404);
    invalidateProductCache();
    return NextResponse.json({ message: 'Produk dihapus.' });
  } catch (error) {
    return serverError(error, 'Supabase product deletion failed');
  }
}
