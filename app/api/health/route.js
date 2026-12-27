import { NextResponse } from 'next/server';
import { createClient } from '../../../utils/supabase/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const supabase = await createClient();
    const { error } = await supabase.from('products').select('id').limit(1);
    if (error) throw error;
    return NextResponse.json({ status: 'ok', mode: 'supabase', database: true });
  } catch (error) {
    console.error('Health check Supabase unavailable:', error?.code || error?.message);
    return NextResponse.json({ status: 'unavailable', mode: 'supabase', database: false }, { status: 503 });
  }
}
