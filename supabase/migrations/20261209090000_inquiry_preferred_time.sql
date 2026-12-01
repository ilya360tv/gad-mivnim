-- Contact form: one optional choice "when should the consultant arrive?" -> inquiries.preferred_time
-- ('morning' 09:00-12:00 | 'noon' 12:00-15:00 | 'afternoon' 15:00-18:00 | null).
-- Replaces the preferred date / time-slot fields of 20261208090000: their columns are dropped ONLY if no inquiry holds a value in them.
-- Run ONCE in the Supabase SQL editor, AFTER 20261208090000_inquiry_preferred_times.sql. Safe to re-run. One transaction.
-- Your own triggers on public.inquiries (default assignee) are not touched.

begin;

do $$
begin
  if to_regclass('public.visits') is null then
    raise exception 'run 20261207090000_visits.sql first - nothing was changed';
  end if;
end $$;

alter table public.inquiries add column if not exists preferred_time text;
alter table public.inquiries drop constraint if exists inquiries_preferred_time_known;
alter table public.inquiries add constraint inquiries_preferred_time_known check (preferred_time in ('morning','noon','afternoon'));

-- the only way in (same function as before, with preferred_time instead of the date / time-slot lists)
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
                                source_page, ip, user_agent, notify_email, notify_whatsapp, preferred_time)
  values (p ->> 'first_name', p ->> 'last_name', p ->> 'phone', p ->> 'email', p ->> 'city', p ->> 'street', p ->> 'building',
          p ->> 'floor', p ->> 'apartment', p ->> 'client_type', nullif(p ->> 'contact_person', ''), nullif(p ->> 'contact_role', ''),
          nullif(p ->> 'service_type', ''), nullif(p ->> 'payment_method', ''), p ->> 'message',
          coalesce((p ->> 'consent_privacy')::boolean, false), nullif(p ->> 'source_page', ''), v_ip, nullif(p ->> 'user_agent', ''),
          coalesce((p ->> 'notify_email')::boolean, true), coalesce((p ->> 'notify_whatsapp')::boolean, false),
          nullif(p ->> 'preferred_time', ''))
  returning number into v_number;
  return v_number;
end $$;
revoke all on function public.submit_inquiry(jsonb) from public, anon, authenticated;
grant execute on function public.submit_inquiry(jsonb) to service_role;

-- the old columns: removed only when they are empty in every inquiry
do $$
declare
  c text;
  used boolean;
begin
  foreach c in array array['preferred_dates','preferred_times'] loop
    if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'inquiries' and column_name = c) then
      execute format('select exists (select 1 from public.inquiries where cardinality(%I) > 0)', c) into used;
      if not used then
        execute format('alter table public.inquiries drop column %I', c);
      end if;
    end if;
  end loop;
end $$;

notify pgrst, 'reload schema';

commit;

-- result: old_columns_kept should be empty (null). If not, the inquiries listed still hold old values:
-- delete those test inquiries (or tell Claude), then run this file again.
select 'preferred time ready' as result,
       exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'inquiries' and column_name = 'preferred_time') as new_column,
       (select string_agg(column_name, ', ' order by column_name) from information_schema.columns
         where table_schema = 'public' and table_name = 'inquiries' and column_name in ('preferred_dates','preferred_times')) as old_columns_kept,
       (select string_agg('#' || i.number, ', ' order by i.number) from public.inquiries i
         where coalesce(to_jsonb(i) -> 'preferred_dates', '[]'::jsonb) <> '[]'::jsonb
            or coalesce(to_jsonb(i) -> 'preferred_times', '[]'::jsonb) <> '[]'::jsonb) as inquiries_with_old_values;
