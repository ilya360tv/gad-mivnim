-- "מערכת הצעות מחיר" (quotes.html): quotes in the database + a separate per-user permission profiles.quotes_access.
-- Run ONCE in the Supabase SQL editor, AFTER 20261206090000_inquiries_access.sql. Safe to re-run. Everything is inside one transaction.
--
--   quotes_access   none    no access (default for everyone, including other admins)
--                   view    sees quotes and prints them, changes nothing
--                   manage  view + create / edit / duplicate / move to the bin / restore
--   owner (gadmivnim.website@gmail.com)   always manage, the only one who deletes permanently and who may change quotes_access
--   contractors can never hold it. Suspended users have no access. anon: nothing at all.
--
--   quotes           one row per quote. doc = the document fields (customer, dates, terms, company), items = chapters and their items.
--                    The list columns (customer, number, totals ...) are filled by the database from doc / items, so they always match.
--   quote_settings   one row: the company logo, shared by all quotes (as in the old app).

begin;

do $$
begin
  if to_regclass('public.inquiries') is null or to_regprocedure('private.inquiries_owner()') is null then
    raise exception 'run 20261205090000_inquiries.sql and 20261206090000_inquiries_access.sql first - nothing was changed';
  end if;
end $$;

-- ============ 1. the permission column ============
alter table public.profiles add column if not exists quotes_access text not null default 'none';
alter table public.profiles drop constraint if exists profiles_quotes_access_check;
alter table public.profiles add constraint profiles_quotes_access_check check (quotes_access in ('none','view','manage'));
alter table public.profiles drop constraint if exists profiles_quotes_staff_only;
alter table public.profiles add constraint profiles_quotes_staff_only
  check (role in ('admin','editor','staff') or quotes_access = 'none');

-- only the owner changes it (the server uses the service key and checks the owner itself)
create or replace function private.guard_quotes_access()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is not null
     and ((tg_op = 'INSERT' and new.quotes_access <> 'none')
       or (tg_op = 'UPDATE' and new.quotes_access is distinct from old.quotes_access))
     and not private.inquiries_owner() then
    raise exception 'quotes_access_owner_only' using errcode = '42501';
  end if;
  return new;
end $$;
revoke all on function private.guard_quotes_access() from public, anon, authenticated;
drop trigger if exists guard_quotes_access on public.profiles;

update public.profiles set quotes_access = 'manage'
 where role in ('admin','staff')
   and id in (select u.id from auth.users u where lower(u.email) = 'gadmivnim.website@gmail.com');

create trigger guard_quotes_access before insert or update on public.profiles
  for each row execute function private.guard_quotes_access();

create or replace function private.quotes_level()
returns text language plpgsql stable security definer set search_path = '' as $$
declare v text;
begin
  if (select auth.uid()) is null then return 'none'; end if;
  if private.inquiries_owner() then return 'manage'; end if;
  select p.quotes_access into v from public.profiles p
   where p.id = (select auth.uid()) and p.status = 'approved' and p.role in ('admin','editor','staff');
  return coalesce(v, 'none');
end $$;

create or replace function private.quotes_can(p_level text)
returns boolean language plpgsql stable security definer set search_path = '' as $$
begin
  if p_level is null or p_level not in ('view','manage') then return false; end if;
  return array_position(array['none','view','manage'], private.quotes_level()) >= array_position(array['none','view','manage'], p_level);
end $$;
revoke all on function private.quotes_level(), private.quotes_can(text) from public, anon, authenticated;
grant execute on function private.quotes_can(text) to authenticated;

-- what the signed-in user may do (for the screens; the database enforces it anyway)
create or replace function public.my_quote_access()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('level', private.quotes_level(), 'owner', coalesce(private.inquiries_owner(), false));
$$;
revoke all on function public.my_quote_access() from public, anon;
grant execute on function public.my_quote_access() to authenticated;

-- ============ 2. tables ============
create table if not exists public.quotes (
  id              uuid primary key default gen_random_uuid(),
  number          integer generated always as identity (start with 1001) unique,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  created_by      uuid default auth.uid() references auth.users(id) on delete set null,
  inquiry_id      uuid references public.inquiries(id) on delete set null,
  legacy_id       text unique check (legacy_id is null or char_length(legacy_id) <= 64),   -- id in the old app (one-time import)
  status          text not null default 'draft' check (status in ('draft','sent','approved','rejected')),
  doc             jsonb not null default '{}'::jsonb check (jsonb_typeof(doc) = 'object'),
  items           jsonb not null default '[]'::jsonb check (jsonb_typeof(items) = 'array'),
  deleted_at      timestamptz,
  -- filled by the database from doc / items (for the list, search and totals)
  doc_number      text not null default '',
  quote_date      date,
  client_name     text not null default '',
  client_address  text not null default '',
  site_address    text not null default '',
  phone           text not null default '',
  mobile          text not null default '',
  email           text not null default '',
  notes           text not null default '',
  subtotal        numeric(14,2) not null default 0,
  vat_rate        numeric(6,2) not null default 0,
  vat             numeric(14,2) not null default 0,
  total           numeric(14,2) not null default 0,
  constraint quotes_size check (pg_column_size(doc) + pg_column_size(items) < 1500000)
);
create index if not exists quotes_list_idx on public.quotes (deleted_at, number desc);
create index if not exists quotes_inquiry_idx on public.quotes (inquiry_id) where inquiry_id is not null;

