-- Inquiries ("ניהול פניות") — TASK-inquiries.md. Covers stages Q1 and Q2 (one run only).
-- Run ONCE in the Supabase SQL editor. Safe to re-run. Everything is inside one transaction.
--
-- Who can do what (anon: NOTHING; new inquiries are written only by the server with the service key):
--   see inquiries + notes      staff with contractors_access 'view'   (today: admin)
--   update status / assignee / priority, add notes
--                              staff with contractors_access 'manage' (today: admin)
--   delete an inquiry          the owner only (gadmivnim.website@gmail.com)
-- The checks below use the new staff permissions (20261202090000) if they were already run, otherwise today's admin role,
-- and switch over by themselves if that migration is run later.
-- A staff user may change ONLY status, assigned_to and priority. Customer details, IP, consent and dates cannot be edited.

begin;

do $$
begin
  if to_regprocedure('private.is_admin()') is null or to_regclass('public.profiles') is null then
    raise exception 'base schema is missing - nothing was changed';
  end if;
end $$;

-- ============ 1. tables ============
create table if not exists public.inquiries (
  id                uuid primary key default gen_random_uuid(),
  number            integer generated always as identity (start with 1001) unique,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  first_name        text not null check (char_length(first_name) between 1 and 60),
  last_name         text not null check (char_length(last_name) between 1 and 60),
  phone             text not null check (phone ~ '^05[0-9]{8}$'),
  email             text not null check (char_length(email) between 5 and 200 and email like '%_@_%'),
  city              text not null check (char_length(city) between 1 and 80),
  street            text not null check (char_length(street) between 1 and 120),
  building          text not null check (char_length(building) between 1 and 20),
  floor             text not null check (char_length(floor) between 1 and 20),
  apartment         text not null check (char_length(apartment) between 1 and 20),
  client_type       text not null check (client_type in ('private','business','house-committee')),
  contact_person    text check (char_length(contact_person) <= 120),
  contact_role      text check (char_length(contact_role) <= 120),
  service_type      text check (char_length(service_type) <= 80),
  payment_method    text check (payment_method in ('card','bank-transfer')),
  message           text not null check (char_length(message) between 1 and 4000),
  consent_privacy   boolean not null check (consent_privacy),
  consent_marketing boolean not null default false,
  source_page       text check (char_length(source_page) <= 200),
  ip                text check (char_length(ip) <= 64),
  user_agent        text check (char_length(user_agent) <= 500),
  status            text not null default 'new' check (status in ('new','in_progress','waiting_customer','closed','spam')),
  assigned_to       uuid references public.profiles(id) on delete set null,
  priority          text not null default 'normal' check (priority in ('normal','high')),
  closed_at         timestamptz
);
create index if not exists inquiries_created_idx     on public.inquiries (created_at desc);
create index if not exists inquiries_status_idx      on public.inquiries (status, created_at desc);
create index if not exists inquiries_ip_time_idx     on public.inquiries (ip, created_at desc);
create index if not exists inquiries_assigned_idx    on public.inquiries (assigned_to) where assigned_to is not null;

create table if not exists public.inquiry_notes (
  id         uuid primary key default gen_random_uuid(),
  inquiry_id uuid not null references public.inquiries(id) on delete cascade,
  created_at timestamptz not null default now(),
  author_id  uuid references public.profiles(id) on delete set null,
  body       text not null check (char_length(body) between 1 and 4000),
  kind       text not null default 'note' check (kind in ('note','call','email','status'))
);
create index if not exists inquiry_notes_inquiry_idx on public.inquiry_notes (inquiry_id, created_at);

-- ============ 2. permission helpers ============
create or replace function private.inquiries_can(p_level text)
returns boolean language plpgsql stable security definer set search_path = '' as $$
declare ok boolean;
begin
  if p_level is null or p_level not in ('view','manage') then return false; end if;
  if to_regprocedure('private.contractors_can(text)') is not null then
    execute 'select private.contractors_can($1)' into ok using p_level;
  else
    ok := private.is_admin();
  end if;
  return coalesce(ok, false);
end $$;

