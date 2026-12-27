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
    const [{ data: profile, error: profileError }, { data: adminAccount, error: adminError }] = await Promise.all([
      supabase.from('profiles').select('id,name,email').eq('id', data.user.id).maybeSingle(),
      supabase.from('admin_accounts').select('user_id').eq('user_id', data.user.id).maybeSingle(),
    ]);
    if (profileError) throw profileError;
    if (adminError) throw adminError;
    return NextResponse.json({
      user: {
        ...(profile || {}),
        id: data.user.id,
        name: profile?.name || data.user.user_metadata?.name || data.user.email?.split('@')[0] || 'Anggota',
        email: profile?.email || data.user.email,
        role: adminAccount ? 'admin' : 'member',
      },
    });
  } catch (error) {
    if (error instanceof SyntaxError) return NextResponse.json({ error: 'Data login tidak valid.' }, { status: 400 });
    return serverError(error, 'Supabase login failed');
  }
}
