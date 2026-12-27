import bcrypt from 'bcryptjs';
import { NextResponse } from 'next/server';
import { getDbPool } from '../../../../lib/server/db';
import { getSession } from '../../../../lib/server/session';
import { authenticateDemoUser, DEMO_MODE } from '../../../../lib/server/demo';
import { serverError } from '../../../../lib/server/responses';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request) {
  try {
    const body = await request.json();
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    if (DEMO_MODE) {
      const user = authenticateDemoUser(email, password);
      if (!user) return NextResponse.json({ error: 'Email atau password salah. Gunakan akun demo yang tersedia.' }, { status: 401 });
      const session = await getSession();
      session.user = user;
      await session.save();
      return NextResponse.json({ user });
    }
    const [rows] = await (await getDbPool()).query('SELECT id,name,email,password,role FROM users WHERE email = ?', [email]);
    if (!rows.length || !(await bcrypt.compare(password, rows[0].password))) {
      return NextResponse.json({ error: 'Email atau password salah.' }, { status: 401 });
    }
    const session = await getSession();
    session.user = { id: rows[0].id, name: rows[0].name, email: rows[0].email, role: rows[0].role };
    await session.save();
    return NextResponse.json({ user: session.user });
  } catch (error) {
    if (error instanceof SyntaxError) return NextResponse.json({ error: 'Data login tidak valid.' }, { status: 400 });
    return serverError(error, 'Login failed');
  }
}
