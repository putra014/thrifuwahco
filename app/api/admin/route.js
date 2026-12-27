import { NextResponse } from 'next/server';
import { getDbPool } from '../../../lib/server/db';
import { getSession } from '../../../lib/server/session';
import { jsonError, serverError } from '../../../lib/server/responses';
import { DEMO_MODE, getDemoAdminData } from '../../../lib/server/demo';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const session = await getSession();
  if (!session.user) return jsonError('Silakan masuk terlebih dahulu.', 401);
  if (session.user.role !== 'admin') return jsonError('Akses admin diperlukan.', 403);
  if (DEMO_MODE) {
    return NextResponse.json({ ...getDemoAdminData(), whatsapp: process.env.WHATSAPP_NUMBER || '6282249085969' });
  }
  try {
    const pool = await getDbPool();
    const [products] = await pool.query('SELECT * FROM products ORDER BY created_at DESC');
    const [members] = await pool.query('SELECT id,name,email,role,created_at FROM users ORDER BY created_at DESC');
    const [orders] = await pool.query(`
      SELECT o.*, u.name AS member_name, u.email AS member_email, p.name AS product_name
      FROM orders o JOIN users u ON u.id=o.user_id JOIN products p ON p.id=o.product_id
      ORDER BY o.created_at DESC
    `);
    return NextResponse.json({ products, members, orders, whatsapp: process.env.WHATSAPP_NUMBER || '6282249085969' });
  } catch (error) {
    return serverError(error, 'Admin dashboard failed');
  }
}
