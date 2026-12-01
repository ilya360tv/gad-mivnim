-- Every new inquiry is assigned to the owner account unless an assignee is already set.
-- RECORD ONLY: this SQL was already run by hand in the Supabase SQL editor on 2026-12-01 (before 20261207090000_visits.sql).
-- Do not run it again on the live project. (The one-time update of the inquiries that existed then is not part of this file.)

create or replace function private.inquiries_default_assignee()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.assigned_to is null then
    new.assigned_to := (select u.id from auth.users u where lower(u.email) = 'gadmivnim.website@gmail.com' limit 1);
  end if;
  return new;
end $$;
revoke all on function private.inquiries_default_assignee() from public, anon, authenticated;
drop trigger if exists inquiries_default_assignee on public.inquiries;
create trigger inquiries_default_assignee before insert on public.inquiries
  for each row execute function private.inquiries_default_assignee();
