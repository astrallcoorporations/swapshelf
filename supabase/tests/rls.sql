-- Local test for the SwapShelf security rules. Run against a scratch Postgres with Supabase's
-- auth stubs (see tests/run-local.sh). Every line prints PASS or FAIL.
\set ON_ERROR_STOP off
set client_min_messages = notice;
create schema if not exists t; grant usage on schema t to public;
create or replace function t.n(q text) returns int language plpgsql as $$ declare n int; begin execute q; get diagnostics n = row_count; return n; exception when others then raise warning 'denied: %', sqlerrm; return -1; end $$;
create or replace function t.cnt(q text) returns int language plpgsql as $$ declare n int; begin execute 'select count(*) from (' || q || ') s' into n; return n; exception when others then return -1; end $$;
create or replace function t.check(name text, ok boolean) returns void language plpgsql as $$ begin raise notice '% %', case when ok then 'PASS' else 'FAIL' end, name; end $$;
grant execute on all functions in schema t to public;

\set A '00000000-0000-0000-0000-00000000000a'
\set S '00000000-0000-0000-0000-00000000005e'
\set B '00000000-0000-0000-0000-0000000000b0'
\set X '00000000-0000-0000-0000-0000000000c0'
\set G '00000000-0000-0000-0000-0000000000d0'
\set P '00000000-0000-0000-0000-0000000000e0'

reset role;
insert into auth.users (id, email, email_confirmed_at, raw_app_meta_data) values
 (:'A','team@x.com',now(),'{"provider":"email"}'), (:'S','seller@gmail.com',now(),'{"provider":"email"}'),
 (:'B','buyer@gmail.com',now(),'{"provider":"email"}'), (:'X','other@gmail.com',now(),'{"provider":"email"}'),
 (:'G','kid@chettinad.edu',now(),'{"provider":"google"}'), (:'P','kid2@chettinad.edu',now(),'{"provider":"email"}');
insert into public.admins (user_id) values (:'A');
update public.settings set data = '{"domains":{"Chettinad Sarvalokaa International School":"@chettinad.edu"}}' where id = 'admin';
insert into public.listings (id, data) values ('live1', '{"title":"Seed book","cat":"book","cond":"hl","retail":500,"disc":50,"price":250,"cls":"Grade 9","school":"Chettinad Sarvalokaa International School","sellerId":"swapshelf","sellerName":"SwapShelf","status":"live","created":1,"sample":true}');

-- ===== accounts
set role authenticated; select set_config('request.jwt.claim.sub', :'S', false);
select t.check('new account cannot self-verify', t.n($$insert into public.accounts(id,data) values ('$$||:'S'||$$','{"name":"Meera","school":"Chettinad Sarvalokaa International School","idValue":"ADM-1","verified":"verified","role":"admin"}')$$)=1);
reset role; select t.check('verified forced to pending, role stripped', (select data->>'verified' from accounts where id=:'S')='pending' and (select data ? 'role' from accounts where id=:'S')=false);
set role authenticated; select set_config('request.jwt.claim.sub', :'S', false);
select t.check('cannot insert an account for someone else', t.n($$insert into public.accounts(id,data) values ('$$||:'X'||$$','{"name":"Fake"}')$$)<=0);
select t.check('user cannot verify themselves by update', t.n($$update public.accounts set data = data || '{"verified":"verified"}' where id='$$||:'S'||$$'$$)=1);
reset role; select t.check('…and it stays pending', (select data->>'verified' from accounts where id=:'S')='pending');
set role authenticated; select set_config('request.jwt.claim.sub', :'X', false);
select t.check('users cannot read other accounts', t.cnt($$select 1 from public.accounts where id <> '$$||:'X'||$$'$$)=0);
-- Google school email auto-verifies, password sign-up with same domain does not
select set_config('request.jwt.claim.sub', :'G', false);
select t.n($$insert into public.accounts(id,data) values ('$$||:'G'||$$','{"name":"Gita","school":"Chettinad Sarvalokaa International School","idValue":"kid@chettinad.edu"}')$$);
select set_config('request.jwt.claim.sub', :'P', false);
select t.n($$insert into public.accounts(id,data) values ('$$||:'P'||$$','{"name":"Pia","school":"Chettinad Sarvalokaa International School","idValue":"kid2@chettinad.edu","verified":"verified"}')$$);
reset role;
select t.check('Google school email is auto-verified', (select data->>'verified' from accounts where id=:'G')='verified');
select t.check('password sign-up with a school email stays pending', (select data->>'verified' from accounts where id=:'P')='pending');
select t.check('server records the real email', (select data->>'email' from accounts where id=:'G')='kid@chettinad.edu');
-- admin verifies S and B
set role authenticated; select set_config('request.jwt.claim.sub', :'B', false);
select t.n($$insert into public.accounts(id,data) values ('$$||:'B'||$$','{"name":"Karan","school":"Chettinad Sarvalokaa International School","idValue":"ADM-2"}')$$);
select set_config('request.jwt.claim.sub', :'A', false);
select t.check('admin can verify accounts', t.n($$update public.accounts set data = data || '{"verified":"verified"}' where id in ('$$||:'S'||$$','$$||:'B'||$$')$$)=2);

