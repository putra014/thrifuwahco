import { NextResponse } from 'next/server';
import { getDbPool } from '../../../../../../lib/server/db';
import { getSession } from '../../../../../../lib/server/session';
import { jsonError, serverError } from '../../../../../../lib/server/responses';
import { DEMO_MODE, updateDemoOrderStatus } from '../../../../../../lib/server/demo';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const allowedStatuses = ['pending', 'confirmed', 'completed', 'cancelled'];

export async function PATCH(request, { params }) {
  const session = await getSession();
  if (!session.user) return jsonError('Silakan masuk terlebih dahulu.', 401);
  if (session.user.role !== 'admin') return jsonError('Akses admin diperlukan.', 403);
  let connection;
  try {
    const body = await request.json();
    if (!allowedStatuses.includes(body.status)) return jsonError('Status pesanan tidak valid.', 400);
    const { id } = await params;
    if (DEMO_MODE) {
      const result = updateDemoOrderStatus(id, body.status);
      if (result === 'missing') return jsonError('Pesanan tidak ditemukan.', 404);
      if (result === 'no-stock') return jsonError('Stok tidak cukup untuk mengaktifkan kembali pesanan.', 409);
      return NextResponse.json({ message: 'Status pesanan demo diperbarui.' });
    }
    connection = await (await getDbPool()).getConnection();
    await connection.beginTransaction();
    const [rows] = await connection.query('SELECT product_id,status FROM orders WHERE id=? FOR UPDATE', [id]);
    if (!rows.length) {
      await connection.rollback();
      return jsonError('Pesanan tidak ditemukan.', 404);
    }
    const order = rows[0];
    if (body.status === 'cancelled' && order.status !== 'cancelled') {
      await connection.query('UPDATE products SET stock=stock+1 WHERE id=?', [order.product_id]);
      await connection.query("UPDATE orders SET status='cancelled',payment_status='refunded' WHERE id=?", [id]);
    } else if (body.status !== 'cancelled' && order.status === 'cancelled') {
      const [stock] = await connection.query('SELECT stock FROM products WHERE id=? FOR UPDATE', [order.product_id]);
      if (!stock.length || stock[0].stock < 1) {
        await connection.rollback();
        return jsonError('Stok tidak cukup untuk mengaktifkan kembali pesanan.', 409);
      }
      await connection.query('UPDATE products SET stock=stock-1 WHERE id=?', [order.product_id]);
      await connection.query('UPDATE orders SET status=?,payment_status=\'pending\' WHERE id=?', [body.status, id]);
    } else {
      await connection.query('UPDATE orders SET status=? WHERE id=?', [body.status, id]);
    }
    await connection.commit();
    return NextResponse.json({ message: 'Status pesanan diperbarui.' });
  } catch (error) {
    if (connection) await connection.rollback();
    if (error instanceof SyntaxError) return jsonError('Data status tidak valid.', 400);
    return serverError(error, 'Order status update failed');
  } finally {
    connection?.release();
  }
}
