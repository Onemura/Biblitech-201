-- ============================================================
-- BiblioTech Arcanum — Schema Completo (PostgreSQL + Supabase)
-- Rode no SQL Editor do Supabase antes de conectar o app.
-- ============================================================

-- ---- extensões ----
create extension if not exists "pgcrypto";
create extension if not exists "uuid-ossp";

-- ---- tipos custom ----
do $$ begin
  if not exists (select 1 from pg_type where typname = 'app_role') then
    create type app_role as enum ('user', 'admin');
  end if;
end $$;

do $$ begin
  if not exists (select 1 from pg_type where typname = 'loan_status') then
    create type loan_status as enum ('active', 'returned', 'expired');
  end if;
end $$;

do $$ begin
  if not exists (select 1 from pg_type where typname = 'member_role') then
    create type member_role as enum ('admin', 'membro');
  end if;
end $$;

do $$ begin
  if not exists (select 1 from pg_type where typname = 'member_status') then
    create type member_status as enum ('pendente', 'ativo', 'banido');
  end if;
end $$;

-- ---- tabela de perfis (1:1 com auth.users) ----
create table if not exists public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  name        text not null,
  email       text not null unique,
  role        app_role not null default 'user',
  active      boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- ---- tabela de livros ----
create table if not exists public.books (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,
  author      text not null,
  isbn        text not null unique,
  genre       text not null,
  year        int not null,
  pages       int not null,
  synopsis    text not null,
  cover_url   text,
  stock       int not null default 1,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- ---- empréstimos ----
create table if not exists public.loans (
  id           uuid primary key default gen_random_uuid(),
  book_id      uuid not null references public.books(id) on delete cascade,
  user_id      uuid not null references public.profiles(id) on delete cascade,
  checkout_at  timestamptz not null default now(),
  due_at       timestamptz not null,
  returned_at  timestamptz,
  status       loan_status not null default 'active',
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- ---- grupos de leitura ----
create table if not exists public.reading_groups (
  id                uuid primary key default gen_random_uuid(),
  criador_id        uuid not null references public.profiles(id) on delete cascade,
  nome              text not null,
  descricao         text not null,
  livro_atual       text,
  genero_principal  text not null,
  max_membros       int not null default 20,
  privado           boolean not null default false,
  convite_token     text not null unique,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

-- ---- membros de grupos ----
create table if not exists public.group_members (
  id        uuid primary key default gen_random_uuid(),
  group_id  uuid not null references public.reading_groups(id) on delete cascade,
  user_id   uuid not null references public.profiles(id) on delete cascade,
  papel     member_role not null default 'membro',
  status    member_status not null default 'ativo',
  joined_at timestamptz not null default now(),
  unique(group_id, user_id)
);

-- ---- discussões em grupos ----
create table if not exists public.group_discussions (
  id        uuid primary key default gen_random_uuid(),
  group_id  uuid not null references public.reading_groups(id) on delete cascade,
  user_id   uuid not null references public.profiles(id) on delete cascade,
  conteudo  text not null,
  parent_id uuid references public.group_discussions(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---- índices ----
create index if not exists idx_loans_user_status on public.loans(user_id, status);
create index if not exists idx_loans_book_status on public.loans(book_id, status);
create index if not exists idx_loans_due_at on public.loans(due_at);
create index if not exists idx_books_search_gin on public.books using gin(
  (to_tsvector('portuguese', title) || to_tsvector('portuguese', author) || to_tsvector('portuguese', isbn))
);
create index if not exists idx_books_genre on public.books(genre);
create index if not exists idx_books_year on public.books(year);
create index if not exists idx_groups_criador on public.reading_groups(criador_id);
create index if not exists idx_groups_privado on public.reading_groups(privado);
create index if not exists idx_group_members_group_user on public.group_members(group_id, user_id);
create index if not exists idx_group_discussions_group on public.group_discussions(group_id);
create index if not exists idx_group_discussions_parent on public.group_discussions(parent_id);

-- ============================================================
-- RLS (Row Level Security) — ative em todas as tabelas
-- ============================================================

-- ---- Enable RLS ----
alter table public.profiles enable row level security;
alter table public.books enable row level security;
alter table public.loans enable row level security;
alter table public.reading_groups enable row level security;
alter table public.group_members enable row level security;
alter table public.group_discussions enable row level security;

-- ============================================================
-- BOOKS — Leitura pública; escrita admin apenas
-- ============================================================
drop policy if exists "books_select_public" on public.books;
create policy "books_select_public"
  on public.books for select
  using (true);

drop policy if exists "books_insert_admin_only" on public.books;
create policy "books_insert_admin_only"
  on public.books for insert
  with check (
    auth.uid() is not null
    and exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin' and p.active = true
    )
  );

drop policy if exists "books_update_admin_only" on public.books;
create policy "books_update_admin_only"
  on public.books for update
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin' and p.active = true
    )
  );

drop policy if exists "books_delete_admin_only" on public.books;
create policy "books_delete_admin_only"
  on public.books for delete
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin' and p.active = true
    )
  );

