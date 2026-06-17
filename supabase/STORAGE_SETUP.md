# 📦 Supabase Storage - Buckets BiblioTech Arcanum

## Nomes dos Buckets

Crie **exatamente** esses buckets no Supabase Dashboard → Storage:

### 1️⃣ **`book-covers`** (Capas de Livros)
- **Acesso**: Public (para leitura de covers)
- **MIME Types Permitidos**: `image/jpeg`, `image/png`, `image/webp`
- **Tamanho Max**: 5MB por arquivo
- **Estrutura de Pastas**:
  ```
  book-covers/
  ├── real/          (livros reais do acervo)
  └── temp/          (uploads temporários)
  ```

#### RLS Policies para `book-covers`:
```sql
-- SELECT: Qualquer um pode baixar
drop policy if exists "allow_public_download" on storage.objects;
create policy "allow_public_download"
  on storage.objects for select
  using (bucket_id = 'book-covers');

-- INSERT: Apenas admin
drop policy if exists "admin_upload_only" on storage.objects;
create policy "admin_upload_only"
  on storage.objects for insert
  with check (
    bucket_id = 'book-covers'
    and auth.uid() is not null
    and exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin' and p.active = true
    )
  );

-- UPDATE: Apenas admin
drop policy if exists "admin_update_only" on storage.objects;
create policy "admin_update_only"
  on storage.objects for update
  using (
    bucket_id = 'book-covers'
    and exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin' and p.active = true
    )
  );

-- DELETE: Apenas admin
drop policy if exists "admin_delete_only" on storage.objects;
create policy "admin_delete_only"
  on storage.objects for delete
  using (
    bucket_id = 'book-covers'
    and exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin' and p.active = true
    )
  );
```

---

### 2️⃣ **`user-avatars`** (Avatares de Usuários)
- **Acesso**: Authenticated (apenas usuários logados)
- **MIME Types Permitidos**: `image/jpeg`, `image/png`, `image/webp`
- **Tamanho Max**: 2MB por arquivo
- **Estrutura de Pastas**:
  ```
  user-avatars/
  └── {user-id}/     (UUID do usuário)
      └── avatar.jpg
  ```

#### RLS Policies para `user-avatars`:
```sql
-- SELECT: Próprio usuário ou admin
drop policy if exists "user_select_own_or_admin" on storage.objects;
create policy "user_select_own_or_admin"
  on storage.objects for select
  using (
    bucket_id = 'user-avatars'
    and (
      auth.uid()::text = (storage.foldername(name))[1]
      or exists (
        select 1 from public.profiles p
        where p.id = auth.uid() and p.role = 'admin' and p.active = true
      )
    )
  );

-- INSERT: Próprio usuário
drop policy if exists "user_insert_own" on storage.objects;
create policy "user_insert_own"
  on storage.objects for insert
  with check (
    bucket_id = 'user-avatars'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

-- UPDATE: Próprio usuário
drop policy if exists "user_update_own" on storage.objects;
create policy "user_update_own"
  on storage.objects for update
  using (
    bucket_id = 'user-avatars'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

-- DELETE: Próprio usuário ou admin
drop policy if exists "user_delete_own_or_admin" on storage.objects;
create policy "user_delete_own_or_admin"
  on storage.objects for delete
  using (
    bucket_id = 'user-avatars'
    and (
      auth.uid()::text = (storage.foldername(name))[1]
      or exists (
        select 1 from public.profiles p
        where p.id = auth.uid() and p.role = 'admin' and p.active = true
      )
    )
  );
```

---

### 3️⃣ **`group-covers`** (Capas/Banners de Grupos) [OPCIONAL]
- **Acesso**: Public (para leitura)
- **MIME Types Permitidos**: `image/jpeg`, `image/png`, `image/webp`
- **Tamanho Max**: 3MB por arquivo
- **Estrutura de Pastas**:
  ```
  group-covers/
  └── {group-id}/    (UUID do grupo)
      └── banner.jpg
  ```

---

## URLs de Acesso

