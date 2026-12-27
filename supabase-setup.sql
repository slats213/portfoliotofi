-- PORTFOLIO STUDIO — безопасная настройка базы и хранилища.
-- Можно запускать повторно. Публичный просмотр сайта остаётся доступен всем.
-- Изменять публикации и загружать файлы сможет только владелец с указанным UUID.

create extension if not exists pgcrypto;

create table if not exists public.portfolio_items (
  id uuid primary key default gen_random_uuid(),
  section_id integer not null check (section_id between 1 and 15),
  title text not null,
  description text not null default '',
  type text not null check (type in ('image','video','doc','about')),
  media_urls jsonb not null default '[]'::jsonb,
  external_url text,
  created_at timestamptz not null default now()
);

alter table public.portfolio_items enable row level security;
drop policy if exists "Public can read portfolio" on public.portfolio_items;
create policy "Public can read portfolio" on public.portfolio_items for select using (true);
drop policy if exists "Signed-in owner can insert" on public.portfolio_items;
drop policy if exists "Signed-in owner can update" on public.portfolio_items;
drop policy if exists "Signed-in owner can delete" on public.portfolio_items;
drop policy if exists "Only portfolio owner can insert" on public.portfolio_items;
drop policy if exists "Only portfolio owner can update" on public.portfolio_items;
drop policy if exists "Only portfolio owner can delete" on public.portfolio_items;
create policy "Only portfolio owner can insert" on public.portfolio_items for insert to authenticated
  with check (auth.uid() = 'f27d497d-2c98-4df6-8961-e0b27b90c9dd'::uuid);
create policy "Only portfolio owner can update" on public.portfolio_items for update to authenticated
  using (auth.uid() = 'f27d497d-2c98-4df6-8961-e0b27b90c9dd'::uuid) with check (auth.uid() = 'f27d497d-2c98-4df6-8961-e0b27b90c9dd'::uuid);
create policy "Only portfolio owner can delete" on public.portfolio_items for delete to authenticated
  using (auth.uid() = 'f27d497d-2c98-4df6-8961-e0b27b90c9dd'::uuid);

insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('portfolio-media','portfolio-media',true,8388608,array['image/jpeg','image/png','image/webp','image/gif','image/avif'])
on conflict (id) do update set public=true,file_size_limit=8388608,allowed_mime_types=excluded.allowed_mime_types;

drop policy if exists "Public can view portfolio media" on storage.objects;
create policy "Public can view portfolio media" on storage.objects for select using (bucket_id='portfolio-media');
drop policy if exists "Owner can upload portfolio media" on storage.objects;
drop policy if exists "Owner can update portfolio media" on storage.objects;
drop policy if exists "Owner can delete portfolio media" on storage.objects;
drop policy if exists "Only portfolio owner can upload media" on storage.objects;
drop policy if exists "Only portfolio owner can update media" on storage.objects;
drop policy if exists "Only portfolio owner can delete media" on storage.objects;
create policy "Only portfolio owner can upload media" on storage.objects for insert to authenticated
  with check (bucket_id='portfolio-media' and auth.uid() = 'f27d497d-2c98-4df6-8961-e0b27b90c9dd'::uuid and (storage.foldername(name))[1]=auth.uid()::text);
create policy "Only portfolio owner can update media" on storage.objects for update to authenticated
  using (bucket_id='portfolio-media' and auth.uid() = 'f27d497d-2c98-4df6-8961-e0b27b90c9dd'::uuid and (storage.foldername(name))[1]=auth.uid()::text)
  with check (bucket_id='portfolio-media' and auth.uid() = 'f27d497d-2c98-4df6-8961-e0b27b90c9dd'::uuid and (storage.foldername(name))[1]=auth.uid()::text);
create policy "Only portfolio owner can delete media" on storage.objects for delete to authenticated
  using (bucket_id='portfolio-media' and auth.uid() = 'f27d497d-2c98-4df6-8961-e0b27b90c9dd'::uuid and (storage.foldername(name))[1]=auth.uid()::text);
