-- Visit scheduling and customer notifications (TASK-visits.md).
-- Run ONCE in the Supabase SQL editor, AFTER 20261206090000_inquiries_access.sql. Safe to re-run. One transaction.
--
--   visits / visit_notifications   read: inquiries_access 'view' or higher. Written only by the server (after it checks 'manage').
--   anon                           nothing. The customer page reaches a visit only through the server, with the link's token.
--   inquiries                      new customer choice notify_email / notify_whatsapp, new status 'visit_scheduled'.
-- Triggers you added yourself on public.inquiries are not touched.

begin;

do $$
begin
  if to_regclass('public.inquiries') is null or to_regprocedure('private.inquiries_level()') is null then
    raise exception 'run 20261205090000_inquiries.sql and 20261206090000_inquiries_access.sql first - nothing was changed';
  end if;
end $$;

-- ============ 1. inquiries ============
alter table public.inquiries add column if not exists notify_email    boolean not null default true;
alter table public.inquiries add column if not exists notify_whatsapp boolean not null default false;
alter table public.inquiries drop constraint if exists inquiries_notify_one;
alter table public.inquiries add constraint inquiries_notify_one check (notify_email or notify_whatsapp);
alter table public.inquiries drop constraint if exists inquiries_status_check;
alter table public.inquiries add constraint inquiries_status_check
  check (status in ('new','in_progress','waiting_customer','visit_scheduled','closed','spam'));

-- the timeline knows the new status
create or replace function private.inquiries_after_update()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  st constant jsonb := '{"new":"חדשה","in_progress":"בטיפול","waiting_customer":"ממתין ללקוח","visit_scheduled":"ביקור נקבע","closed":"נסגרה","spam":"ספאם"}';
  lines text[] := '{}';
  who text;
begin
  if new.status is distinct from old.status then
    lines := lines || ('סטטוס: ' || coalesce(st ->> old.status, old.status) || ' ← ' || coalesce(st ->> new.status, new.status));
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

-- the only way in (same function as before, plus the customer's choice of channels)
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
                                source_page, ip, user_agent, notify_email, notify_whatsapp)
  values (p ->> 'first_name', p ->> 'last_name', p ->> 'phone', p ->> 'email', p ->> 'city', p ->> 'street', p ->> 'building',
          p ->> 'floor', p ->> 'apartment', p ->> 'client_type', nullif(p ->> 'contact_person', ''), nullif(p ->> 'contact_role', ''),
          nullif(p ->> 'service_type', ''), nullif(p ->> 'payment_method', ''), p ->> 'message',
          coalesce((p ->> 'consent_privacy')::boolean, false), nullif(p ->> 'source_page', ''), v_ip, nullif(p ->> 'user_agent', ''),
          coalesce((p ->> 'notify_email')::boolean, true), coalesce((p ->> 'notify_whatsapp')::boolean, false))
  returning number into v_number;
  return v_number;
end $$;
revoke all on function public.submit_inquiry(jsonb) from public, anon, authenticated;
grant execute on function public.submit_inquiry(jsonb) to service_role;

-- ============ 2. visits ============
create table if not exists public.visits (
  id                uuid primary key default gen_random_uuid(),
  inquiry_id        uuid not null references public.inquiries(id) on delete cascade,
  starts_at         timestamptz not null,
  duration_min      integer not null default 60 check (duration_min between 15 and 480),
  consultant        text not null check (char_length(consultant) between 1 and 80),
  address           text not null check (char_length(address) between 1 and 300),
  status            text not null default 'scheduled' check (status in ('scheduled','rescheduled','cancelled','done')),
  sequence          integer not null default 0,                 -- calendar file update counter
  created_by        uuid references public.profiles(id) on delete set null,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  customer_token    text not null unique check (char_length(customer_token) >= 32),
  customer_response text not null default 'none' check (customer_response in ('none','confirmed','change_requested')),
  customer_note     text check (char_length(customer_note) <= 500),
  responded_at      timestamptz,
  reminded_for      timestamptz
);
create unique index if not exists visits_one_active on public.visits (inquiry_id) where status in ('scheduled','rescheduled');
create index if not exists visits_starts_idx  on public.visits (starts_at);
create index if not exists visits_inquiry_idx on public.visits (inquiry_id);