-- ============================================================
-- PROFILES — Cada um vê o seu; admin vê todos
-- ============================================================
drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin"
  on public.profiles for select
  using (
    id = auth.uid()
    or exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin' and p.active = true
    )
  );

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  using (id = auth.uid())
  with check (
    id = auth.uid()
    and role = (select role from public.profiles where id = auth.uid())
  );

drop policy if exists "profiles_update_admin_toggle" on public.profiles;
create policy "profiles_update_admin_toggle"
  on public.profiles for update (active, role)
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin' and p.active = true
    )
    and id <> auth.uid()
  );

-- ============================================================
-- LOANS — Usuário vê seus empréstimos; admin vê todos
-- ============================================================
drop policy if exists "loans_select_own_or_admin" on public.loans;
create policy "loans_select_own_or_admin"
  on public.loans for select
  using (
    user_id = auth.uid()
    or exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin' and p.active = true
    )
  );

drop policy if exists "loans_insert_authenticated" on public.loans;
create policy "loans_insert_authenticated"
  on public.loans for insert
  with check (
    auth.uid() is not null
    and user_id = auth.uid()
    and auth.uid() in (
      select p.id from public.profiles p
      where p.active = true and p.id = auth.uid()
    )
    and (
      select count(*) from public.loans l
      where l.user_id = auth.uid() and l.status = 'active'
    ) < 3
    and (
      select b.stock from public.books b where b.id = book_id
    ) > (
      select count(*) from public.loans l2
      where l2.book_id = book_id and l2.status = 'active'
    )
  );

drop policy if exists "loans_update_own_or_admin" on public.loans;
create policy "loans_update_own_or_admin"
  on public.loans for update
  using (
    user_id = auth.uid()
    or exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin' and p.active = true
    )
  );

drop policy if exists "loans_delete_admin_only" on public.loans;
create policy "loans_delete_admin_only"
  on public.loans for delete
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin' and p.active = true
    )
  );

-- ============================================================
-- READING_GROUPS — Público (privado controlado em aplicação)
-- ============================================================
drop policy if exists "groups_select_public" on public.reading_groups;
create policy "groups_select_public"
  on public.reading_groups for select
  using (true);

drop policy if exists "groups_insert_authenticated" on public.reading_groups;
create policy "groups_insert_authenticated"
  on public.reading_groups for insert
  with check (
    auth.uid() is not null
    and criador_id = auth.uid()
    and exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.active = true
    )
  );

drop policy if exists "groups_update_creator_or_admin" on public.reading_groups;
create policy "groups_update_creator_or_admin"
  on public.reading_groups for update
  using (
    criador_id = auth.uid()
    or exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin' and p.active = true
    )
  );

drop policy if exists "groups_delete_creator_or_admin" on public.reading_groups;
create policy "groups_delete_creator_or_admin"
  on public.reading_groups for delete
  using (
    criador_id = auth.uid()
    or exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin' and p.active = true
    )
  );

