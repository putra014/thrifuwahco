-- Run after the Supabase Auth account exists and email verification is complete.
-- Admin authorization uses admin_accounts; profiles.role is kept in sync for display.

do $$
declare
  promoted_count integer;
begin
  insert into public.admin_accounts (user_id, email)
  select id, email
  from auth.users
  where lower(email) = lower('mohdwayudiakbarr@gmail.com')
  on conflict (user_id) do update set email = excluded.email;

  get diagnostics promoted_count = row_count;

  if promoted_count = 0 then
    raise exception 'Admin account not found. Register and verify mohdwayudiakbarr@gmail.com first.';
  end if;

  update public.profiles
  set role = 'admin'
  where lower(email) = lower('mohdwayudiakbarr@gmail.com');
end;
$$;
