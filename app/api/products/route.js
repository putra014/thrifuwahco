import { NextResponse } from 'next/server';
import { getCachedProducts } from '../../../lib/server/product-cache';
import { serverError } from '../../../lib/server/responses';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  try {
    const params = new URL(request.url).searchParams;
    const category = (params.get('category') || 'Semua').trim();
    const search = (params.get('search') || '').trim();
    const safeSearch = search.replace(/[^\p{L}\p{N}\s_-]/gu, '').trim();
    const products = await getCachedProducts(category, safeSearch, params.get('all') === '1');
    return NextResponse.json({ products }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    return serverError(error, 'Product list failed');
  }
}
