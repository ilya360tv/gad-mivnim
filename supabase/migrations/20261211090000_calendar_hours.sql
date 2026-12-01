-- Visit calendar (inquiries.html, tab "יומן ביקורים"): editable working hours + SMS in the "send the time to the customer" box.
-- Run ONCE in the Supabase SQL editor, AFTER 20261210090000_notify_sms.sql. Safe to re-run. One transaction.
--
--   calendar_hours        one row per weekday (0 = Sunday ... 5 = Friday; no Saturday). Both times empty = day off.
--                         read: inquiries_access 'view' or higher. change: 'manage'. anon: nothing.
--   visit_notifications   also keeps the prepared SMS text. Nothing is sent by SMS automatically.
-- Existing inquiries and visits are not changed.

begin;

do $$
begin
  if to_regclass('public.visit_notifications') is null or to_regprocedure('private.inquiries_can(text)') is null then
    raise exception 'run 20261207090000_visits.sql first - nothing was changed';
  end if;
end $$;

-- ============ 1. working hours ============
create table if not exists public.calendar_hours (
  weekday smallint primary key check (weekday between 0 and 5),
  opens   time,
  closes  time,
  constraint calendar_hours_range check (
    (opens is null and closes is null) or (opens is not null and closes is not null and opens < closes))
);

-- defaults (hours you already changed are kept when the file is run again)
insert into public.calendar_hours (weekday, opens, closes) values
  (0, '08:00', '19:00'), (1, '08:00', '19:00'), (2, '08:00', '19:00'),
  (3, '08:00', '19:00'), (4, '08:00', '19:00'), (5, '08:00', '13:00')
on conflict (weekday) do nothing;

alter table public.calendar_hours enable row level security;
alter table public.calendar_hours force row level security;

revoke all on public.calendar_hours from public, anon, authenticated;
grant select, insert, update, delete on public.calendar_hours to service_role;
grant select on public.calendar_hours to authenticated;
grant insert (weekday, opens, closes), update (weekday, opens, closes) on public.calendar_hours to authenticated;

drop policy if exists calendar_hours_staff_select on public.calendar_hours;
create policy calendar_hours_staff_select on public.calendar_hours for select to authenticated
  using ((select private.inquiries_can('view')));
drop policy if exists calendar_hours_staff_insert on public.calendar_hours;
create policy calendar_hours_staff_insert on public.calendar_hours for insert to authenticated
  with check ((select private.inquiries_can('manage')));
drop policy if exists calendar_hours_staff_update on public.calendar_hours;
create policy calendar_hours_staff_update on public.calendar_hours for update to authenticated
  using ((select private.inquiries_can('manage'))) with check ((select private.inquiries_can('manage')));

-- ============ 2. SMS in the list of customer messages ============
alter table public.visit_notifications drop constraint if exists visit_notifications_channel_check;
alter table public.visit_notifications add constraint visit_notifications_channel_check
  check (channel in ('email','whatsapp','sms'));

notify pgrst, 'reload schema';

commit;

-- result: calendar ready, 6 days, protected = true
select 'calendar ready' as result,
       (select count(*) from public.calendar_hours) as days,
       (select relrowsecurity and relforcerowsecurity from pg_class where oid = 'public.calendar_hours'::regclass) as protected;
