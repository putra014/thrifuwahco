import { NextResponse } from 'next/server';
import { getDbPool } from '../../../../../lib/server/db';
import { getSession } from '../../../../../lib/server/session';
import { jsonError, serverError } from '../../../../../lib/server/responses';
import { deleteDemoProduct, DEMO_MODE } from '../../../../../lib/server/demo';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function DELETE(_request, { params }) {
  const session = await getSession();
  if (!session.user) return jsonError('Silakan masuk terlebih dahulu.', 401);
  if (session.user.role !== 'admin') return jsonError('Akses admin diperlukan.', 403);
  if (DEMO_MODE) {
    const { id } = await params;
    const result = deleteDemoProduct(id);
    if (result === 'missing') return jsonError('Produk tidak ditemukan.', 404);
    if (result === 'referenced') return jsonError('Produk memiliki riwayat pesanan dan tidak dapat dihapus.', 409);
    return NextResponse.json({ message: 'Produk dihapus.' });
  }
  try {
    const { id } = await params;
    const [result] = await (await getDbPool()).query('DELETE FROM products WHERE id=?', [id]);
    if (!result.affectedRows) return jsonError('Produk tidak ditemukan.', 404);
    return NextResponse.json({ message: 'Produk dihapus.' });
  } catch (error) {
    if (error.code === 'ER_ROW_IS_REFERENCED_2') return jsonError('Produk memiliki riwayat pesanan dan tidak dapat dihapus.', 409);
    return serverError(error, 'Product deletion failed');
  }
}
