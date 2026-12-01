-- SwapShelf backend: tables, row-level security and guard triggers.
-- Documents live in jsonb so the app's data shapes stay flexible. Generated columns
-- expose the few fields that the security rules need.

create extension if not exists pgcrypto with schema extensions;

-- ---------------------------------------------------------------- admins
create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.admins enable row level security;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid())
$$;

-- ---------------------------------------------------------------- tables
create table if not exists public.accounts (
  id text primary key,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.listings (
  id text primary key,
  data jsonb not null,
  seller_id text generated always as (data ->> 'sellerId') stored,
  buyer_id  text generated always as (data ->> 'buyerId') stored,
  status    text generated always as (data ->> 'status') stored,
  school    text generated always as (data ->> 'school') stored,
  created_at timestamptz not null default now()
);
create index if not exists listings_status_idx on public.listings (status);
create index if not exists listings_seller_idx on public.listings (seller_id);
create index if not exists listings_buyer_idx on public.listings (buyer_id);

create table if not exists public.wanted (
  id text primary key,
  data jsonb not null,
  user_id text generated always as (data ->> 'userId') stored,
  created_at timestamptz not null default now()
);

create table if not exists public.surveys (
  id text primary key,
  data jsonb not null,
  created_at timestamptz not null default now()
);

create table if not exists public.settings (
  id text primary key,
  data jsonb not null default '{}'::jsonb
);

create table if not exists public.app_secrets (
  key text primary key,
  value text not null
);

alter table public.accounts enable row level security;
alter table public.listings enable row level security;
alter table public.wanted enable row level security;
alter table public.surveys enable row level security;
alter table public.settings enable row level security;
alter table public.app_secrets enable row level security;  -- no policies: unreachable from the API

-- ---------------------------------------------------------------- helpers
create or replace function public.is_verified(uid text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.accounts where id = uid and data ->> 'verified' = 'verified')
$$;

create or replace function public.changed_keys(a jsonb, b jsonb) returns text[]
language sql immutable as $$
  select coalesce(array_agg(k), '{}'::text[]) from (
    select k from jsonb_object_keys(coalesce(a, '{}'::jsonb)) k
    union
    select k from jsonb_object_keys(coalesce(b, '{}'::jsonb)) k
  ) s where (a -> k) is distinct from (b -> k)
$$;

-- ---------------------------------------------------------------- accounts
create policy accounts_select on public.accounts for select to authenticated
  using (id = auth.uid()::text or public.is_admin());
create policy accounts_insert on public.accounts for insert to authenticated
  with check (id = auth.uid()::text);
create policy accounts_update on public.accounts for update to authenticated
  using (id = auth.uid()::text or public.is_admin())
  with check (id = auth.uid()::text or public.is_admin());
create policy accounts_delete on public.accounts for delete to authenticated
  using (public.is_admin());

create or replace function public.accounts_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare v text; em text; prov text; conf boolean; dom text;
begin
  if public.is_admin() then
    if tg_op = 'INSERT' then
      select u.email, u.raw_app_meta_data ->> 'provider' into em, prov from auth.users u where u.id = auth.uid();
      new.data := new.data || jsonb_build_object('verified', coalesce(new.data ->> 'verified', 'verified'), 'email', em, 'provider', prov);
    end if;
    return new;
  end if;
  if tg_op = 'INSERT' then
    v := 'pending';
    select u.email, u.raw_app_meta_data ->> 'provider', (u.email_confirmed_at is not null)
      into em, prov, conf from auth.users u where u.id = auth.uid();
    select ltrim(s.data -> 'domains' ->> (new.data ->> 'school'), '@') into dom
      from public.settings s where s.id = 'admin';
    -- A Google-verified school email is proof enough: verify it automatically.
    if prov = 'google' and conf and coalesce(dom, '') <> ''
       and right(lower(em), length(dom) + 1) = '@' || lower(dom) then
      v := 'verified';
    end if;
    new.data := (new.data - 'role') || jsonb_build_object('verified', v, 'email', em, 'provider', prov);
  else
    if (new.data ->> 'idValue') is distinct from (old.data ->> 'idValue')
       or (new.data ->> 'school') is distinct from (old.data ->> 'school') then
      v := 'pending';
    else
      v := coalesce(old.data ->> 'verified', 'pending');
    end if;
    new.data := jsonb_set(new.data - 'role', '{verified}', to_jsonb(v))
                || jsonb_build_object('email', old.data -> 'email', 'provider', old.data -> 'provider');
  end if;
  return new;
end $$;
create trigger accounts_guard_trg before insert or update on public.accounts
  for each row execute function public.accounts_guard();

-- ---------------------------------------------------------------- listings
create policy listings_select on public.listings for select to anon, authenticated
  using (status = 'live' or public.is_admin()
         or seller_id = auth.uid()::text or buyer_id = auth.uid()::text);
create policy listings_insert on public.listings for insert to authenticated
  with check (public.is_admin()
              or (seller_id = auth.uid()::text and status in ('live', 'review')
                  and public.is_verified(auth.uid()::text)));
create policy listings_update on public.listings for update to authenticated
  using (public.is_admin() or seller_id = auth.uid()::text or buyer_id = auth.uid()::text or status = 'live')
  with check (true);
create policy listings_delete on public.listings for delete to authenticated
  using (public.is_admin()
         or (seller_id = auth.uid()::text and status in ('live', 'review', 'rejected')));

-- Anti-spam: one new listing per cooldown window, plus a daily cap. Both live in settings.public
-- (listCooldownSec, listMaxPerDay) so the team can change them without touching code.
create or replace function public.listings_rate_limit() returns trigger
language plpgsql security definer set search_path = public as $$
declare cool int := 60; per_day int := 20; last_at timestamptz; n int; who text := new.data ->> 'sellerId';
begin
  -- Admins, the SQL editor and the service role (no signed-in user), and SwapShelf's own stock are exempt.
  if auth.uid() is null or public.is_admin() or who = 'swapshelf' then return new; end if;
  select coalesce((s.data ->> 'listCooldownSec')::int, 60), coalesce((s.data ->> 'listMaxPerDay')::int, 20)
    into cool, per_day from public.settings s where s.id = 'public';
  cool := coalesce(cool, 60); per_day := coalesce(per_day, 20);
  select max(created_at) into last_at from public.listings where seller_id = who;
  if last_at is not null and now() - last_at < make_interval(secs => cool) then
    raise exception 'Please wait % seconds before listing another item.',
      ceil(extract(epoch from (last_at + make_interval(secs => cool) - now())))::int;
  end if;
  select count(*) into n from public.listings where seller_id = who and created_at > now() - interval '1 day';
  if n >= per_day then raise exception 'You have reached today''s limit of % listings.', per_day; end if;
  return new;
end $$;
create trigger listings_rate_limit_trg before insert on public.listings
  for each row execute function public.listings_rate_limit();

create or replace function public.listings_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  uid text := auth.uid()::text;
  o jsonb := old.data;
  n jsonb := new.data;
  ch text[];
  os text := o ->> 'status';
  ns text := n ->> 'status';
  buyer_keys constant text[] := array['status','buyerId','buyerName','slot','buyerNote','bundleId','feeShare','reqAt'];
begin
  if public.is_admin() then return new; end if;
  if uid is null then raise exception 'Sign in to do that.'; end if;
  ch := public.changed_keys(o, n);

  if ch && array['sellerId','sellerName','sellerCls','school','created','retail','cat','cond','title','cls','photos','sample','featured','featuredFree','reviewReasons','rejectReason','adjust','collected','handedAt','paidAt','id'] then
    raise exception 'Those listing fields are locked.';
  end if;

  -- seller edits their own live listing (price, discount, note)
  if o ->> 'sellerId' = uid and os = 'live' and ns = 'live' then
    if not (ch <@ array['disc','price','note']) then raise exception 'Not allowed.'; end if;
    if (n ->> 'price')::numeric < 1 or (n ->> 'price')::numeric > (o ->> 'retail')::numeric then
      raise exception 'That price is out of range.';
    end if;
    return new;
  end if;

  -- buyer reserves a live item
  if os = 'live' and ns in ('requested', 'confirmed') then
    if o ->> 'sellerId' = uid then raise exception 'You cannot reserve your own listing.'; end if;
    if not public.is_verified(uid) then raise exception 'Your account is not verified yet.'; end if;
    if n ->> 'buyerId' is distinct from uid then raise exception 'Not allowed.'; end if;
    if not (ch <@ buyer_keys) then raise exception 'Not allowed.'; end if;
    if (o ->> 'sellerId' = 'swapshelf') <> (ns = 'confirmed') then raise exception 'Not allowed.'; end if;
    if coalesce((n ->> 'feeShare')::numeric, 0) not between 0 and 40 then raise exception 'Not allowed.'; end if;
    return new;
  end if;

  -- seller confirms a request
  if o ->> 'sellerId' = uid and os = 'requested' and ns = 'confirmed' then
    if not (ch <@ array['status']) then raise exception 'Not allowed.'; end if;
    return new;
  end if;

  -- seller declines, or buyer cancels: back onto the shelf
  if ns = 'live' and os in ('requested', 'confirmed')
     and (o ->> 'sellerId' = uid and os = 'requested' or o ->> 'buyerId' = uid) then
    if not (ch <@ buyer_keys) or n ->> 'buyerId' is not null then raise exception 'Not allowed.'; end if;
    return new;
  end if;

  -- buyer reports an issue inside the 48-hour window
  if o ->> 'buyerId' = uid and os = 'handed' and ns = 'handed' and ch = array['dispute'] then
    if coalesce(o -> 'dispute', 'null'::jsonb) <> 'null'::jsonb then raise exception 'An issue is already open.'; end if;
    if (extract(epoch from now()) * 1000) >= (o ->> 'handedAt')::numeric + 48 * 3600 * 1000 then
      raise exception 'The 48-hour check window has closed.';
    end if;
    if n -> 'dispute' ->> 'status' <> 'open' then raise exception 'Not allowed.'; end if;
    return new;
  end if;

  raise exception 'This change is not allowed.';
end $$;
create trigger listings_guard_trg before update on public.listings
  for each row execute function public.listings_guard();

-- ---------------------------------------------------------------- wanted
create policy wanted_select on public.wanted for select to anon, authenticated using (true);
create policy wanted_insert on public.wanted for insert to authenticated
  with check (user_id = auth.uid()::text and public.is_verified(auth.uid()::text));
create policy wanted_update on public.wanted for update to authenticated
  using (user_id = auth.uid()::text or public.is_admin())
  with check (user_id = auth.uid()::text or public.is_admin());
create policy wanted_delete on public.wanted for delete to authenticated
  using (user_id = auth.uid()::text or public.is_admin());

-- ---------------------------------------------------------------- surveys
create policy surveys_insert on public.surveys for insert to anon, authenticated
  with check (pg_column_size(data) < 4000);
create policy surveys_select on public.surveys for select to authenticated using (public.is_admin());
create policy surveys_delete on public.surveys for delete to authenticated using (public.is_admin());

-- ---------------------------------------------------------------- settings
create policy settings_select on public.settings for select to anon, authenticated
  using (id = 'public' or public.is_admin());
create policy settings_write on public.settings for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------- admins access
create policy admins_select_self on public.admins for select to authenticated
  using (user_id = auth.uid());

create or replace function public.claim_admin(code text) returns boolean
language plpgsql security definer set search_path = public, extensions as $$
declare h text; left_ int;
begin
  if auth.uid() is null then raise exception 'Sign in first.'; end if;
  select value into h from public.app_secrets where key = 'admin_bootstrap';
  select coalesce((select value::int from public.app_secrets where key = 'admin_claims_left'), 0) into left_;
  if h is null or left_ <= 0 then return false; end if;
  if crypt(code, h) <> h then return false; end if;
  insert into public.admins (user_id) values (auth.uid()) on conflict do nothing;
  update public.app_secrets set value = (left_ - 1)::text where key = 'admin_claims_left';
  return true;
end $$;

create or replace function public.grant_admin(target uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Not allowed.'; end if;
  insert into public.admins (user_id) values (target) on conflict do nothing;
end $$;

-- ---------------------------------------------------------------- grants
revoke all on function public.claim_admin(text) from public, anon;
revoke all on function public.grant_admin(uuid) from public, anon;
grant execute on function public.claim_admin(text) to authenticated;
grant execute on function public.grant_admin(uuid) to authenticated;
grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.is_verified(text) to anon, authenticated;
grant execute on function public.changed_keys(jsonb, jsonb) to anon, authenticated;

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.accounts to authenticated;
grant select, insert, update, delete on public.listings to authenticated;
grant select on public.listings to anon;
grant select, insert, update, delete on public.wanted to authenticated;
grant select on public.wanted to anon;
grant insert on public.surveys to anon;
grant select, insert, delete on public.surveys to authenticated;
grant select on public.settings to anon;
grant select, insert, update, delete on public.settings to authenticated;
grant select on public.admins to authenticated;

insert into public.settings (id, data) values
  ('public', '{"schools":["Chettinad Sarvalokaa International School"],"booklists":{},"listCooldownSec":60,"listMaxPerDay":20}'::jsonb),
  ('admin',  '{"domains":{},"model":{"fixed":3000,"varCost":15,"aov":1010,"handling":10,"orders":[40,100,200]}}'::jsonb)
on conflict (id) do nothing;