-- ===== listings
select set_config('request.jwt.claim.sub', :'X', false);
select t.check('unverified user cannot list', t.n($$insert into public.listings(id,data) values ('lx','{"sellerId":"$$||:'X'||$$","status":"live","school":"s"}')$$)<=0);
select set_config('request.jwt.claim.sub', :'S', false);
select t.check('verified seller can list', t.n($$insert into public.listings(id,data) values ('l1','{"title":"Chem","cat":"book","cond":"an","retail":480,"disc":60,"price":190,"cls":"Grade 12","school":"Chettinad Sarvalokaa International School","sellerId":"$$||:'S'||$$","sellerName":"Meera","status":"live","created":2}')$$)=1);
select t.check('cannot list as someone else', t.n($$insert into public.listings(id,data) values ('l2','{"sellerId":"$$||:'B'||$$","status":"live"}')$$)<=0);
select t.check('cannot list straight into paid', t.n($$insert into public.listings(id,data) values ('l3','{"sellerId":"$$||:'S'||$$","status":"paid"}')$$)<=0);
select t.check('seller can edit own price within range', t.n($$update public.listings set data = data || '{"price":170}' where id='l1'$$)=1);
select t.check('seller cannot set price above retail', t.n($$update public.listings set data = data || '{"price":900}' where id='l1'$$)<=0);
select t.check('seller cannot grant themselves featured', t.n($$update public.listings set data = data || '{"featured":"on"}' where id='l1'$$)<=0);
select t.check('seller cannot change the title', t.n($$update public.listings set data = data || '{"title":"Hacked"}' where id='l1'$$)<=0);
-- cooldown: a second listing straight after the first is refused
select t.check('a second listing straight away is refused (cooldown)', t.n($$insert into public.listings(id,data) values ('l9','{"title":"Two","cat":"book","cond":"hl","retail":300,"disc":50,"price":150,"cls":"Grade 9","school":"s","sellerId":"$$||:'S'||$$","sellerName":"Meera","status":"live","created":3}')$$)<=0);
reset role; update public.listings set created_at = now() - interval '2 minutes' where id = 'l1'; set role authenticated; select set_config('request.jwt.claim.sub', :'S', false);
select t.check('after the cooldown, listing works again', t.n($$insert into public.listings(id,data) values ('l9','{"title":"Two","cat":"book","cond":"hl","retail":300,"disc":50,"price":150,"cls":"Grade 9","school":"s","sellerId":"$$||:'S'||$$","sellerName":"Meera","status":"live","created":3}')$$)=1);
reset role; update public.listings set created_at = now() - interval '2 minutes' where id = 'l9';
update public.settings set data = data || '{"listMaxPerDay":2}' where id = 'public';
set role authenticated; select set_config('request.jwt.claim.sub', :'S', false);
select t.check('the daily cap stops a third listing', t.n($$insert into public.listings(id,data) values ('l10','{"title":"Three","cat":"book","cond":"hl","retail":300,"disc":50,"price":150,"cls":"Grade 9","school":"s","sellerId":"$$||:'S'||$$","status":"live","created":4}')$$)<=0);
reset role; update public.settings set data = data || '{"listMaxPerDay":20}' where id = 'public'; delete from public.listings where id in ('l9','l10');
set role authenticated;
select set_config('request.jwt.claim.sub', :'X', false);
select t.check('stranger cannot touch a live listing', t.n($$update public.listings set data = data || '{"price":1}' where id='l1'$$)<=0);
select t.check('stranger cannot reserve (unverified)', t.n($$update public.listings set data = data || '{"status":"requested","buyerId":"$$||:'X'||$$"}' where id='l1'$$)<=0);
select set_config('request.jwt.claim.sub', :'B', false);
select t.check('buyer cannot reserve in someone else''s name', t.n($$update public.listings set data = data || '{"status":"requested","buyerId":"someone"}' where id='l1'$$)<=0);
select t.check('buyer cannot skip to confirmed on a peer listing', t.n($$update public.listings set data = data || '{"status":"confirmed","buyerId":"$$||:'B'||$$"}' where id='l1'$$)<=0);
select t.check('buyer cannot reserve and edit price', t.n($$update public.listings set data = data || '{"status":"requested","buyerId":"$$||:'B'||$$","price":1}' where id='l1'$$)<=0);
select t.check('buyer can reserve a live item', t.n($$update public.listings set data = data || '{"status":"requested","buyerId":"$$||:'B'||$$","buyerName":"Karan","slot":"Tue, week 1","reqAt":5,"feeShare":0}' where id='l1'$$)=1);
select t.check('buyer can reserve SwapShelf stock, auto-confirmed', t.n($$update public.listings set data = data || '{"status":"confirmed","buyerId":"$$||:'B'||$$","buyerName":"Karan","slot":"Mon, week 1","reqAt":6,"feeShare":0}' where id='live1'$$)=1);
select set_config('request.jwt.claim.sub', :'X', false);
select t.check('stranger cannot see a requested listing', t.cnt($$select 1 from public.listings where id='l1'$$)=0);
select set_config('request.jwt.claim.sub', :'S', false);
select t.check('seller cannot jump to handed', t.n($$update public.listings set data = data || '{"status":"handed","handedAt":1}' where id='l1'$$)<=0);
select t.check('seller can confirm the request', t.n($$update public.listings set data = data || '{"status":"confirmed"}' where id='l1'$$)=1);
select set_config('request.jwt.claim.sub', :'B', false);
select t.check('buyer can cancel', t.n($$update public.listings set data = data || '{"status":"live","buyerId":null,"buyerName":null,"slot":null,"reqAt":null,"feeShare":0}' where id='l1'$$)=1);
select t.n($$update public.listings set data = data || '{"status":"requested","buyerId":"$$||:'B'||$$","buyerName":"Karan","slot":"Tue, week 1","reqAt":7,"feeShare":0}' where id='l1'$$);
select set_config('request.jwt.claim.sub', :'S', false);
select t.n($$update public.listings set data = data || '{"status":"confirmed"}' where id='l1'$$);
select t.check('seller cannot delete a confirmed listing', t.n($$delete from public.listings where id='l1'$$)<=0);
-- admin runs the handover
select set_config('request.jwt.claim.sub', :'A', false);
select t.check('admin can complete a handover', t.n($$update public.listings set data = data || jsonb_build_object('status','handed','handedAt',(extract(epoch from now())*1000)::bigint,'collected',170) where id='l1'$$)=1);
select set_config('request.jwt.claim.sub', :'B', false);
select t.check('buyer can report an issue in the window', t.n($$update public.listings set data = data || '{"dispute":{"status":"open","reason":"Pages torn"}}' where id='l1'$$)=1);
select t.check('buyer cannot self-resolve the dispute', t.n($$update public.listings set data = data || '{"dispute":{"status":"resolved","outcome":"Refunded"}}' where id='l1'$$)<=0);
select set_config('request.jwt.claim.sub', :'S', false);
select t.check('seller cannot mark themselves paid', t.n($$update public.listings set data = data || '{"status":"paid"}' where id='l1'$$)<=0);
select set_config('request.jwt.claim.sub', :'A', false);
select t.check('admin resolves with a price adjustment', t.n($$update public.listings set data = data || '{"adjust":50,"dispute":{"status":"resolved","outcome":"Price adjusted"}}' where id='l1'$$)=1);
select t.check('admin releases the payout', t.n($$update public.listings set data = data || '{"status":"paid","paidAt":9}' where id='l1'$$)=1);
-- window closed
reset role; insert into public.listings(id,data) values ('old1',jsonb_build_object('sellerId','swapshelf','buyerId',:'B','status','handed','handedAt',1,'school','s'));
set role authenticated; select set_config('request.jwt.claim.sub', :'B', false);
select t.check('report after 48 hours is refused', t.n($$update public.listings set data = data || '{"dispute":{"status":"open","reason":"late"}}' where id='old1'$$)<=0);

