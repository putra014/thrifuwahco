import bcrypt from 'bcryptjs';
import { NextResponse } from 'next/server';
import { getDbPool } from '../../../../lib/server/db';
import { serverError } from '../../../../lib/server/responses';
import { DEMO_MODE, registerDemoMember } from '../../../../lib/server/demo';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request) {
  try {
    const body = await request.json();
    const name = String(body.name || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    if (!name || name.length > 100 || !email || email.length > 150 || password.length < 6) {
      return NextResponse.json({ error: 'Isi nama dan email yang valid; password minimal 6 karakter.' }, { status: 400 });
    }
    if (DEMO_MODE) {
      const user = registerDemoMember({ name, email, password });
      if (!user) return NextResponse.json({ error: 'Email sudah terdaftar.' }, { status: 409 });
      return NextResponse.json({ message: 'Pendaftaran demo berhasil. Silakan masuk.' }, { status: 201 });
    }
    const hash = await bcrypt.hash(password, 12);
    await (await getDbPool()).query('INSERT INTO users (name,email,password,role) VALUES (?, ?, ?, ?)', [name, email, hash, 'member']);
    return NextResponse.json({ message: 'Pendaftaran berhasil.' }, { status: 201 });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') return NextResponse.json({ error: 'Email sudah terdaftar.' }, { status: 409 });
    if (error instanceof SyntaxError) return NextResponse.json({ error: 'Data pendaftaran tidak valid.' }, { status: 400 });
    return serverError(error, 'Registration failed');
  }
}
