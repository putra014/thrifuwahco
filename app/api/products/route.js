import { NextResponse } from 'next/server';
import { DEMO_MODE, getDemoProducts } from '../../../lib/server/demo';
import { getDbPool } from '../../../lib/server/db';
import { serverError } from '../../../lib/server/responses';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request) {
  try {
    const params = new URL(request.url).searchParams;
    const category = (params.get('category') || 'Semua').trim();
    const search = (params.get('search') || '').trim();
    if (DEMO_MODE) {
      return NextResponse.json({ products: getDemoProducts({ category, search, all: params.get('all') === '1' }) });
    }
    const conditions = [];
    const values = [];
    if (params.get('all') !== '1') conditions.push('stock > 0');
    if (category !== 'Semua') { conditions.push('category = ?'); values.push(category); }
    if (search) { conditions.push('(name LIKE ? OR description LIKE ?)'); values.push(`%${search}%`, `%${search}%`); }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const [products] = await (await getDbPool()).query(`SELECT * FROM products ${where} ORDER BY created_at DESC`, values);
    return NextResponse.json({ products });
  } catch (error) {
    return serverError(error, 'Product list failed');
  }
}
