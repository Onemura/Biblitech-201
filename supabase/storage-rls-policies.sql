-- ============================================================
-- 1. CRIAR TABELA PROFILES
-- ============================================================
create table if not exists public.profiles (
  id uuid references auth.users(id) on delete cascade primary key,
  role text default 'user' check (role in ('user', 'admin')),
  active boolean default true,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Habilitar RLS na tabela profiles
alter table public.profiles enable row level security;

-- ============================================================
-- 2. TRIGGER PARA CRIAR PERFIL AUTOMATICAMENTE
-- ============================================================
drop function if exists public.handle_new_user() cascade;
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, role, active)
  values (new.id, 'user', true);
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ============================================================
-- 3. FUNÇÕES AUXILIARES DE AUTENTICAÇÃO E STORAGE
-- ============================================================
create or replace function public.is_active_admin()
returns boolean as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin' and p.active = true
  );
$$ language sql stable security definer;

create or replace function public.storage_path_owner(object_name text)
returns text as $$
  select (storage.foldername(object_name))[1];
$$ language sql immutable;

-- ============================================================
-- 4. POLÍTICAS RLS PARA TABELA PROFILES
-- ============================================================

drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin"
  on public.profiles for select
  using (
    auth.uid() = id
    or public.is_active_admin()
  );

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  using (auth.uid() = id)
  with check (
    auth.uid() = id
    and role = (select role from public.profiles where id = auth.uid())
  );

drop policy if exists "profiles_update_admin_toggle" on public.profiles;
create policy "profiles_update_admin_toggle"
  on public.profiles for update
  using (
    public.is_active_admin()
    and id <> auth.uid()
  );

-- ============================================================
-- 4. CRIAR PRIMEIRO ADMIN (substitua pelo seu user ID)
-- ============================================================
-- IMPORTANTE: Após criar um usuário no Supabase Auth, 
-- execute este comando para torná-lo admin:
-- update public.profiles set role = 'admin' where id = 'SEU-USER-ID-AQUI';

-- ============================================================
-- 5. BUCKET: book-covers
-- Capas de livros — Público para leitura, admin para escrita
-- ============================================================

drop policy if exists "book_covers_public_read" on storage.objects;
create policy "book_covers_public_read"
  on storage.objects for select
  using (bucket_id = 'book-covers');

drop policy if exists "book_covers_admin_upload" on storage.objects;
create policy "book_covers_admin_upload"
  on storage.objects for insert
  with check (
    bucket_id = 'book-covers'
    and auth.uid() is not null
    and public.is_active_admin()
  );

drop policy if exists "book_covers_admin_update" on storage.objects;
create policy "book_covers_admin_update"
  on storage.objects for update
  using (
    bucket_id = 'book-covers'
    and public.is_active_admin()
  );

drop policy if exists "book_covers_admin_delete" on storage.objects;
create policy "book_covers_admin_delete"
  on storage.objects for delete
  using (
    bucket_id = 'book-covers'
    and public.is_active_admin()
  );

-- ============================================================
-- 6. BUCKET: user-avatars
-- Avatares de usuários — Cada um gerencia o seu
-- ============================================================

drop policy if exists "user_avatars_select_own_or_admin" on storage.objects;
create policy "user_avatars_select_own_or_admin"
  on storage.objects for select
  using (
    bucket_id = 'user-avatars'
    and (
      auth.uid()::text = public.storage_path_owner(name)
      or public.is_active_admin()
    )
  );

drop policy if exists "user_avatars_insert_own" on storage.objects;
create policy "user_avatars_insert_own"
  on storage.objects for insert
  with check (
    bucket_id = 'user-avatars'
    and auth.uid() is not null
    and auth.uid()::text = public.storage_path_owner(name)
  );

drop policy if exists "user_avatars_update_own" on storage.objects;
create policy "user_avatars_update_own"
  on storage.objects for update
  using (
    bucket_id = 'user-avatars'
    and auth.uid()::text = public.storage_path_owner(name)
  );

drop policy if exists "user_avatars_delete_own_or_admin" on storage.objects;
create policy "user_avatars_delete_own_or_admin"
  on storage.objects for delete
  using (
    bucket_id = 'user-avatars'
    and (
      auth.uid()::text = public.storage_path_owner(name)
      or public.is_active_admin()
    )
  );

-- ============================================================
-- 7. BUCKET: group-covers
-- Banners/capas de grupos — Criador ou admin podem editar
-- ============================================================

drop policy if exists "group_covers_public_read" on storage.objects;
create policy "group_covers_public_read"
  on storage.objects for select
  using (bucket_id = 'group-covers');

drop policy if exists "group_covers_insert_authenticated" on storage.objects;
create policy "group_covers_insert_authenticated"
  on storage.objects for insert
  with check (
    bucket_id = 'group-covers'
    and auth.uid() is not null
  );

drop policy if exists "group_covers_update_creator_or_admin" on storage.objects;
create policy "group_covers_update_creator_or_admin"
  on storage.objects for update
  using (
    bucket_id = 'group-covers'
    and (
      auth.uid()::text = public.storage_path_owner(name)
      or public.is_active_admin()
    )
  );

drop policy if exists "group_covers_delete_creator_or_admin" on storage.objects;
create policy "group_covers_delete_creator_or_admin"
  on storage.objects for delete
  using (
    bucket_id = 'group-covers'
    and (
      auth.uid()::text = public.storage_path_owner(name)
      or public.is_active_admin()
    )
  );