-- ============================================================
-- GROUP_MEMBERS — Membros veem membros do seu grupo
-- ============================================================
drop policy if exists "group_members_select_own_group" on public.group_members;
create policy "group_members_select_own_group"
  on public.group_members for select
  using (
    exists (
      select 1 from public.group_members gm
      where gm.group_id = group_members.group_id
      and gm.user_id = auth.uid()
      and gm.status = 'ativo'
    )
    or criador_id_verify()
  );

-- Helper: verifica se é criador ou admin
create or replace function public.criador_id_verify()
returns boolean language sql security definer set search_path = public as $$
  select exists (
    select 1 from public.reading_groups rg
    where rg.id = group_members.group_id
    and (
      rg.criador_id = auth.uid()
      or exists (
        select 1 from public.profiles p
        where p.id = auth.uid() and p.role = 'admin' and p.active = true
      )
    )
  )
$$;

drop policy if exists "group_members_insert_authenticated" on public.group_members;
create policy "group_members_insert_authenticated"
  on public.group_members for insert
  with check (
    auth.uid() is not null
    and user_id = auth.uid()
    and exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.active = true
    )
    and (
      select count(*) from public.group_members gm
      where gm.group_id = group_id and gm.status = 'ativo'
    ) < (
      select max_membros from public.reading_groups
      where id = group_id
    )
  );

drop policy if exists "group_members_update_admin_or_creator" on public.group_members;
create policy "group_members_update_admin_or_creator"
  on public.group_members for update
  using (
    exists (
      select 1 from public.reading_groups rg
      where rg.id = group_id
      and (
        rg.criador_id = auth.uid()
        or exists (
          select 1 from public.profiles p
          where p.id = auth.uid() and p.role = 'admin' and p.active = true
        )
      )
    )
  );

drop policy if exists "group_members_delete_own_or_admin_or_creator" on public.group_members;
create policy "group_members_delete_own_or_admin_or_creator"
  on public.group_members for delete
  using (
    user_id = auth.uid()
    or exists (
      select 1 from public.reading_groups rg
      where rg.id = group_id
      and (
        rg.criador_id = auth.uid()
        or exists (
          select 1 from public.profiles p
          where p.id = auth.uid() and p.role = 'admin' and p.active = true
        )
      )
    )
  );

-- ============================================================
-- GROUP_DISCUSSIONS — Membros ativos podem ver e comentar
-- ============================================================
drop policy if exists "group_discussions_select_member_only" on public.group_discussions;
create policy "group_discussions_select_member_only"
  on public.group_discussions for select
  using (
    exists (
      select 1 from public.group_members gm
      where gm.group_id = group_discussions.group_id
      and gm.user_id = auth.uid()
      and gm.status = 'ativo'
    )
    or exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin' and p.active = true
    )
  );

drop policy if exists "group_discussions_insert_member_only" on public.group_discussions;
create policy "group_discussions_insert_member_only"
  on public.group_discussions for insert
  with check (
    auth.uid() is not null
    and user_id = auth.uid()
    and exists (
      select 1 from public.group_members gm
      where gm.group_id = group_discussions.group_id
      and gm.user_id = auth.uid()
      and gm.status = 'ativo'
    )
  );

drop policy if exists "group_discussions_update_own_or_admin" on public.group_discussions;
create policy "group_discussions_update_own_or_admin"
  on public.group_discussions for update
  using (
    user_id = auth.uid()
    or exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin' and p.active = true
    )
  );

drop policy if exists "group_discussions_delete_own_or_admin" on public.group_discussions;
create policy "group_discussions_delete_own_or_admin"
  on public.group_discussions for delete
  using (
    user_id = auth.uid()
    or exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin' and p.active = true
    )
  );

-- ============================================================
-- TRIGGERS — Auto-criar profile e gerenciar timestamps
-- ============================================================

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, name, email, role, active, created_at, updated_at)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)),
    new.email,
    coalesce((new.raw_user_meta_data->>'role')::app_role, 'user'),
    true,
    now(),
    now()
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Auto-update timestamps
create or replace function public.update_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists update_profiles_timestamp on public.profiles;
create trigger update_profiles_timestamp
  before update on public.profiles
  for each row execute function public.update_updated_at();

