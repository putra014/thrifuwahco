import { NextResponse } from 'next/server';
import { getDbPool } from '../../../lib/server/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await getDbPool();
    return NextResponse.json({ status: 'ok', database: true });
  } catch (error) {
    console.error('Health check database unavailable:', error?.code || error?.message);
    return NextResponse.json({ status: 'ok', database: false }, { status: 503 });
  }
}
