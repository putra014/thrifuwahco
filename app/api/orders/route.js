import { NextResponse } from 'next/server';
import { getSupabaseContext } from '../../../lib/server/supabase-auth';
import { jsonError, serverError } from '../../../lib/server/responses';
import { createClient } from '../../../utils/supabase/server';
import { invalidateProductCache } from '../../../lib/server/product-cache';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const { supabase, user } = await getSupabaseContext();
    if (!user) return jsonError('Silakan masuk terlebih dahulu.', 401);
    const { data, error } = await supabase.from('orders').select('*, products(name,image)').eq('user_id', user.id).order('created_at', { ascending: false });
    if (error) throw error;
    return NextResponse.json({ orders: data.map(({ products, ...order }) => ({ ...order, product_name: products?.name || 'Produk', image: products?.image || null })) });
  } catch (error) {
    return serverError(error, 'Supabase order history failed');
  }
}

export async function POST(request) {
  try {
    const { user, profile } = await getSupabaseContext();
    if (!user) return jsonError('Silakan masuk terlebih dahulu.', 401);
    const body = await request.json();
    const productId = Number.parseInt(body.product_id, 10);
    const customerName = String(body.customer_name || profile.name).trim().slice(0, 100);
    const phone = String(body.phone || '').trim().slice(0, 30);
    const address = String(body.address || '').trim();
    if (!Number.isInteger(productId) || productId < 1 || !customerName || !phone || !address) {
      return jsonError('Lengkapi data pemesanan dengan benar.', 400);
    }
    const allowedMethods = ['COD', 'M-BANKING', 'QRIS'];
    const requestedMethod = String(body.payment_method || '').toUpperCase();
    const paymentMethod = allowedMethods.includes(requestedMethod) ? requestedMethod : 'COD';
    const supabase = await createClient();
    const { data: orderCode, error } = await supabase.rpc('create_order', {
      p_product_id: productId,
      p_customer_name: customerName,
      p_phone: phone,
      p_address: address,
      p_note: String(body.note || '').slice(0, 1000),
      p_payment_method: paymentMethod,
    });
    if (error?.message?.includes('PRODUCT_UNAVAILABLE')) return jsonError('Produk sudah tidak tersedia.', 409);
    if (error) throw error;
    invalidateProductCache();
    return NextResponse.json({ orderCode }, { status: 201 });
  } catch (error) {
    if (error instanceof SyntaxError) return jsonError('Data pesanan tidak valid.', 400);
    return serverError(error, 'Supabase order creation failed');
  }
}