### Para Livros (book-covers):
```
https://<project_id>.supabase.co/storage/v1/object/public/book-covers/real/{filename}
```

Exemplo na app:
```typescript
const coverUrl = `https://${SUPABASE_URL}/storage/v1/object/public/book-covers/real/${bookId}.jpg`;
```

### Para Avatares (user-avatars):
```
https://<project_id>.supabase.co/storage/v1/object/authenticated/user-avatars/{user_id}/avatar.jpg
```

Exemplo na app:
```typescript
const avatarUrl = `https://${SUPABASE_URL}/storage/v1/object/authenticated/user-avatars/${userId}/avatar.jpg`;
```

---

## 🚀 Como Configurar

### Via Dashboard Supabase:

1. **Ir para**: Project → Storage
2. **Criar novo bucket**:
   - Clique em "New bucket"
   - Nome: `book-covers`
   - Acesso: **Public**
   - Salve
3. **Repetir para**:
   - `user-avatars` (acesso: **Authenticated**)
   - `group-covers` (acesso: **Public**)

4. **Adicionar RLS Policies**:
   - Vá para o bucket → "Policies"
   - Cole os SQL commands acima
   - Crie cada policy

---

## 📤 Upload via API/SDK

### Frontend (TypeScript):
```typescript
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

// Upload capa de livro (admin apenas)
async function uploadBookCover(file: File, bookId: string) {
  const { data, error } = await supabase.storage
    .from('book-covers')
    .upload(`real/${bookId}.jpg`, file, {
      cacheControl: '86400',
      upsert: false
    });
  
  if (error) throw error;
  
  const { data: { publicUrl } } = supabase.storage
    .from('book-covers')
    .getPublicUrl(`real/${bookId}.jpg`);
  
  return publicUrl;
}

// Upload avatar de usuário
async function uploadUserAvatar(file: File, userId: string) {
  const { data, error } = await supabase.storage
    .from('user-avatars')
    .upload(`${userId}/avatar.jpg`, file, {
      cacheControl: '3600',
      upsert: true
    });
  
  if (error) throw error;
  
  return data;
}
```

---

## 🔍 Validações de Upload

### Validar tipo MIME:
```typescript
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

function validateImageUpload(file: File, maxSizeMB: number): string | null {
  if (!ALLOWED_TYPES.includes(file.type)) {
    return `Tipo de arquivo inválido. Permitidos: JPEG, PNG, WebP`;
  }
  
  if (file.size > maxSizeMB * 1024 * 1024) {
    return `Arquivo muito grande. Máximo: ${maxSizeMB}MB`;
  }
  
  return null;
}

// Uso
const error = validateImageUpload(file, 5);
if (error) {
  toast.error(error);
  return;
}
```

---

## 📋 Checklist de Setup

- [ ] Criar bucket `book-covers` (Public)
- [ ] Criar bucket `user-avatars` (Authenticated)
- [ ] Criar bucket `group-covers` (Public) - opcional
- [ ] Copiar todas as RLS Policies
- [ ] Testar upload via Supabase Dashboard
- [ ] Configurar CORS (se necessário)
- [ ] Adicionar URLs de bucket no `.env.local`
- [ ] Testar uploads via app

---

## 🔐 Variáveis de Ambiente

Adicione ao `.env.local`:
```env
VITE_SUPABASE_URL=https://<project-id>.supabase.co
VITE_SUPABASE_KEY=<anon-key>
VITE_STORAGE_BOOK_COVERS_URL=https://<project-id>.supabase.co/storage/v1/object/public/book-covers
VITE_STORAGE_USER_AVATARS_URL=https://<project-id>.supabase.co/storage/v1/object/authenticated/user-avatars
```

---

## 📝 Nomes de Arquivos Recomendados

### Book Covers:
```
book-covers/real/{book-uuid}.jpg
```

### User Avatars:
```
user-avatars/{user-uuid}/avatar.jpg
```

### Group Banners:
```
group-covers/{group-uuid}/banner.jpg
```

---

**Importante**: Sempre valide uploads no backend antes de salvar a URL no banco de dados!