create table if not exists public.visit_notifications (
  id           uuid primary key default gen_random_uuid(),
  visit_id     uuid not null references public.visits(id) on delete cascade,
  channel      text not null check (channel in ('email','whatsapp')),
  kind         text not null check (kind in ('scheduled','rescheduled','cancelled','reminder')),
  status       text not null check (status in ('sent','demo','failed')),
  message_text text not null check (char_length(message_text) between 1 and 4000),
  created_at   timestamptz not null default now(),
  error        text check (char_length(error) <= 300)
);
create index if not exists visit_notifications_visit_idx on public.visit_notifications (visit_id, created_at);

-- hits on the customer link, for the rate limit (rows older than a day are removed)
create table if not exists public.visit_link_hits (
  id         bigint generated always as identity primary key,
  ip         text not null check (char_length(ip) <= 64),
  kind       text not null check (kind in ('view','respond')),
  created_at timestamptz not null default now()
);
create index if not exists visit_link_hits_idx on public.visit_link_hits (ip, kind, created_at);

-- ============ 3. row level security ============
alter table public.visits              enable row level security;
alter table public.visits              force row level security;
alter table public.visit_notifications enable row level security;
alter table public.visit_notifications force row level security;
alter table public.visit_link_hits     enable row level security;
alter table public.visit_link_hits     force row level security;

revoke all on public.visits, public.visit_notifications, public.visit_link_hits from public, anon, authenticated;
grant select, insert, update, delete on public.visits, public.visit_notifications, public.visit_link_hits to service_role;
-- the screen reads everything except the customer's link token
grant select (id, inquiry_id, starts_at, duration_min, consultant, address, status, sequence, created_by, created_at, updated_at,
              customer_response, customer_note, responded_at, reminded_for) on public.visits to authenticated;
grant select on public.visit_notifications to authenticated;

drop policy if exists visits_staff_select on public.visits;
create policy visits_staff_select on public.visits for select to authenticated
  using ((select private.inquiries_can('view')));
drop policy if exists visit_notifications_staff_select on public.visit_notifications;
create policy visit_notifications_staff_select on public.visit_notifications for select to authenticated
  using ((select private.inquiries_can('view')));

-- ============ 4. server functions ============
create or replace function public.visit_link_allow(p_ip text, p_kind text, p_limit integer)
returns boolean language plpgsql security invoker set search_path = '' as $$
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('visit:' || p_kind || ':' || p_ip, 0));
  delete from public.visit_link_hits where created_at < now() - interval '1 day';
  if (select count(*) from public.visit_link_hits h
       where h.ip = p_ip and h.kind = p_kind and h.created_at > now() - interval '1 hour') >= p_limit then
    return false;
  end if;
  insert into public.visit_link_hits (ip, kind) values (p_ip, p_kind);
  return true;
end $$;
revoke all on function public.visit_link_allow(text, text, integer) from public, anon, authenticated;
grant execute on function public.visit_link_allow(text, text, integer) to service_role;

-- takes tomorrow's visits that were not reminded for their current time (each is returned once)
create or replace function public.visits_claim_reminders(p_from timestamptz, p_to timestamptz)
returns setof public.visits language sql security invoker set search_path = '' as $$
  update public.visits v set reminded_for = v.starts_at
   where v.status in ('scheduled','rescheduled') and v.starts_at >= p_from and v.starts_at < p_to
     and v.reminded_for is distinct from v.starts_at
  returning v.*;
$$;
revoke all on function public.visits_claim_reminders(timestamptz, timestamptz) from public, anon, authenticated;
grant execute on function public.visits_claim_reminders(timestamptz, timestamptz) to service_role;

notify pgrst, 'reload schema';

commit;

-- result: confirmation, and (column your_trigger_sql) the triggers you added yourself - copy that cell back to Claude for the record
select 'visits ready' as result,
       (select count(*) from pg_class where oid in ('public.visits'::regclass, 'public.visit_notifications'::regclass, 'public.visit_link_hits'::regclass)
          and relrowsecurity and relforcerowsecurity) as tables_protected,
       (select string_agg(pg_get_functiondef(t.tgfoid) || ';' || chr(10) || pg_get_triggerdef(t.oid) || ';', chr(10) || chr(10) order by t.tgname)
          from pg_trigger t
         where t.tgrelid = 'public.inquiries'::regclass and not t.tgisinternal
           and t.tgname not in ('inquiries_before_update','inquiries_after_update')) as your_trigger_sql;
