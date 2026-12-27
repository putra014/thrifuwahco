-- Run this in Supabase SQL Editor after the account has been created
-- and email verification is complete.

do $$
declare
  promoted_count integer;
begin
  update public.profiles
  set role = 'admin'
  where lower(email) = lower('mohdwahyudiakbarr@gmail.com');

  get diagnostics promoted_count = row_count;

  if promoted_count = 0 then
    raise exception 'Admin account not found. Register and verify mohdwahyudiakbarr@gmail.com first.';
  end if;
end;
$$;
