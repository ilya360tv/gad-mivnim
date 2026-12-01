alter table public.inquiries add column if not exists notify_sms boolean not null default false, drop constraint if exists inquiries_notify_one;
