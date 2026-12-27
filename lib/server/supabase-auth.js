import { createClient } from '../../utils/supabase/server';

export async function getSupabaseContext() {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user) return { supabase, user: null, profile: null };

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('id, name, email, created_at')
    .eq('id', user.id)
    .maybeSingle();

  if (profileError) throw profileError;

  const { data: adminAccount, error: adminError } = await supabase
    .from('admin_accounts')
    .select('user_id')
    .eq('user_id', user.id)
    .maybeSingle();

  if (adminError) throw adminError;

  const role = adminAccount ? 'admin' : 'member';

  return {
    supabase,
    user,
    profile: {
      ...(profile || {}),
      id: user.id,
      name: profile?.name || user.user_metadata?.name || user.email?.split('@')[0] || 'Anggota',
      email: profile?.email || user.email,
      role,
    },
  };
}

export async function getSupabaseAdminContext() {
  const context = await getSupabaseContext();
  if (!context.user) return { ...context, isAdmin: false };
  return { ...context, isAdmin: context.profile?.role === 'admin' };
}
