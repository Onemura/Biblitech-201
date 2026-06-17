# 🏗️ BiblioTech Arcanum — Guia de Setup Backend

## 📦 NOMES DOS BUCKETS (Supabase Storage)

### Crie EXATAMENTE estes 3 buckets:

| Bucket Name | Acesso | Uso | Max Size |
|---|---|---|---|
| **`book-covers`** | Public | Capas de livros reais | 5MB |
| **`user-avatars`** | Authenticated | Fotos de perfil de usuários | 2MB |
| **`group-covers`** | Public | Banners de grupos de leitura | 3MB |

---

## 🗄️ ESTRUTURA SQL

### Tabelas Criadas:
1. **`public.profiles`** — Usuários (1:1 com auth.users)
2. **`public.books`** — Acervo de livros
3. **`public.loans`** — Empréstimos
4. **`public.reading_groups`** — Grupos de leitura
5. **`public.group_members`** — Membros de grupos
6. **`public.group_discussions`** — Discussões em grupos

### Tipos de Dados Criados:
- `app_role` — 'user' | 'admin'
- `loan_status` — 'active' | 'returned' | 'expired'
- `member_role` — 'admin' | 'membro'
- `member_status` — 'pendente' | 'ativo' | 'banido'

### Índices:
- Busca full-text em livros (português)
- Índices em foreign keys e filtros comuns
- GIN indexes para performance

---

## 🔐 RLS POLICIES (Row Level Security)

### ✅ Já Configuradas via SQL:

#### BOOKS
- ✅ SELECT: Qualquer pessoa (público)
- ✅ INSERT/UPDATE/DELETE: Apenas admin

#### PROFILES
- ✅ SELECT: Próprio perfil ou admin
- ✅ UPDATE: Admin pode desativar contas
- ✅ INSERT: Sistema (trigger)

#### LOANS
- ✅ SELECT: Próprio empréstimo ou admin
- ✅ INSERT: Usuário autenticado com validações
- ✅ UPDATE: Próprio empréstimo ou admin
- ✅ DELETE: Admin apenas

#### READING_GROUPS
- ✅ SELECT: Público (privacidade controlada via aplicação)
- ✅ INSERT/UPDATE/DELETE: Criador ou admin

#### GROUP_MEMBERS
- ✅ SELECT: Membros do grupo ou criador/admin
- ✅ INSERT: Usuário autenticado
- ✅ UPDATE/DELETE: Criador ou admin

#### GROUP_DISCUSSIONS
- ✅ SELECT: Membros ativos do grupo ou admin
- ✅ INSERT: Membro ativo do grupo
- ✅ UPDATE: Próprio comentário ou admin
- ✅ DELETE: Próprio comentário ou admin

### ⚠️ Ainda Faltam (STORAGE):

Execute o arquivo `storage-rls-policies.sql`:
- RLS para `book-covers` bucket
- RLS para `user-avatars` bucket
- RLS para `group-covers` bucket

---

## 🚀 PASSO A PASSO DE SETUP

### 1. Criar Buckets no Supabase Dashboard

```
1. Vá para: Projeto → Storage
2. Clique "New bucket"
3. Crie:
   - book-covers (Public)
   - user-avatars (Authenticated)
   - group-covers (Public)
```

### 2. Executar SQL de Banco de Dados

```
1. Vá para: SQL Editor
2. Cole todo conteúdo de: supabase/migrations/20260101000000_initial_schema.sql
3. Execute
4. ✅ Pronto! Banco criado com RLS habilitado
```

### 3. Executar SQL de Storage RLS

```
1. Vá para: SQL Editor
2. Cole todo conteúdo de: supabase/storage-rls-policies.sql
3. Execute
4. ✅ Policies do Storage configuradas
```

### 4. Ativar Admin (Seu Email)

```sql
-- No SQL Editor, execute:
UPDATE public.profiles 
SET role = 'admin' 
WHERE email = 'seu@email.com';
```

### 5. Testar Upload de Capa

```
1. Dashboard → Storage → book-covers
2. Clique "Upload"
3. Selecione uma imagem JPEG/PNG
4. Copie URL pública
5. Atualize profile.books.cover_url com a URL
```

---

## 📋 CHECKLIST FINAL

### Banco de Dados
- [ ] SQL schema executado
- [ ] RLS habilitado em todas as tabelas
- [ ] Triggers criados (timestamps, novo usuário)
- [ ] Seed com 5 livros inserido
- [ ] Seu email ativado como admin

### Storage
- [ ] Bucket `book-covers` criado (Public)
- [ ] Bucket `user-avatars` criado (Authenticated)
- [ ] Bucket `group-covers` criado (Public)
- [ ] Storage RLS policies executadas
- [ ] Upload de teste feito com sucesso

### Backend API
- [ ] Node.js/Express ou Python/FastAPI iniciado
- [ ] Endpoints de autenticação testados
- [ ] Endpoints de livros testados
- [ ] Endpoints de empréstimos testados
- [ ] Endpoints de grupos testados
- [ ] Rate limiting implementado
- [ ] CORS configurado para frontend

### Frontend
- [ ] Variáveis de ambiente configuradas
- [ ] SDK Supabase integrado
- [ ] Funções de upload implementadas
- [ ] Validação de uploads funcionando

---

## 🔗 URLs de Acesso

### Documentação Supabase
- [Auth](https://supabase.com/docs/guides/auth)
- [Database](https://supabase.com/docs/guides/database)
- [Storage](https://supabase.com/docs/guides/storage)
- [Realtime](https://supabase.com/docs/guides/realtime)

### Exemplos de URLs
```
https://{PROJECT_ID}.supabase.co/storage/v1/object/public/book-covers/real/{book-uuid}.jpg
https://{PROJECT_ID}.supabase.co/storage/v1/object/authenticated/user-avatars/{user-uuid}/avatar.jpg
```

---

## 📝 Arquivo SQL Schema

**Localização**: `supabase/migrations/20260101000000_initial_schema.sql`

Contém:
- ✅ Extensões PostgreSQL
- ✅ Tipos de dados
- ✅ Tabelas (6 no total)
- ✅ Índices (11 no total)
- ✅ RLS Policies (20+ policies)
- ✅ Triggers (6 triggers)
- ✅ Seed data (5 livros)
- ✅ Seed data (instruções admin)

---

## ⚡ Dados de Seed (Demo)

5 livros já inseridos:
1. **Código Limpo** — Robert C. Martin (Tecnologia)
2. **O Senhor dos Anéis** — J.R.R. Tolkien (Fantasia)
3. **Sapiens** — Yuval Noah Harari (História)
4. **Fundação** — Isaac Asimov (Ficção)
5. **1984** — George Orwell (Suspense)

Todos com:
- ISBN único
- Cover URL placeholder
- Stock de 2-5 exemplares
- Sinopse em português

---

## 🎯 Próximos Passos

1. **Backend**: Implementar endpoints REST/GraphQL
2. **Storage**: Upload de capas reais via admin
3. **Grupos**: Gerenciar convites e membros
4. **Notificações**: Email em devoluções vencidas
5. **Dashboards**: Relatórios para admin

---

## 📞 Suporte

Dúvidas sobre:
- **RLS**: Ver seção "RLS POLICIES" acima
- **Buckets**: Ver `supabase/STORAGE_SETUP.md`
- **API**: Ver especificação de endpoints anteriores
- **SQL**: Ver arquivo `migrations/20260101000000_initial_schema.sql`
