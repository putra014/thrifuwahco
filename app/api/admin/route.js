import { NextResponse } from 'next/server';
import { jsonError, serverError } from '../../../lib/server/responses';
import { getSupabaseAdminContext } from '../../../lib/server/supabase-auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const { supabase, user, isAdmin } = await getSupabaseAdminContext();
    if (!user) return jsonError('Silakan masuk terlebih dahulu.', 401);
    if (!isAdmin) return jsonError('Akses admin diperlukan.', 403);
    const [productResult, memberResult, orderResult] = await Promise.all([
      supabase.from('products').select('*').order('created_at', { ascending: false }),
      supabase.from('profiles').select('id,name,email,role,created_at').order('created_at', { ascending: false }),
      supabase.from('orders').select('*, profiles!orders_user_id_fkey(name,email), products!orders_product_id_fkey(name)').order('created_at', { ascending: false }),
    ]);
    const error = productResult.error || memberResult.error || orderResult.error;
    if (error) throw error;
    const orders = orderResult.data.map(({ profiles, products, ...order }) => ({
      ...order,
      member_name: profiles?.name || 'Anggota',
      member_email: profiles?.email || '',
      product_name: products?.name || 'Produk dihapus',
    }));
    const products = productResult.data;
    const members = memberResult.data;
    return NextResponse.json({ products, members, orders, whatsapp: process.env.WHATSAPP_NUMBER || '6282249085969' });
  } catch (error) {
    return serverError(error, 'Supabase admin dashboard failed');
  }
}
