-- Background-music playlist managed from content.html ("מוזיקה" tab). Run ONCE in the Supabase SQL editor. Safe to re-run.
-- Everything is one transaction: if any step fails, nothing changes.
--
--   public.music_tracks   id, title, file_path, duration_sec, sort_order, active, created_by, created_at, rights_confirmed
--   public bucket         site-music  (MP3 / M4A, max 15 MB; files are uploaded through /api/upload-url, which checks the real bytes)
--   cms_public()          now also returns 'music_tracks' (active rows only, by sort_order) - the site player reads the playlist from there
--
-- Permissions (same levels as the other CMS tables):
--   site_access 'view'    sees all tracks (also inactive ones)
--   site_access 'edit'    adds tracks and edits tracks that are NOT active (drafts); cannot activate
--   site_access 'publish' activates / deactivates / reorders / deletes
--   public (anon)         reads only active tracks
--
-- Works BOTH before and after 20261202090000_staff_permissions.sql: private.music_can() uses private.site_can() when it exists,
-- otherwise the older model (private.is_editor() = view/edit, private.can_publish() = publish).
--
-- file_path: 'media/music/<file>' = already served by Vercel (the 3 imported songs);
--            'music/<uuid>.mp3|m4a' = in the Supabase bucket until the hourly GitHub Action compresses it and moves it to Vercel.

begin;

-- ============ 1. permission helper ============
create or replace function private.music_can(p_level text)
returns boolean language plpgsql stable security definer set search_path = ''
as $$
declare r boolean;
begin
  if p_level not in ('view','edit','publish') then return false; end if;
  if to_regprocedure('private.site_can(text)') is not null then
    execute 'select private.site_can($1)' into r using p_level;
    return coalesce(r, false);
  end if;
  if p_level = 'publish' then return coalesce(private.can_publish(), false); end if;
  return coalesce(private.can_publish(), false) or coalesce(private.is_editor(), false);
end $$;
revoke all on function private.music_can(text) from public, anon, authenticated;
grant execute on function private.music_can(text) to authenticated;

-- ============ 2. table ============
create table if not exists public.music_tracks (
  id               uuid primary key default gen_random_uuid(),
  title            text not null check (char_length(title) between 1 and 120),
  file_path        text not null check (file_path ~ '^(media/music/[^/]+\.(mp3|m4a)|music/[0-9a-f-]{36}\.(mp3|m4a))$'),
  duration_sec     integer null check (duration_sec is null or duration_sec between 1 and 7200),
  sort_order       integer not null default 0,
  active           boolean not null default false,
  created_by       uuid null default auth.uid() references auth.users (id) on delete set null,
  created_at       timestamptz not null default now(),
  rights_confirmed boolean not null default false
);
create index if not exists music_tracks_sort_idx on public.music_tracks (sort_order, created_at);

alter table public.music_tracks enable row level security;
alter table public.music_tracks force row level security;
revoke all on public.music_tracks from anon, authenticated;
grant select on public.music_tracks to anon, authenticated;
grant insert, update, delete on public.music_tracks to authenticated;

drop policy if exists music_public_select on public.music_tracks;
create policy music_public_select on public.music_tracks for select to anon, authenticated using (active);

drop policy if exists music_staff_select on public.music_tracks;
create policy music_staff_select on public.music_tracks for select to authenticated
  using ((select private.music_can('view')));

-- a new track needs the rights confirmation (the checkbox in the admin screen); edit-level staff can only add inactive ones
drop policy if exists music_staff_insert on public.music_tracks;
create policy music_staff_insert on public.music_tracks for insert to authenticated
  with check (rights_confirmed and ((select private.music_can('publish')) or ((select private.music_can('edit')) and not active)));

drop policy if exists music_staff_update on public.music_tracks;
create policy music_staff_update on public.music_tracks for update to authenticated
  using ((select private.music_can('publish')) or ((select private.music_can('edit')) and not active))
  with check ((select private.music_can('publish')) or ((select private.music_can('edit')) and not active));

drop policy if exists music_staff_delete on public.music_tracks;
create policy music_staff_delete on public.music_tracks for delete to authenticated
  using ((select private.music_can('publish')));

-- a track can never be switched ON without a confirmed right to play it (the 3 imported songs, already on, can still be reordered / renamed / switched off)
create or replace function private.music_guard_rights()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.active and not new.rights_confirmed and (tg_op = 'INSERT' or not old.active) then
    raise exception 'rights_not_confirmed' using errcode = '23514';
  end if;
  return new;
