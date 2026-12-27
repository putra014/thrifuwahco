import { NextResponse } from 'next/server';
import { createClient } from '../../../utils/supabase/server';

export async function GET(request) {
  const url = new URL(request.url);
  const code = url.searchParams.get('code');
  const requestedPath = url.searchParams.get('next') || '/katalog';
  const nextPath = requestedPath.startsWith('/') && !requestedPath.startsWith('//') && !requestedPath.includes('\\')
    ? requestedPath
    : '/katalog';

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(nextPath, url.origin));
  }

  return NextResponse.redirect(new URL('/masuk?error=oauth', url.origin));
}