import { createClient } from './utils/supabase/middleware';

export async function proxy(request) {
  const session = createClient(request);

  if (session.supabase) {
    // Refresh the Supabase session when necessary; this app's existing auth remains unchanged.
    await session.supabase.auth.getClaims();
  }

  return session.response;
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};