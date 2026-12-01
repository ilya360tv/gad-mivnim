-- Contact form: "when is a visit convenient for you?" - preferred dates and parts of the day (optional).
-- Run ONCE in the Supabase SQL editor, AFTER 20261207090000_visits.sql. Safe to re-run. One transaction.
-- Your own triggers on public.inquiries (default assignee) are not touched.

begin;

do $$
begin
  if to_regclass('public.visits') is null then
    raise exception 'run 20261207090000_visits.sql first - nothing was changed';
  end if;
end $$;

alter table public.inquiries add column if not exists preferred_dates date[] not null default '{}';
alter table public.inquiries add column if not exists preferred_times text[] not null default '{}';
alter table public.inquiries drop constraint if exists inquiries_preferred_dates_max;
alter table public.inquiries add constraint inquiries_preferred_dates_max check (cardinality(preferred_dates) <= 3);
alter table public.inquiries drop constraint if exists inquiries_preferred_times_known;
alter table public.inquiries add constraint inquiries_preferred_times_known
  check (cardinality(preferred_times) <= 3 and preferred_times <@ array['morning','noon','afternoon']);

-- the only way in (same function as before, plus the two new fields)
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
                                source_page, ip, user_agent, notify_email, notify_whatsapp, preferred_dates, preferred_times)
  values (p ->> 'first_name', p ->> 'last_name', p ->> 'phone', p ->> 'email', p ->> 'city', p ->> 'street', p ->> 'building',
          p ->> 'floor', p ->> 'apartment', p ->> 'client_type', nullif(p ->> 'contact_person', ''), nullif(p ->> 'contact_role', ''),
          nullif(p ->> 'service_type', ''), nullif(p ->> 'payment_method', ''), p ->> 'message',
          coalesce((p ->> 'consent_privacy')::boolean, false), nullif(p ->> 'source_page', ''), v_ip, nullif(p ->> 'user_agent', ''),
          coalesce((p ->> 'notify_email')::boolean, true), coalesce((p ->> 'notify_whatsapp')::boolean, false),
          array(select d.value::date from jsonb_array_elements_text(coalesce(p -> 'preferred_dates', '[]'::jsonb)) with ordinality as d(value, n) order by d.n),
          array(select t.value from jsonb_array_elements_text(coalesce(p -> 'preferred_times', '[]'::jsonb)) with ordinality as t(value, n) order by t.n))
  returning number into v_number;
  return v_number;
end $$;
revoke all on function public.submit_inquiry(jsonb) from public, anon, authenticated;
grant execute on function public.submit_inquiry(jsonb) to service_role;

notify pgrst, 'reload schema';

commit;

-- result: both columns exist
select 'preferred times ready' as result,
       (select count(*) from information_schema.columns
         where table_schema = 'public' and table_name = 'inquiries' and column_name in ('preferred_dates','preferred_times')) as new_columns;
