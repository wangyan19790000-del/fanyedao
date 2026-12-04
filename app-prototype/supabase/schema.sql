-- ============================================================
-- 翻页岛 · Supabase 建表脚本
-- 用法：Supabase 后台 → 左侧 SQL Editor → New query → 粘贴全部 → Run
-- 可重复运行（已存在则跳过）。
-- ============================================================

-- 1) 阅读记录表
create table if not exists public.entries (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  title      text not null,
  author     text default '',
  note       text not null,
  photo_url  text default '',
  category   text default '童话',
  age_band   text default 'mid',
  created_at timestamptz not null default now()
);

create index if not exists entries_user_created_idx
  on public.entries (user_id, created_at desc);

-- 2) 行级安全：每个用户只能读写自己的记录
alter table public.entries enable row level security;

drop policy if exists "读自己的记录" on public.entries;
create policy "读自己的记录" on public.entries
  for select using (auth.uid() = user_id);

drop policy if exists "建自己的记录" on public.entries;
create policy "建自己的记录" on public.entries
  for insert with check (auth.uid() = user_id);

drop policy if exists "删自己的记录" on public.entries;
create policy "删自己的记录" on public.entries
  for delete using (auth.uid() = user_id);

-- 3) 用户资料表（存年龄档等；登录后自动建一行）
create table if not exists public.profiles (
  id         uuid primary key references auth.users(id) on delete cascade,
  age_band   text default 'mid',
  nickname   text default '',
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "读自己的资料" on public.profiles;
create policy "读自己的资料" on public.profiles
  for select using (auth.uid() = id);

drop policy if exists "改自己的资料" on public.profiles;
create policy "改自己的资料" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);

-- 4) 照片存储桶（私有，仅本人可读写）
insert into storage.buckets (id, name, public)
values ('photos', 'photos', false)
on conflict (id) do nothing;

drop policy if exists "传自己的照片" on storage.objects;
create policy "传自己的照片" on storage.objects
  for insert with check (
    bucket_id = 'photos' and auth.uid()::text = (storage.foldername(name))[1]
  );

drop policy if exists "读自己的照片" on storage.objects;
create policy "读自己的照片" on storage.objects
  for select using (
    bucket_id = 'photos' and auth.uid()::text = (storage.foldername(name))[1]
  );

drop policy if exists "删自己的照片" on storage.objects;
create policy "删自己的照片" on storage.objects
  for delete using (
    bucket_id = 'photos' and auth.uid()::text = (storage.foldername(name))[1]
  );

-- 4) 表级权限：RLS 之外还需显式授予角色基础权限（否则 permission denied）
grant usage on schema public to authenticated;
grant select, insert, delete on public.entries to authenticated;

-- 5) 书目元数据缓存表（全局共享，不按用户隔离——这是缓存不是隐私，隔离会让缓存失效、白烧第三方额度）
create table if not exists public.book_meta (
  isbn        text primary key,
  title       text not null,
  author      text default '',
  cover_url   text default '',
  summary     text default '',
  category    text default '',   -- 童话/科普/冒险/成长/其他
  meta_source text default '',   -- 命中源：douban/google/openlibrary/manual
  cached_at   timestamptz not null default now()
);

alter table public.book_meta enable row level security;

-- 所有人可读缓存（书目不是隐私）；写入仅由服务端 service_role 执行，不给客户端 insert/update 权限，防脏缓存
drop policy if exists "任何人读书目缓存" on public.book_meta;
create policy "任何人读书目缓存" on public.book_meta for select using (true);
grant select on public.book_meta to authenticated, anon;

-- 6) entries 增量字段：关联 ISBN 与封面（均可空，老数据不受影响）
alter table public.entries add column if not exists isbn      text default '';
alter table public.entries add column if not exists cover_url text default '';

-- 7) 陪读计时：这条记录的阅读时长（分钟）。0 = 未计时。老数据默认 0 不受影响。
alter table public.entries add column if not exists read_minutes int default 0;