-- ===== anon visitors
reset role; insert into public.listings(id,data) values ('live2','{"title":"Another","school":"s","sellerId":"swapshelf","status":"live"}');
set role anon; select set_config('request.jwt.claim.sub', '', false);
select t.check('anonymous visitors can browse live items', t.cnt($$select 1 from public.listings where status='live'$$)>=1);
select t.check('anonymous visitors cannot see handed or paid items', t.cnt($$select 1 from public.listings where status in ('handed','paid','requested','confirmed')$$)=0);
select t.check('anonymous visitors cannot list', t.n($$insert into public.listings(id,data) values ('an','{"sellerId":"x","status":"live"}')$$)<=0);
select t.check('anonymous visitors can submit the survey', t.n($$insert into public.surveys(id,data) values ('v1','{"spend":5000,"buy":"Yes"}')$$)=1);
select t.check('anonymous visitors cannot read survey answers', t.cnt($$select 1 from public.surveys$$)<=0);
select t.check('anonymous visitors can read public settings only', t.cnt($$select 1 from public.settings$$)=1);
select t.check('anonymous visitors cannot read accounts', t.cnt($$select 1 from public.accounts$$)<=0);
select t.check('anonymous visitors cannot read the secrets table', t.cnt($$select 1 from public.app_secrets$$)<=0);