drop trigger if exists update_books_timestamp on public.books;
create trigger update_books_timestamp
  before update on public.books
  for each row execute function public.update_updated_at();

drop trigger if exists update_loans_timestamp on public.loans;
create trigger update_loans_timestamp
  before update on public.loans
  for each row execute function public.update_updated_at();

drop trigger if exists update_reading_groups_timestamp on public.reading_groups;
create trigger update_reading_groups_timestamp
  before update on public.reading_groups
  for each row execute function public.update_updated_at();

drop trigger if exists update_group_discussions_timestamp on public.group_discussions;
create trigger update_group_discussions_timestamp
  before update on public.group_discussions
  for each row execute function public.update_updated_at();

-- ============================================================
-- SEED INICIAL — Livros de exemplo (SUBSTITUA PELOS REAIS)
-- ============================================================

insert into public.books (title, author, isbn, genre, year, pages, synopsis, cover_url, stock)
values
  ('Código Limpo', 'Robert C. Martin', '978-0132350884', 'Tecnologia', 2008, 464, 
   'Um guia prático para escrever código que é fácil de ler, entender e manter. Aborda convenções, nomes significativos, funções pequenas e muito mais.', 
   'https://covers.bibliotech.com/code-clean.jpg', 3),
  
  ('O Senhor dos Anéis', 'J.R.R. Tolkien', '978-0544003415', 'Fantasia', 2012, 1178, 
   'A maior obra de fantasia do século XX. Uma jornada épica pela Terra Média com heróis improvováveis em busca de destruir um anel maligno.',
   'https://covers.bibliotech.com/lotr.jpg', 2),
  
  ('Sapiens', 'Yuval Noah Harari', '978-0062316097', 'História', 2014, 496, 
   'Uma história de como os Homo sapiens dominaram o mundo. Explora revoluções cognitiva, agrícola e científica que moldaram a humanidade.',
   'https://covers.bibliotech.com/sapiens.jpg', 4),
  
  ('Fundação', 'Isaac Asimov', '978-0553293357', 'Ficção', 2004, 255, 
   'Um clássico de ficção científica que introduz psico-história. Uma organização secreta tenta preservar a civilização durante mil anos de anarquia.',
   'https://covers.bibliotech.com/foundation.jpg', 3),
  
  ('1984', 'George Orwell', '978-0451524935', 'Suspense', 2003, 328, 
   'Uma distopia aterradora sobre totalitarismo extremo. Segue Winston Smith que tenta se rebelar contra um regime opressivo e onipresente.',
   'https://covers.bibliotech.com/1984.jpg', 5)
on conflict (isbn) do nothing;

-- SEED: Para ativar admin, rode no SQL Editor (substitua pelo seu email):
-- update public.profiles set role = 'admin' where email = 'seu@email.com';

-- ============================================================
-- BUCKETS DO SUPABASE (rode via Dashboard)
-- ============================================================
-- 
-- 1. Crie o bucket "book-covers" em Storage:
--    - Nome: book-covers
--    - Acesso: Public (para leitura)
--    - CORS: Permitir acesso
--
-- 2. Crie o bucket "user-avatars" em Storage:
--    - Nome: user-avatars
--    - Acesso: Authenticated (apenas usuários logados)
--    - CORS: Permitir acesso
--
-- 3. RLS para "book-covers" (via Storage Policies):
--    - SELECT: Allow all (público pode baixar)
--    - INSERT: Only admins (admin.role = 'admin')
--    - UPDATE: Only admin
--    - DELETE: Only admin
--
-- 4. RLS para "user-avatars" (via Storage Policies):
--    - SELECT: Allow own profile users (auth.uid() = owner)
--    - INSERT: Allow own profile (auth.uid() = owner)
--    - UPDATE: Allow own profile (auth.uid() = owner)
--    - DELETE: Allow own profile or admin
--
