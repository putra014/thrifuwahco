import { NextResponse } from 'next/server';
import { createClient } from '../../../../utils/supabase/server';
import { serverError } from '../../../../lib/server/responses';

export const dynamic = 'force-dynamic';

export async function POST(request) {
  try {
    const body = await request.json();
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    if (!email || !password) return NextResponse.json({ error: 'Masukkan email dan password.' }, { status: 400 });
    const supabase = await createClient();
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      const message = /email not confirmed/i.test(error.message)
        ? 'Konfirmasi email terlebih dahulu sebelum masuk.'
        : 'Email atau password salah.';
      return NextResponse.json({ error: message }, { status: 401 });
    }
    const { data: profile } = await supabase.from('profiles').select('id,name,email,role').eq('id', data.user.id).maybeSingle();
    return NextResponse.json({
      user: profile || { id: data.user.id, name: data.user.user_metadata?.name || data.user.email?.split('@')[0] || 'Anggota', email: data.user.email, role: 'member' },
    });
  } catch (error) {
    if (error instanceof SyntaxError) return NextResponse.json({ error: 'Data login tidak valid.' }, { status: 400 });
    return serverError(error, 'Supabase login failed');
  }
}
