import { NextResponse } from 'next/server';
import { createClient } from '../../../utils/supabase/server';
import { serverError } from '../../../lib/server/responses';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  try {
    const params = new URL(request.url).searchParams;
    const category = (params.get('category') || 'Semua').trim();
    const search = (params.get('search') || '').trim();
    const supabase = await createClient();
    let query = supabase.from('products').select('*').order('created_at', { ascending: false });
    if (params.get('all') !== '1') query = query.gt('stock', 0);
    if (category !== 'Semua') query = query.eq('category', category);
    const safeSearch = search.replace(/[^\p{L}\p{N}\s_-]/gu, '').trim();
    if (safeSearch) query = query.or(`name.ilike.%${safeSearch}%,description.ilike.%${safeSearch}%`);
    const { data: products, error } = await query;
    if (error) throw error;
    return NextResponse.json({ products });
  } catch (error) {
    return serverError(error, 'Product list failed');
  }
}