create or replace function private.inquiries_owner()
returns boolean language plpgsql stable security definer set search_path = '' as $$
declare ok boolean;
begin
  if to_regprocedure('private.is_owner()') is not null then
    execute 'select private.is_owner()' into ok;
  else
    ok := private.is_admin() and exists (
      select 1 from auth.users u where u.id = (select auth.uid()) and lower(u.email) = 'gadmivnim.website@gmail.com');
  end if;
  return coalesce(ok, false);
end $$;

revoke all on function private.inquiries_can(text), private.inquiries_owner() from public, anon, authenticated;
grant execute on function private.inquiries_can(text), private.inquiries_owner() to authenticated;

-- ============ 3. triggers: dates, assignee check, history ============
create or replace function private.inquiries_before_update()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  new.updated_at := now();
  if new.status in ('closed','spam') then
    new.closed_at := case when old.status in ('closed','spam') then old.closed_at else now() end;
  else
    new.closed_at := null;
  end if;
  if new.assigned_to is not null and new.assigned_to is distinct from old.assigned_to and not exists (
       select 1 from public.profiles p where p.id = new.assigned_to and p.status = 'approved' and p.role in ('admin','staff')) then
    raise exception 'assignee_not_staff' using errcode = '23514';
  end if;
  return new;
end $$;

-- every change of status / assignee / priority is written to the timeline (who, when, from -> to)
create or replace function private.inquiries_after_update()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  st constant jsonb := '{"new":"חדשה","in_progress":"בטיפול","waiting_customer":"ממתין ללקוח","closed":"נסגרה","spam":"ספאם"}';
  lines text[] := '{}';
  who text;
begin
  if new.status is distinct from old.status then
    lines := lines || ('סטטוס: ' || (st ->> old.status) || ' ← ' || (st ->> new.status));
  end if;
  if new.assigned_to is distinct from old.assigned_to then
    select coalesce(nullif(p.full_name, ''), p.email, 'משתמש') into who from public.profiles p where p.id = new.assigned_to;
    lines := lines || (case when new.assigned_to is null then 'השיוך בוטל' else 'שויך אל ' || coalesce(who, 'משתמש') end);
  end if;
  if new.priority is distinct from old.priority then
    lines := lines || (case when new.priority = 'high' then 'עדיפות: גבוהה' else 'עדיפות: רגילה' end);
  end if;
  if array_length(lines, 1) > 0 then
    insert into public.inquiry_notes (inquiry_id, author_id, body, kind)
    values (new.id, (select p.id from public.profiles p where p.id = (select auth.uid())), array_to_string(lines, ' · '), 'status');
  end if;
  return null;
end $$;

-- the author and the time of a note come from the login, never from the browser
create or replace function private.inquiry_notes_before_insert()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is not null then
    new.author_id := (select auth.uid());
    new.created_at := now();
  end if;
  return new;
end $$;

revoke all on function private.inquiries_before_update(), private.inquiries_after_update(), private.inquiry_notes_before_insert()
  from public, anon, authenticated;

drop trigger if exists inquiries_before_update on public.inquiries;
create trigger inquiries_before_update before update on public.inquiries
  for each row execute function private.inquiries_before_update();
drop trigger if exists inquiries_after_update on public.inquiries;
create trigger inquiries_after_update after update on public.inquiries
  for each row execute function private.inquiries_after_update();
drop trigger if exists inquiry_notes_before_insert on public.inquiry_notes;
create trigger inquiry_notes_before_insert before insert on public.inquiry_notes
  for each row execute function private.inquiry_notes_before_insert();

-- ============ 4. row level security ============
alter table public.inquiries enable row level security;
alter table public.inquiries force row level security;
alter table public.inquiry_notes enable row level security;
alter table public.inquiry_notes force row level security;

revoke all on public.inquiries, public.inquiry_notes from public, anon, authenticated;
grant select, insert, update, delete on public.inquiries, public.inquiry_notes to service_role;
grant select, delete on public.inquiries to authenticated;
grant update (status, assigned_to, priority) on public.inquiries to authenticated;
grant select on public.inquiry_notes to authenticated;
grant insert (inquiry_id, body, kind) on public.inquiry_notes to authenticated;

drop policy if exists inquiries_staff_select on public.inquiries;
create policy inquiries_staff_select on public.inquiries for select to authenticated
  using ((select private.inquiries_can('view')));
drop policy if exists inquiries_staff_update on public.inquiries;
create policy inquiries_staff_update on public.inquiries for update to authenticated
  using ((select private.inquiries_can('manage'))) with check ((select private.inquiries_can('manage')));
