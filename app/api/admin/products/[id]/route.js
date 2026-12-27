import { NextResponse } from 'next/server';
import { createClient } from '../../../../../utils/supabase/server';
import { getSupabaseAdminContext } from '../../../../../lib/server/supabase-auth';
import { jsonError, serverError } from '../../../../../lib/server/responses';

export const dynamic = 'force-dynamic';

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
    return NextResponse.json({ message: 'Produk dihapus.' });
  } catch (error) {
    return serverError(error, 'Supabase product deletion failed');
  }
}