end $$;
drop trigger if exists music_guard_rights on public.music_tracks;
create trigger music_guard_rights before insert or update on public.music_tracks
  for each row execute function private.music_guard_rights();

-- ============ 3. storage: public-read bucket. Uploads go through the server (signed URL), so there is no insert policy ============
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('site-music', 'site-music', true, 15728640, array['audio/mpeg','audio/mp3','audio/mp4','audio/x-m4a','audio/m4a'])
on conflict (id) do update set public = true,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- ============ 4. the one public request also carries the active playlist ============
create or replace function public.cms_public()
returns jsonb language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'podcast_episodes', coalesce((select jsonb_agg(to_jsonb(t) - 'updated_by' || jsonb_build_object('edited', t.updated_by is not null) order by t.sort_order, t.created_at) from public.podcast_episodes t), '[]'::jsonb),
    'projects', coalesce((select jsonb_agg(to_jsonb(t) - 'updated_by' || jsonb_build_object('edited', t.updated_by is not null) order by t.sort_order, t.created_at) from public.projects t), '[]'::jsonb),
    'in_progress', coalesce((select jsonb_agg(to_jsonb(t) - 'updated_by' || jsonb_build_object('edited', t.updated_by is not null) order by t.sort_order, t.created_at) from public.in_progress t), '[]'::jsonb),
    'partners', coalesce((select jsonb_agg(to_jsonb(t) - 'updated_by' || jsonb_build_object('edited', t.updated_by is not null) order by t.sort_order, t.created_at) from public.partners t), '[]'::jsonb),
    'info_articles', coalesce((select jsonb_agg(to_jsonb(t) - 'updated_by' || jsonb_build_object('edited', t.updated_by is not null) order by t.sort_order, t.created_at) from public.info_articles t), '[]'::jsonb),
    'job_roles', coalesce((select jsonb_agg(to_jsonb(t) - 'updated_by' || jsonb_build_object('edited', t.updated_by is not null) order by t.sort_order, t.created_at) from public.job_roles t), '[]'::jsonb),
    'gallery_items', coalesce((select jsonb_agg(to_jsonb(t) - 'updated_by' || jsonb_build_object('edited', t.updated_by is not null) order by t.sort_order, t.created_at) from public.gallery_items t), '[]'::jsonb),
    'page_blocks', coalesce((select jsonb_agg(jsonb_build_object('key', t.key, 'type', t.type, 'value_he', t.value_he, 'value_en', t.value_en, 'value_ru', t.value_ru,
        'value_fr', t.value_fr, 'image_path', t.image_path, 'image_alt', t.image_alt) order by t.sort_order) from public.page_blocks t where t.updated_by is not null), '[]'::jsonb),
    'music_tracks', coalesce((select jsonb_agg(jsonb_build_object('id', t.id, 'title', t.title, 'file_path', t.file_path, 'duration_sec', t.duration_sec) order by t.sort_order, t.created_at) from public.music_tracks t where t.active), '[]'::jsonb)
  );
$$;
revoke all on function public.cms_public() from public;
grant execute on function public.cms_public() to anon, authenticated;

-- ============ 5. one-time import of the songs that are in media/music now ============
-- They stay ACTIVE so the site keeps playing them, but rights_confirmed = false: nobody has confirmed the right to play them yet
-- (the titles say they are covers of known songs). The admin screen shows a warning on them.
-- (the trigger above would block this insert, so it is switched off for the import only)
alter table public.music_tracks disable trigger music_guard_rights;
insert into public.music_tracks (title, file_path, duration_sec, sort_order, active, rights_confirmed)
select v.title, v.file_path, v.duration_sec, v.sort_order, true, false
from (values
  ('Hopelessly Devoted to You (Acoustic)', 'media/music/Hopelessly Devoted to You Acoustic Version Un Seul Destin Originally by Olivia Newton-John (1).mp3', 205, 1),
  ('Stand by Me (Acoustic)',               'media/music/Stand by Me Acoustic Version Un Seul Destin Cover Me by Arik Tomer Originally by Ben E. King.mp3', 192, 2),
  ('Voyage voyage (Acoustic)',             'media/music/Voyage voyage Acoustic Version Un Seul Destin Cover Me by Arik Tomer Originally by Desireless.mp3', 265, 3)
) as v (title, file_path, duration_sec, sort_order)
where not exists (select 1 from public.music_tracks m where m.file_path = v.file_path);
alter table public.music_tracks enable trigger music_guard_rights;

commit;
