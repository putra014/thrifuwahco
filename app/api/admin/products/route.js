import { NextResponse } from 'next/server';
import { getDbPool } from '../../../../lib/server/db';
import { getSession } from '../../../../lib/server/session';
import { saveProductImage, detectImageType } from '../../../../lib/server/images';
import { jsonError, serverError } from '../../../../lib/server/responses';
import { createDemoProduct, DEMO_MODE } from '../../../../lib/server/demo';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const maxImageBytes = 5 * 1024 * 1024;

export async function POST(request) {
  const session = await getSession();
  if (!session.user) return jsonError('Silakan masuk terlebih dahulu.', 401);
  if (session.user.role !== 'admin') return jsonError('Akses admin diperlukan.', 403);
  try {
    const form = await request.formData();
    const name = String(form.get('name') || '').trim();
    const category = String(form.get('category') || '').trim();
    const price = Number(form.get('price'));
    const stock = Number.parseInt(String(form.get('stock') || '0'), 10);
    if (!name || name.length > 150 || !category || category.length > 100 || !Number.isFinite(price) || price < 0 || !Number.isInteger(stock) || stock < 0) {
      return jsonError('Nama, kategori, harga, dan stok harus valid.', 400);
    }
    let image = null;
    const file = form.get('image');
    if (file && typeof file.arrayBuffer === 'function' && file.size > 0) {
      if (file.size > maxImageBytes) return jsonError('Ukuran gambar maksimal 5 MB.', 413);
      const buffer = Buffer.from(await file.arrayBuffer());
      const detectedType = detectImageType(buffer);
      if (!detectedType || detectedType !== file.type) return jsonError('File harus gambar JPEG, PNG, atau WebP yang valid.', 400);
      image = await saveProductImage(buffer, detectedType);
    }
    if (DEMO_MODE) {
      const product = createDemoProduct({
        name, category, price, size: String(form.get('size') || '').slice(0, 50) || null,
        condition_text: String(form.get('condition_text') || '').slice(0, 100) || null,
        description: String(form.get('description') || '') || null, image, stock,
      });
      return NextResponse.json({ id: product.id }, { status: 201 });
    }
    const [result] = await (await getDbPool()).query(`
      INSERT INTO products (name,category,price,size,condition_text,description,image,stock)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `, [name, category, price, String(form.get('size') || '').slice(0, 50) || null,
      String(form.get('condition_text') || '').slice(0, 100) || null,
      String(form.get('description') || '') || null, image, stock]);
    return NextResponse.json({ id: result.insertId }, { status: 201 });
  } catch (error) {
    if (error instanceof TypeError) return jsonError('Data formulir tidak valid.', 400);
    return serverError(error, 'Product creation failed');
  }
}
