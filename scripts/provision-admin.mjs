import nextEnv from '@next/env';
import { createClient } from '@supabase/supabase-js';

const { loadEnvConfig } = nextEnv;
loadEnvConfig(process.cwd());

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const adminEmail = (process.env.ADMIN_EMAIL || 'mohdwahyudiakbarr@gmail.com').trim().toLowerCase();
const adminPassword = process.env.ADMIN_PASSWORD;

if (!serviceRoleKey && !adminPassword) {
  console.log('Admin provisioning skipped: deployment admin secrets are not configured.');
  process.exit(0);
}

if (!supabaseUrl || !serviceRoleKey || !adminPassword) {
  throw new Error('Admin provisioning requires NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, and ADMIN_PASSWORD.');
}

if (adminPassword.length < 12) {
  throw new Error('ADMIN_PASSWORD must be at least 12 characters. Choose a strong, unique deployment secret.');
}

if (!/^\S+@\S+\.\S+$/.test(adminEmail)) {
  throw new Error('ADMIN_EMAIL must be a valid email address.');
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: {
    autoRefreshToken: false,
    detectSessionInUrl: false,
    persistSession: false,
  },
});

async function findUserByEmail(email) {
  for (let page = 1; page <= 100; page += 1) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw error;
    const user = data.users.find((candidate) => candidate.email?.toLowerCase() === email);
    if (user) return user;
    if (data.users.length < 1000) return null;
  }
  throw new Error('Stopped looking for the admin account after 100,000 users.');
}

let adminUser = await findUserByEmail(adminEmail);
if (!adminUser) {
  const { data, error } = await supabase.auth.admin.createUser({
    email: adminEmail,
    password: adminPassword,
    email_confirm: true,
    user_metadata: { name: 'Store Admin' },
  });
  if (error) throw error;
  adminUser = data.user;
  console.log(`Created the deployment admin account: ${adminEmail}`);
} else {
  const { data, error } = await supabase.auth.admin.updateUserById(adminUser.id, {
    password: adminPassword,
    email_confirm: true,
  });
  if (error) throw error;
  adminUser = data.user;
  console.log(`Updated the deployment admin credentials from server-side secrets: ${adminEmail}`);
}

const { error: profileError } = await supabase.from('profiles').upsert({
  id: adminUser.id,
  name: adminUser.user_metadata?.name || 'Store Admin',
  email: adminEmail,
  role: 'admin',
}, { onConflict: 'id' });
if (profileError) throw profileError;

const { error: adminError } = await supabase.from('admin_accounts').upsert({
  user_id: adminUser.id,
  email: adminEmail,
}, { onConflict: 'user_id' });
if (adminError) throw adminError;

console.log(`Deployment admin is ready: ${adminEmail}`);
