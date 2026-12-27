import { unstable_cache, revalidateTag } from 'next/cache';
import { createClient } from '@supabase/supabase-js';

const getCachedProductRows = unstable_cache(
  async (category, search, includeOutOfStock) => {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    if (!supabaseUrl || !supabaseKey) {
      throw new Error('Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.');
    }

    const supabase = createClient(supabaseUrl, supabaseKey, {
      auth: {
        autoRefreshToken: false,
        detectSessionInUrl: false,
        persistSession: false,
      },
    });
    let query = supabase.from('products').select('*').order('created_at', { ascending: false });
    if (!includeOutOfStock) query = query.gt('stock', 0);
    if (category !== 'Semua') query = query.eq('category', category);
    if (search) query = query.or(`name.ilike.%${search}%,description.ilike.%${search}%`);

    const { data, error } = await query;
    if (error) throw error;
    return data || [];
  },
  ['public-product-list-v1'],
  { tags: ['products'], revalidate: 3600 },
);

export function getCachedProducts(category, search, includeOutOfStock = false) {
  return getCachedProductRows(category, search, includeOutOfStock);
}

export function invalidateProductCache() {
  revalidateTag('products', { expire: 0 });
}
