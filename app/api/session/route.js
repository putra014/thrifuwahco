import { NextResponse } from 'next/server';
import { getSession } from '../../../lib/server/session';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const session = await getSession();
  return NextResponse.json({
    user: session.user || null,
    whatsapp: process.env.WHATSAPP_NUMBER || '6282249085969',
    demoMode: process.env.DEMO_MODE !== 'false',
  });
}
