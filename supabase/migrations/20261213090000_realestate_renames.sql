-- Real-estate partnerships: new names (TAMA, urban renewal) + new card "combination deals & construction".
-- Run once in the Supabase SQL editor. Safe to run again.
begin;

update public.page_blocks set value_he = 'תמ"א', value_en = 'TAMA', value_ru = 'ТАМА', value_fr = 'TAMA'
 where key in ('c31', 'tn_fld_tama');
update public.page_blocks set value_he = 'התחדשות עירונית', value_en = 'Urban Renewal', value_ru = 'Городское обновление', value_fr = 'Renouvellement urbain'
 where key = 'c32';

insert into public.page_blocks (key, page, type, value_he, value_en, value_ru, value_fr, image_path, image_alt, status, sort_order) values
  ('c33', 'real-estate', 'text', 'קומבינציות ובנייה', 'Combination Deals & Construction', 'Комбинированные сделки и строительство', 'Combinaisons et construction', null, null, 'published', 8),
  ('c33s', 'real-estate', 'text', 'קרקע שלכם, בנייה שלנו – כולם מרוויחים', 'Your land, our construction – everyone wins', 'Ваша земля, наша стройка — выигрывают все', 'Votre terrain, notre construction – tout le monde y gagne', null, null, 'published', 9),
  ('img.real-estate.3', 'real-estate', 'image', null, null, null, null, 'images/image37.jpeg', 'חטיבת שותפויות נדל"ן – תמונה 3', 'published', 1010)
on conflict (key) do nothing;

update public.job_roles set
  advantages_he = array_replace(advantages_he, 'ניסיון בפרויקטי תמ"א 38 / פינוי בינוי', 'ניסיון בפרויקטי תמ"א / התחדשות עירונית'),
  i18n = replace(replace(replace(replace(i18n::text,
    'TAMA 38 / urban renewal', 'TAMA / urban renewal'),
    'ТАМА 38 / «снос и застройка»', 'ТАМА / городского обновления'),
    'TAMA 38 / rénovation urbaine', 'TAMA / renouvellement urbain'),
    'ТАМА 38', 'ТАМА')::jsonb
 where slug = 'r1';

update public.podcast_episodes set
  title_he = replace(title_he, 'תמ"א 38 ופינוי בינוי', 'תמ"א והתחדשות עירונית'),
  i18n = replace(replace(replace(i18n::text,
    'TAMA 38', 'TAMA'),
    'ТАМА 38 и «снос-строительство» — что', 'ТАМА и городское обновление — что'),
    'ТАМА 38 и «снос-строительство»', 'ТАМА и городского обновления')::jsonb
 where slug = 'ep-3';

update public.podcast_episodes set
  description_he = replace(description_he, 'תמ"א ופינוי בינוי', 'תמ"א והתחדשות עירונית'),
  i18n = replace(replace(i18n::text,
    'TAMA 38', 'TAMA'),
    'ТАМА 38 и «снос-строительство»', 'ТАМА и городского обновления')::jsonb
 where slug = 'ep-17';

commit;

-- check: should return 0
select
  (select count(*) from public.page_blocks p where to_jsonb(p)::text ~ 'פינוי בינוי|תמ\+"א 38|TAMA 38|ТАМА 38')
+ (select count(*) from public.job_roles j where to_jsonb(j)::text ~ 'פינוי בינוי|תמ\+"א 38|TAMA 38|ТАМА 38')
+ (select count(*) from public.podcast_episodes e where to_jsonb(e)::text ~ 'פינוי בינוי|תמ\+"א 38|TAMA 38|ТАМА 38') as old_names_left;
