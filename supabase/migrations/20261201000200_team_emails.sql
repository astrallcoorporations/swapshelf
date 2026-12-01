-- Team members: a Google account whose verified email is on this list becomes an admin
-- automatically. Only Google counts, because Google proves the person owns the address.
-- (An email and password sign-up can claim any address when "Confirm email" is off.)
create table if not exists public.team_emails (email text primary key);
alter table public.team_emails enable row level security;   -- no policies: unreachable from the API

create or replace function public.claim_team() returns boolean
language plpgsql security definer set search_path = public as $$
declare em text; prov text; conf boolean;
begin
  if auth.uid() is null then return false; end if;
  select u.email, u.raw_app_meta_data ->> 'provider', (u.email_confirmed_at is not null)
    into em, prov, conf from auth.users u where u.id = auth.uid();
  if prov = 'google' and conf and exists (select 1 from public.team_emails t where lower(t.email) = lower(em)) then
    insert into public.admins (user_id) values (auth.uid()) on conflict do nothing;
    return true;
  end if;
  return false;
end $$;
revoke all on function public.claim_team() from public, anon;
grant execute on function public.claim_team() to authenticated;
