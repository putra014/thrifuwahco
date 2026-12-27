import path from 'node:path';
import { NextResponse } from 'next/server';
import { getProductImage, imageContentTypes } from '../../../lib/server/images';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(_request, { params }) {
  const { filename } = await params;
  if (!/^[0-9a-f-]{36}\.(jpg|png|webp)$/i.test(filename)) return new NextResponse(null, { status: 404 });
  try {
    const image = await getProductImage(filename);
    if (!image) return new NextResponse(null, { status: 404 });
    return new NextResponse(new Uint8Array(image), {
      headers: {
        'Content-Type': imageContentTypes[path.extname(filename).toLowerCase()],
        'Cache-Control': 'public, max-age=31536000, immutable',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (error) {
    console.error('Failed to read product image:', error?.code || error?.message);
    return NextResponse.json({ error: 'Penyimpanan gambar belum tersedia.' }, { status: 503 });
  }
}