create table if not exists public.quote_settings (
  id          smallint primary key default 1 check (id = 1),
  logo        text not null default '' check (char_length(logo) <= 1500000 and (logo = '' or logo like 'data:image/%')),
  updated_at  timestamptz not null default now(),
  updated_by  uuid default auth.uid() references auth.users(id) on delete set null
);
insert into public.quote_settings (id) values (1) on conflict (id) do nothing;

-- a number from json (number or numeric text), otherwise 0
create or replace function private.quote_num(v jsonb)
returns numeric language sql immutable set search_path = '' as $$
  select case
    when v is null then 0
    when jsonb_typeof(v) = 'number' then (v #>> '{}')::numeric
    when jsonb_typeof(v) = 'string' and (v #>> '{}') ~ '^\s*-?[0-9]+(\.[0-9]+)?\s*$' then trim(v #>> '{}')::numeric
    else 0 end;
$$;
revoke all on function private.quote_num(jsonb) from public, anon;

create or replace function private.quotes_before_write()
returns trigger language plpgsql security definer set search_path = '' as $$
declare q jsonb; sub numeric := 0; d text;
begin
  if tg_op = 'UPDATE' then
    new.number := old.number; new.created_at := old.created_at; new.created_by := old.created_by; new.legacy_id := old.legacy_id;
    new.updated_at := now();
  end if;
  q := coalesce(new.doc -> 'quote', '{}'::jsonb);
  new.doc_number     := left(coalesce(q ->> 'number', ''), 40);
  d := coalesce(q ->> 'date', '');
  new.quote_date     := case when d ~ '^\d{4}-\d{2}-\d{2}$' then d::date else null end;
  new.client_name    := left(coalesce(q ->> 'clientName', ''), 200);
  new.client_address := left(coalesce(q ->> 'clientAddress', ''), 300);
  new.site_address   := left(coalesce(q ->> 'siteAddress', ''), 300);
  new.phone          := left(coalesce(q ->> 'phone', ''), 40);
  new.mobile         := left(coalesce(q ->> 'mobile', ''), 40);
  new.email          := left(coalesce(q ->> 'email', ''), 200);
  new.notes          := left(coalesce(q ->> 'notes', ''), 20000);
  select coalesce(sum(round(private.quote_num(it -> 'qty') * private.quote_num(it -> 'price'), 2)), 0) into sub
    from jsonb_array_elements(case when jsonb_typeof(new.items) = 'array' then new.items else '[]'::jsonb end) ch,
         jsonb_array_elements(case when jsonb_typeof(ch -> 'items') = 'array' then ch -> 'items' else '[]'::jsonb end) it;
  new.subtotal := round(sub, 2);
  new.vat_rate := least(greatest(private.quote_num(q -> 'vat'), 0), 100);
  new.vat      := round(new.subtotal * new.vat_rate / 100, 2);
  new.total    := new.subtotal + new.vat;
  return new;
end $$;
revoke all on function private.quotes_before_write() from public, anon, authenticated;
drop trigger if exists quotes_before_write on public.quotes;
create trigger quotes_before_write before insert or update on public.quotes
  for each row execute function private.quotes_before_write();

create or replace function private.quote_settings_before_write()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  new.updated_at := now();
  new.updated_by := (select auth.uid());
  return new;
end $$;
revoke all on function private.quote_settings_before_write() from public, anon, authenticated;
drop trigger if exists quote_settings_before_write on public.quote_settings;
create trigger quote_settings_before_write before insert or update on public.quote_settings
  for each row execute function private.quote_settings_before_write();

-- ============ 3. row level security: anon nothing; view reads; manage writes; only the owner deletes ============
alter table public.quotes enable row level security;
alter table public.quotes force row level security;
alter table public.quote_settings enable row level security;
alter table public.quote_settings force row level security;

revoke all on public.quotes, public.quote_settings from public, anon, authenticated;
grant select, insert, update, delete on public.quotes to authenticated;
grant select, insert, update on public.quote_settings to authenticated;

drop policy if exists quotes_select on public.quotes;
drop policy if exists quotes_insert on public.quotes;
drop policy if exists quotes_update on public.quotes;
drop policy if exists quotes_delete on public.quotes;
create policy quotes_select on public.quotes for select to authenticated using (private.quotes_can('view'));
create policy quotes_insert on public.quotes for insert to authenticated with check (private.quotes_can('manage'));
create policy quotes_update on public.quotes for update to authenticated using (private.quotes_can('manage')) with check (private.quotes_can('manage'));
create policy quotes_delete on public.quotes for delete to authenticated using (private.inquiries_owner());

drop policy if exists quote_settings_select on public.quote_settings;
drop policy if exists quote_settings_insert on public.quote_settings;
drop policy if exists quote_settings_update on public.quote_settings;
create policy quote_settings_select on public.quote_settings for select to authenticated using (private.quotes_can('view'));
create policy quote_settings_insert on public.quote_settings for insert to authenticated with check (private.quotes_can('manage'));
create policy quote_settings_update on public.quote_settings for update to authenticated using (private.quotes_can('manage')) with check (private.quotes_can('manage'));

notify pgrst, 'reload schema';

commit;

-- result: every staff account and its access to quotes (the owner must show: manage)
select u.email, p.role, p.status, p.quotes_access
from public.profiles p join auth.users u on u.id = p.id
where p.role in ('admin','editor','staff')
order by (p.quotes_access = 'manage') desc, u.email;
