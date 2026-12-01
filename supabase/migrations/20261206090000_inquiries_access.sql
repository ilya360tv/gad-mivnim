-- Separate permission for "מערכת ניהול פניות" (inquiries.html): profiles.inquiries_access.
-- Run ONCE in the Supabase SQL editor, AFTER 20261205090000_inquiries.sql. Safe to re-run. Everything is inside one transaction.
--
--   inquiries_access   none    no access (default for everyone, including other admins)
--                      view    sees inquiries and their history
--                      manage  view + status / assignee / priority + notes
--   owner (gadmivnim.website@gmail.com)   always manage, the only one who may delete and who may change inquiries_access
--   contractors can never hold it. Suspended users have no access.

begin;

do $$
begin
  if to_regclass('public.inquiries') is null or to_regprocedure('private.inquiries_owner()') is null then
    raise exception 'run 20261205090000_inquiries.sql first - nothing was changed';
  end if;
end $$;

-- ============ 1. column ============
alter table public.profiles add column if not exists inquiries_access text not null default 'none';
alter table public.profiles drop constraint if exists profiles_inquiries_access_check;
alter table public.profiles add constraint profiles_inquiries_access_check check (inquiries_access in ('none','view','manage'));
alter table public.profiles drop constraint if exists profiles_inquiries_staff_only;
alter table public.profiles add constraint profiles_inquiries_staff_only
  check (role in ('admin','editor','staff') or inquiries_access = 'none');

-- ============ 2. only the owner changes it (the server uses the service key and checks the owner itself) ============
create or replace function private.guard_inquiries_access()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is not null
     and ((tg_op = 'INSERT' and new.inquiries_access <> 'none')
       or (tg_op = 'UPDATE' and new.inquiries_access is distinct from old.inquiries_access))
     and not private.inquiries_owner() then
    raise exception 'inquiries_access_owner_only' using errcode = '42501';
  end if;
  return new;
end $$;
revoke all on function private.guard_inquiries_access() from public, anon, authenticated;
drop trigger if exists guard_inquiries_access on public.profiles;

update public.profiles set inquiries_access = 'manage'
 where role in ('admin','staff')
   and id in (select u.id from auth.users u where lower(u.email) = 'gadmivnim.website@gmail.com');

create trigger guard_inquiries_access before insert or update on public.profiles
  for each row execute function private.guard_inquiries_access();

-- ============ 3. the permission the row level security uses ============
create or replace function private.inquiries_level()
returns text language plpgsql stable security definer set search_path = '' as $$
declare v text;
begin
  if private.inquiries_owner() then return 'manage'; end if;
  select p.inquiries_access into v from public.profiles p
   where p.id = (select auth.uid()) and p.status = 'approved' and p.role in ('admin','editor','staff');
  return coalesce(v, 'none');
end $$;
revoke all on function private.inquiries_level() from public, anon, authenticated;

-- same name as before, so the policies of 20261205090000 now follow the new column
create or replace function private.inquiries_can(p_level text)
returns boolean language plpgsql stable security definer set search_path = '' as $$
begin
  if p_level is null or p_level not in ('view','manage') then return false; end if;
  return array_position(array['none','view','manage'], private.inquiries_level()) >= array_position(array['none','view','manage'], p_level);
end $$;

-- what the signed-in user may do (for the screens; the database enforces it anyway)
create or replace function public.my_inquiry_access()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('level', private.inquiries_level(), 'owner', private.inquiries_owner());
$$;
revoke all on function public.my_inquiry_access() from public, anon;
grant execute on function public.my_inquiry_access() to authenticated;

-- ============ 4. "assigned to": only people who can see inquiries ============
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
       select 1 from public.profiles p where p.id = new.assigned_to and p.status = 'approved'
          and p.role in ('admin','editor','staff') and p.inquiries_access <> 'none') then
    raise exception 'assignee_without_access' using errcode = '23514';
  end if;
  return new;
end $$;

create or replace function public.inquiry_staff()
returns table (id uuid, name text) language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.inquiries_can('view') then
    raise exception 'not authorized' using errcode = '42501';
  end if;
  return query
    select p.id, coalesce(nullif(p.full_name, ''), p.email, u.email::text)
      from public.profiles p join auth.users u on u.id = p.id
     where p.status = 'approved' and p.role in ('admin','editor','staff') and p.inquiries_access <> 'none'
     order by 2;
end $$;
revoke all on function public.inquiry_staff() from public, anon;
grant execute on function public.inquiry_staff() to authenticated;

notify pgrst, 'reload schema';

commit;

-- result: every staff account and its access to inquiries (the owner must show: manage)
select u.email, p.role, p.status, p.inquiries_access
from public.profiles p join auth.users u on u.id = p.id
where p.role in ('admin','editor','staff')
order by (p.inquiries_access = 'manage') desc, u.email;
