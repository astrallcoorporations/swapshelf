-- Team emails. Edit this list, then run it in the Supabase SQL editor (after the migrations).
-- Each person signs in with Google using one of these addresses and becomes an admin.
insert into public.team_emails (email) values
  ('animedevelopment58@gmail.com'),
  ('thatsarsh1413@gmail.com')
on conflict do nothing;
