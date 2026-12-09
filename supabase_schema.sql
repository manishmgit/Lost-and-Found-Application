-- RNSIT Lost and Found - Supabase PostgreSQL Schema, RLS, Storage, and Realtime
-- Run this SQL in the Supabase SQL Editor for your project.

create extension if not exists "pgcrypto";

-- 1. Profiles table linked to Supabase Auth users
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  username text not null,
  username_normalized text not null unique,
  created_at timestamptz not null default now(),
  constraint profiles_username_length check (char_length(username) between 3 and 24),
  constraint profiles_username_no_spaces check (position(' ' in username) = 0)
);

alter table public.profiles enable row level security;

create policy "Authenticated users can read all profiles"
  on public.profiles
  for select
  to authenticated
  using (true);

create policy "Users can insert their own profile"
  on public.profiles
  for insert
  to authenticated
  with check (auth.uid() = id);

create policy "Users can update their own profile"
  on public.profiles
  for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Public helper to check username availability before signup without exposing emails
create or replace function public.is_username_available(candidate text)
returns boolean
language sql
security definer
set search_path = public
as $$
  select not exists (
    select 1
    from public.profiles
    where username_normalized = lower(regexp_replace(trim(candidate), '\s+', '', 'g'))
  );
$$;

grant execute on function public.is_username_available(text) to anon, authenticated;

-- Trigger to auto-create profile row from auth signup metadata
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  raw_username text;
  clean_username text;
begin
  raw_username := coalesce(new.raw_user_meta_data ->> 'username', split_part(new.email, '@', 1));
  clean_username := regexp_replace(trim(raw_username), '\s+', '', 'g');
  if char_length(clean_username) < 3 then
    clean_username := 'rnsit_' || substr(replace(new.id::text, '-', ''), 1, 6);
  end if;

  insert into public.profiles (id, email, username, username_normalized)
  values (new.id, lower(new.email), clean_username, lower(clean_username))
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 2. Posts table (Lost Item Requests and Bulletin Board Found Items)
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  author_username text not null,
  section text not null check (section in ('lost', 'found')),
  title text not null,
  body text not null,
  location text not null,
  category text,
  image_urls text[] not null default '{}',
  status text not null default 'open' check (status in ('open', 'resolved')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists posts_section_created_idx
  on public.posts (section, created_at desc);

create index if not exists posts_author_idx
  on public.posts (author_id, created_at desc);

alter table public.posts enable row level security;

create policy "Authenticated users can read all posts"
  on public.posts
  for select
  to authenticated
  using (true);

create policy "Authenticated users can create their own posts"
  on public.posts
  for insert
  to authenticated
  with check (auth.uid() = author_id);

create policy "Authors can update their own posts"
  on public.posts
  for update
  to authenticated
  using (auth.uid() = author_id)
  with check (auth.uid() = author_id);

create policy "Authors can delete their own posts"
  on public.posts
  for delete
  to authenticated
  using (auth.uid() = author_id);

-- 3. Fulfillments table (post-linked claim and handoff threads)
create table if not exists public.fulfillments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  post_owner_id uuid not null references public.profiles(id) on delete cascade,
  finder_id uuid not null references public.profiles(id) on delete cascade,
  owner_username text not null,
  finder_username text not null,
  initial_note text,
  status text not null default 'active' check (status in ('active', 'returned')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint fulfillments_distinct_users check (post_owner_id <> finder_id),
  constraint fulfillments_unique_post_finder unique (post_id, finder_id)
);

create index if not exists fulfillments_post_idx
  on public.fulfillments (post_id);

alter table public.fulfillments enable row level security;

create policy "Participants can view their fulfillments"
  on public.fulfillments
  for select
  to authenticated
  using (auth.uid() = post_owner_id or auth.uid() = finder_id);

create policy "Finders can create a fulfillment for another user's post"
  on public.fulfillments
  for insert
  to authenticated
  with check (
    auth.uid() = finder_id
    and finder_id <> post_owner_id
    and exists (
      select 1 from public.posts p
      where p.id = post_id and p.author_id = post_owner_id
    )
  );

create policy "Participants can update their fulfillment status"
  on public.fulfillments
  for update
  to authenticated
  using (auth.uid() = post_owner_id or auth.uid() = finder_id)
  with check (auth.uid() = post_owner_id or auth.uid() = finder_id);

-- 4. Notifications table (Fulfill Request pings and chat handoff updates)
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  sender_username text not null,
  post_id uuid not null references public.posts(id) on delete cascade,
  fulfillment_id uuid not null references public.fulfillments(id) on delete cascade,
  kind text not null check (kind in ('fulfill_request', 'new_message', 'item_returned')),
  post_title text not null,
  post_thumbnail text,
  preview_text text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists notifications_recipient_created_idx
  on public.notifications (recipient_id, created_at desc);

alter table public.notifications enable row level security;

create policy "Recipients can read their notifications"
  on public.notifications
  for select
  to authenticated
  using (auth.uid() = recipient_id);

create policy "Fulfillment participants can send notifications"
  on public.notifications
  for insert
  to authenticated
  with check (
    auth.uid() = sender_id
    and exists (
      select 1 from public.fulfillments f
      where f.id = fulfillment_id
        and (
          (f.finder_id = sender_id and f.post_owner_id = recipient_id)
          or (f.post_owner_id = sender_id and f.finder_id = recipient_id)
        )
    )
  );

create policy "Recipients can mark their notifications as read"
  on public.notifications
  for update
  to authenticated
  using (auth.uid() = recipient_id)
  with check (auth.uid() = recipient_id);

create policy "Recipients can delete their notifications"
  on public.notifications
  for delete
  to authenticated
  using (auth.uid() = recipient_id);

-- 5. Messages table (restricted exclusively to fulfillment threads)
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  fulfillment_id uuid not null references public.fulfillments(id) on delete cascade,
  sender_id uuid references public.profiles(id) on delete set null,
  sender_username text not null,
  body text not null default '',
  image_url text,
  is_system boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.messages add column if not exists image_url text;

create index if not exists messages_fulfillment_created_idx
  on public.messages (fulfillment_id, created_at asc);

alter table public.messages enable row level security;

create policy "Fulfillment participants can read thread messages"
  on public.messages
  for select
  to authenticated
  using (
    exists (
      select 1 from public.fulfillments f
      where f.id = fulfillment_id
        and (auth.uid() = f.post_owner_id or auth.uid() = f.finder_id)
    )
  );

create policy "Fulfillment participants can send messages in their thread"
  on public.messages
  for insert
  to authenticated
  with check (
    exists (
      select 1 from public.fulfillments f
      where f.id = fulfillment_id
        and (auth.uid() = f.post_owner_id or auth.uid() = f.finder_id)
        and (
          sender_id = auth.uid()
          or (is_system = true and auth.uid() = f.post_owner_id)
        )
    )
  );

-- 6. Public Storage Bucket for item photos
insert into storage.buckets (id, name, public)
values ('item-images', 'item-images', true)
on conflict (id) do update set public = true;

create policy "Public read access for item images"
  on storage.objects
  for select
  using (bucket_id = 'item-images');

create policy "Authenticated users can upload item images"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'item-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Users can update their own item images"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'item-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Users can delete their own item images"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'item-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- 7. Realtime Publication on notifications and messages
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'notifications'
  ) then
    alter publication supabase_realtime add table public.notifications;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'messages'
  ) then
    alter publication supabase_realtime add table public.messages;
  end if;
end;
$$;
