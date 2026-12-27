import { createClient } from '../../utils/supabase/server';

export async function getSupabaseContext() {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user) return { supabase, user: null, profile: null };

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('id, name, email, role, created_at')
    .eq('id', user.id)
    .maybeSingle();

  if (profileError) throw profileError;

  return {
    supabase,
    user,
    profile: profile || {
      id: user.id,
      name: user.user_metadata?.name || user.email?.split('@')[0] || 'Anggota',
      email: user.email,
      role: 'member',
    },
  };
}

export async function getSupabaseAdminContext() {
  const context = await getSupabaseContext();
  if (!context.user) return { ...context, isAdmin: false };
  return { ...context, isAdmin: context.profile?.role === 'admin' };
}
