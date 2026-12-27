import { NextResponse } from 'next/server';
import { createClient } from '../../../../utils/supabase/server';
import { serverError } from '../../../../lib/server/responses';

export const dynamic = 'force-dynamic';

export async function POST() {
  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    return NextResponse.json({ message: 'Berhasil keluar.' });
  } catch (error) {
    return serverError(error, 'Supabase logout failed');
  }
}
