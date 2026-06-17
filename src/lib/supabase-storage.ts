/**
 * Helpers para Supabase Storage — bucket "covers".
 *
 * Pré-requisito (no painel Supabase):
 *   1. Storage → New bucket → nome: "covers"
 *   2. Marque "Public bucket" (para URL pública simples)
 *   3. Adicione políticas:
 *        - SELECT: true (público ler capas)
 *        - INSERT: (auth.role() = 'authenticated')
 *        - UPDATE: (auth.role() = 'authenticated')
 *        - DELETE: (auth.role() = 'authenticated')
 *
 * Caso o projeto NÃO esteja conectado ao Supabase real, as funções
 * retornam null silenciosamente — o pipeline cai para fallback.
 */

import { getSupabase } from "./supabase-client";

const BUCKET = "covers";
const FALLBACK_BLOB_MIME = "image/jpeg";

function safeClient() {
  try {
    return getSupabase();
  } catch {
    return null;
  }
}

function objectPath(bookId: string): string {
  return `${bookId}.jpg`;
}

/** Retorna URL pública se o objeto existir; null caso contrário. */
export async function coverFromStorage(bookId: string): Promise<string | null> {
  const sb = safeClient();
  if (!sb) return null;
  try {
    // verifica existência (lista 1 arquivo com o path)
    const { data } = await sb.storage.from(BUCKET).list("", {
      limit: 1,
      search: `${bookId}.jpg`,
    });
    if (!data || data.length === 0) return null;
    const { data: urlData } = sb.storage.from(BUCKET).getPublicUrl(objectPath(bookId));
    return urlData?.publicUrl ?? null;
  } catch {
    return null;
  }
}

/**
 * Baixa a imagem de `sourceUrl` e sobe no bucket `covers`, retornando URL pública.
 * Usa CORS do navegador — se falhar, retorna null (o caller usa a URL direta).
 */
export async function uploadCoverToStorage(bookId: string, sourceUrl: string): Promise<string | null> {
  const sb = safeClient();
  if (!sb) return null;
  try {
    const res = await fetch(sourceUrl, { mode: "cors" });
    if (!res.ok) return null;
    const blob = await res.blob();
    const file = new File([blob], objectPath(bookId), { type: blob.type || FALLBACK_BLOB_MIME });
    const { error } = await sb.storage.from(BUCKET).upload(objectPath(bookId), file, { upsert: true });
    if (error) return null;
    const { data: urlData } = sb.storage.from(BUCKET).getPublicUrl(objectPath(bookId));
    return urlData?.publicUrl ?? null;
  } catch {
    return null;
  }
}

/** Remove uma capa (quando livro é deletado). */
export async function deleteCoverFromStorage(bookId: string): Promise<void> {
  const sb = safeClient();
  if (!sb) return;
  try {
    await sb.storage.from(BUCKET).remove([objectPath(bookId)]);
  } catch {
    // silencia
  }
}