-- ===== wanted, settings, surveys as admin
set role authenticated; select set_config('request.jwt.claim.sub', :'B', false);
select t.check('verified user can post a wanted request', t.n($$insert into public.wanted(id,data) values ('w1','{"title":"Atlas","userId":"$$||:'B'||$$"}')$$)=1);
select t.check('cannot post a wanted request as someone else', t.n($$insert into public.wanted(id,data) values ('w2','{"title":"x","userId":"$$||:'S'||$$"}')$$)<=0);
select set_config('request.jwt.claim.sub', :'S', false);
select t.check('cannot delete someone else''s wanted request', t.n($$delete from public.wanted where id='w1'$$)=0);
select t.check('non-admin cannot edit settings', t.n($$update public.settings set data='{"schools":[]}' where id='public'$$)=0);
select set_config('request.jwt.claim.sub', :'A', false);
select t.check('admin can read survey answers', t.cnt($$select 1 from public.surveys$$)=1);
select t.check('admin can edit settings', t.n($$update public.settings set data = data || '{"x":1}' where id='public'$$)=1);
select t.check('admin can read every account', t.cnt($$select 1 from public.accounts$$)=4);
select t.check('admin can delete a listing in any state', t.n($$delete from public.listings where id='old1'$$)=1);

-- ===== admin bootstrap
reset role;
insert into public.app_secrets values ('admin_bootstrap', extensions.crypt('good-code', extensions.gen_salt('bf'))), ('admin_claims_left','2');
set role authenticated; select set_config('request.jwt.claim.sub', :'X', false);
select t.check('wrong admin code is refused', public.claim_admin('nope')=false);
select t.check('right admin code is accepted', public.claim_admin('good-code')=true);
select t.check('…and the account is now an admin', public.is_admin());
select set_config('request.jwt.claim.sub', :'S', false);
select t.check('second claim works', public.claim_admin('good-code')=true);
select set_config('request.jwt.claim.sub', :'B', false);
select t.check('claims run out', public.claim_admin('good-code')=false);
set role anon; select set_config('request.jwt.claim.sub', '', false);
select t.check('anonymous cannot call claim_admin', t.n($$select public.claim_admin('good-code')$$)=-1);
select t.check('anonymous cannot grant admin', t.n($$select public.grant_admin('00000000-0000-0000-0000-0000000000b0')$$)=-1);
reset role;

-- ===== team emails
reset role;
insert into auth.users (id, email, email_confirmed_at, raw_app_meta_data) values
 ('00000000-0000-0000-0000-0000000000f1','team1@gmail.com',now(),'{"provider":"google"}'),
 ('00000000-0000-0000-0000-0000000000f2','team1@gmail.com',now(),'{"provider":"email"}'),
 ('00000000-0000-0000-0000-0000000000f3','random@gmail.com',now(),'{"provider":"google"}');
insert into public.team_emails values ('Team1@Gmail.com');
set role authenticated; select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-0000000000f3', false);
select t.check('a random Google account is not a team member', public.claim_team()=false);
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-0000000000f2', false);
select t.check('a password sign-up with a team email is NOT a team member', public.claim_team()=false);
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-0000000000f1', false);
select t.check('a Google account on the team list becomes admin', public.claim_team()=true);
select t.check('...and is_admin is now true', public.is_admin());
select t.n($$insert into public.accounts(id,data) values ('00000000-0000-0000-0000-0000000000f1','{"name":"Team","school":"s","idValue":"x"}')$$);
reset role;
select t.check('a team admin''s own profile starts verified', (select data->>'verified' from accounts where id='00000000-0000-0000-0000-0000000000f1')='verified');
set role anon; select set_config('request.jwt.claim.sub','', false);
select t.check('anonymous cannot call claim_team', t.n($$select public.claim_team()$$)=-1);
select t.check('nobody can read the team email list', t.cnt($$select 1 from public.team_emails$$)<=0);
reset role;
