import { NextResponse } from 'next/server';
import { createClient } from '../../../../../../utils/supabase/server';
import { getSupabaseAdminContext } from '../../../../../../lib/server/supabase-auth';
import { jsonError, serverError } from '../../../../../../lib/server/responses';
import { invalidateProductCache } from '../../../../../../lib/server/product-cache';

export const dynamic = 'force-dynamic';
const allowedStatuses = ['pending', 'confirmed', 'completed', 'cancelled'];

export async function PATCH(request, { params }) {
  try {
    const { user, isAdmin } = await getSupabaseAdminContext();
    if (!user) return jsonError('Silakan masuk terlebih dahulu.', 401);
    if (!isAdmin) return jsonError('Akses admin diperlukan.', 403);
    const body = await request.json();
    if (!allowedStatuses.includes(body.status)) return jsonError('Status pesanan tidak valid.', 400);
    const { id } = await params;
    const supabase = await createClient();
    const { error } = await supabase.rpc('set_order_status', { p_order_id: id, p_status: body.status });
    if (error?.message?.includes('ORDER_NOT_FOUND')) return jsonError('Pesanan tidak ditemukan.', 404);
    if (error?.message?.includes('PRODUCT_UNAVAILABLE')) return jsonError('Stok tidak cukup untuk mengaktifkan kembali pesanan.', 409);
    if (error) throw error;
    invalidateProductCache();
    return NextResponse.json({ message: 'Status pesanan diperbarui.' });
  } catch (error) {
    if (error instanceof SyntaxError) return jsonError('Data status tidak valid.', 400);
    return serverError(error, 'Supabase order status update failed');
  }
}
