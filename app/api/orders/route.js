import { NextResponse } from 'next/server';
import { getDbPool } from '../../../lib/server/db';
import { getSession } from '../../../lib/server/session';
import { jsonError, serverError } from '../../../lib/server/responses';
import { createDemoOrder, DEMO_MODE, getDemoMemberOrders } from '../../../lib/server/demo';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const session = await getSession();
  if (!session.user) return jsonError('Silakan masuk terlebih dahulu.', 401);
  if (DEMO_MODE) return NextResponse.json({ orders: getDemoMemberOrders(session.user.id) });
  try {
    const [orders] = await (await getDbPool()).query(`
      SELECT o.*, p.name AS product_name, p.image
      FROM orders o JOIN products p ON p.id=o.product_id
      WHERE o.user_id=? ORDER BY o.created_at DESC
    `, [session.user.id]);
    return NextResponse.json({ orders });
  } catch (error) {
    return serverError(error, 'Order history failed');
  }
}

export async function POST(request) {
  const session = await getSession();
  if (!session.user) return jsonError('Silakan masuk terlebih dahulu.', 401);
  let connection;
  try {
    const body = await request.json();
    const productId = Number.parseInt(body.product_id, 10);
    const customerName = String(body.customer_name || session.user.name).trim().slice(0, 100);
    const phone = String(body.phone || '').trim().slice(0, 30);
    const address = String(body.address || '').trim();
    if (!Number.isInteger(productId) || productId < 1 || !customerName || !phone || !address) {
      return jsonError('Lengkapi data pemesanan dengan benar.', 400);
    }
    const allowedMethods = ['COD', 'M-BANKING', 'QRIS'];
    const requestedMethod = String(body.payment_method || '').toUpperCase();
    const paymentMethod = allowedMethods.includes(requestedMethod) ? requestedMethod : 'COD';
    if (DEMO_MODE) {
      const order = createDemoOrder({
        user: session.user,
        productId,
        customerName,
        phone,
        address,
        note: String(body.note || '').slice(0, 1000),
        paymentMethod,
      });
      if (!order) return jsonError('Produk sudah tidak tersedia.', 409);
      return NextResponse.json({ orderCode: order.order_code }, { status: 201 });
    }
    connection = await (await getDbPool()).getConnection();
    await connection.beginTransaction();
    const [rows] = await connection.query('SELECT id,price,stock FROM products WHERE id=? FOR UPDATE', [productId]);
    if (!rows.length || rows[0].stock < 1) {
      await connection.rollback();
      return jsonError('Produk sudah tidak tersedia.', 409);
    }
    const product = rows[0];
    const orderCode = `UW-${Date.now().toString().slice(-8)}`;
    await connection.query(`INSERT INTO orders
      (order_code,user_id,product_id,quantity,total,payment_method,payment_status,customer_name,phone,address,note,status)
      VALUES (?, ?, ?, 1, ?, ?, ?, ?, ?, ?, ?, 'pending')`, [
      orderCode, session.user.id, product.id, product.price, paymentMethod,
      paymentMethod === 'COD' ? 'pending' : 'demo_paid', customerName, phone, address, String(body.note || '').slice(0, 1000),
    ]);
    await connection.query('UPDATE products SET stock=stock-1 WHERE id=?', [product.id]);
    await connection.commit();
    return NextResponse.json({ orderCode }, { status: 201 });
  } catch (error) {
    if (connection) await connection.rollback();
    if (error instanceof SyntaxError) return jsonError('Data pesanan tidak valid.', 400);
    return serverError(error, 'Order creation failed');
  } finally {
    connection?.release();
  }
}
