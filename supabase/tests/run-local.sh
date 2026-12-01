#!/bin/sh
# Runs the schema and the security tests against a scratch local Postgres.
# Usage: PGHOST=/tmp PGPORT=5544 PGUSER=postgres sh supabase/tests/run-local.sh
set -e
DB=swapshelf_test
psql -qX -d postgres -c "drop database if exists $DB" -c "create database $DB"
psql -qX -d $DB <<'SQL'
do $$ begin if not exists (select 1 from pg_roles where rolname='anon') then create role anon nologin; end if; if not exists (select 1 from pg_roles where rolname='authenticated') then create role authenticated nologin; end if; end $$;
create schema auth; create schema extensions; create extension pgcrypto with schema extensions;
create table auth.users (id uuid primary key, email text, email_confirmed_at timestamptz, raw_app_meta_data jsonb default '{}');
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema auth, extensions to anon, authenticated;
SQL
psql -qX -d $DB -v ON_ERROR_STOP=1 -f "$(dirname "$0")/../migrations/20261201000000_swapshelf_schema.sql"
psql -qX -d $DB -v ON_ERROR_STOP=1 -f "$(dirname "$0")/../migrations/20261201000200_team_emails.sql"
psql -X -d $DB -f "$(dirname "$0")/rls.sql" 2>&1 | grep -E "(NOTICE:  (PASS|FAIL)|ERROR)" | sed -e 's/^psql:[^ ]* //' -e 's/NOTICE:  //'