drop policy if exists inquiries_owner_delete on public.inquiries;
create policy inquiries_owner_delete on public.inquiries for delete to authenticated
  using ((select private.inquiries_owner()));

drop policy if exists inquiry_notes_staff_select on public.inquiry_notes;
create policy inquiry_notes_staff_select on public.inquiry_notes for select to authenticated
  using ((select private.inquiries_can('view')));
drop policy if exists inquiry_notes_staff_insert on public.inquiry_notes;
create policy inquiry_notes_staff_insert on public.inquiry_notes for insert to authenticated
  with check ((select private.inquiries_can('manage')) and kind in ('note','call','email') and author_id = (select auth.uid()));

-- ============ 5. server functions ============
-- the only way in: at most 5 inquiries per hour from one IP (counted and inserted under one lock)
create or replace function public.submit_inquiry(p jsonb)
returns integer language plpgsql security invoker set search_path = '' as $$
declare
  v_ip text := nullif(p ->> 'ip', '');
  v_number integer;
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('inquiry:' || coalesce(v_ip, ''), 0));
  if (select count(*) from public.inquiries i
       where i.ip is not distinct from v_ip and i.created_at > now() - interval '1 hour') >= 5 then
    raise exception 'inquiry_rate_limited' using errcode = 'P0001';
  end if;
  insert into public.inquiries (first_name, last_name, phone, email, city, street, building, floor, apartment, client_type,
                                contact_person, contact_role, service_type, payment_method, message, consent_privacy,
                                source_page, ip, user_agent)
  values (p ->> 'first_name', p ->> 'last_name', p ->> 'phone', p ->> 'email', p ->> 'city', p ->> 'street', p ->> 'building',
          p ->> 'floor', p ->> 'apartment', p ->> 'client_type', nullif(p ->> 'contact_person', ''), nullif(p ->> 'contact_role', ''),
          nullif(p ->> 'service_type', ''), nullif(p ->> 'payment_method', ''), p ->> 'message',
          coalesce((p ->> 'consent_privacy')::boolean, false), nullif(p ->> 'source_page', ''), v_ip, nullif(p ->> 'user_agent', ''))
  returning number into v_number;
  return v_number;
end $$;
revoke all on function public.submit_inquiry(jsonb) from public, anon, authenticated;
grant execute on function public.submit_inquiry(jsonb) to service_role;

-- retention: closed / spam inquiries are deleted after p_months (the server passes 24)
create or replace function public.inquiries_purge(p_months integer default 24)
returns integer language plpgsql security invoker set search_path = '' as $$
declare n integer;
begin
  delete from public.inquiries
   where status in ('closed','spam') and closed_at < now() - make_interval(months => greatest(coalesce(p_months, 24), 1));
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public.inquiries_purge(integer) from public, anon, authenticated;
grant execute on function public.inquiries_purge(integer) to service_role;

-- names for the "assigned to" list (staff only; no other profile data is exposed)
create or replace function public.inquiry_staff()
returns table (id uuid, name text) language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.inquiries_can('view') then
    raise exception 'not authorized' using errcode = '42501';
  end if;
  return query
    select p.id, coalesce(nullif(p.full_name, ''), p.email, u.email::text)
      from public.profiles p join auth.users u on u.id = p.id
     where p.status = 'approved' and p.role in ('admin','staff')
       and coalesce(to_jsonb(p) ->> 'contractors_access', 'manage') <> 'none'
     order by 2;
end $$;
revoke all on function public.inquiry_staff() from public, anon;
grant execute on function public.inquiry_staff() to authenticated;

notify pgrst, 'reload schema';

commit;

-- result: the tables exist with row level security, and who the delete permission belongs to
select 'inquiries ready' as result,
       (select count(*) from pg_policies where schemaname = 'public' and tablename in ('inquiries','inquiry_notes')) as policies,
       (select count(*) from pg_class where oid in ('public.inquiries'::regclass, 'public.inquiry_notes'::regclass)
          and relrowsecurity and relforcerowsecurity) as tables_protected,
       exists (select 1 from auth.users u join public.profiles p on p.id = u.id
                where lower(u.email) = 'gadmivnim.website@gmail.com' and p.role = 'admin' and p.status = 'approved') as owner_account_found;
