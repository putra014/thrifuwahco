import { NextResponse } from 'next/server';
import { getSupabaseContext } from '../../../lib/server/supabase-auth';
import { serverError } from '../../../lib/server/responses';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const { profile } = await getSupabaseContext();
    return NextResponse.json({ user: profile, whatsapp: process.env.WHATSAPP_NUMBER || '6282249085969', demoMode: false });
  } catch (error) {
    return serverError(error, 'Supabase session lookup failed');
  }
}
