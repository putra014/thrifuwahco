import { NextResponse } from 'next/server';
import { createClient } from '../../../../utils/supabase/server';
import { serverError } from '../../../../lib/server/responses';

export const dynamic = 'force-dynamic';

export async function POST(request) {
  try {
    const body = await request.json();
    const name = String(body.name || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    if (!name || name.length > 100 || !/^\S+@\S+\.\S+$/.test(email) || email.length > 150 || password.length < 6) {
      return NextResponse.json({ error: 'Isi nama dan email yang valid; password minimal 6 karakter.' }, { status: 400 });
    }
    const supabase = await createClient();
    const { error } = await supabase.auth.signUp({ email, password, options: { data: { name } } });
    if (error) {
      const duplicate = /already registered|already exists/i.test(error.message);
      return NextResponse.json({ error: duplicate ? 'Email sudah terdaftar.' : error.message }, { status: duplicate ? 409 : 400 });
    }
    return NextResponse.json({ message: 'Pendaftaran berhasil. Periksa email jika konfirmasi akun diaktifkan.' }, { status: 201 });
  } catch (error) {
    if (error instanceof SyntaxError) return NextResponse.json({ error: 'Data pendaftaran tidak valid.' }, { status: 400 });
    return serverError(error, 'Supabase registration failed');
  }
}
