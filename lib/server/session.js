import { getIronSession } from 'iron-session';
import { cookies } from 'next/headers';

const sessionSecret = process.env.SESSION_SECRET || 'uwahco-local-session-secret-change-me';
if (sessionSecret.length < 32) throw new Error('SESSION_SECRET must contain at least 32 characters.');

const sessionOptions = {
  cookieName: 'uwahco.sid',
  password: sessionSecret,
  cookieOptions: {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.COOKIE_SAME_SITE || 'lax',
    maxAge: 60 * 60 * 24 * 7,
    path: '/',
  },
};

export async function getSession() {
  return getIronSession(await cookies(), sessionOptions);
}
