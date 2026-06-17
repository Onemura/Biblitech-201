/**
 * Cliente Supabase (browser). Use este arquivo em PRODUÇÃO
 * substituindo o `LibraryService` de src/lib/api.ts.
 *
 * Exige variáveis:
 *   VITE_SUPABASE_URL
 *   VITE_SUPABASE_ANON_KEY
 */

import { createClient, type Session, type SupabaseClient } from "@supabase/supabase-js";

const meta = import.meta as unknown as { env?: Record<string, string | undefined> };
const env = meta.env ?? {};
const URL = env.VITE_SUPABASE_URL;
const ANON = env.VITE_SUPABASE_ANON_KEY;

if (!URL || !ANON) {
  // eslint-disable-next-line no-console
  console.warn(
    "[supabase] VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY não definidas. " +
      "Crie um arquivo .env.local na raiz do projeto.",
  );
}

let _client: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient {
  if (!URL || !ANON) {
    throw new Error("Supabase não configurado.");
  }
  if (!_client) {
    _client = createClient(URL, ANON, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
      global: { fetch },
    });
  }
  return _client;
}

export async function getCurrentSession(): Promise<Session | null> {
  const sb = getSupabase();
  const { data, error } = await sb.auth.getSession();
  if (error) throw error;
  return data.session;
}

// Tipos espelho das tabelas (opcional — gerar via `supabase gen types typescript`)
export interface BookRow {
  id: string;
  title: string;
  author: string;
  isbn: string;
  genre: string;
  year: number;
  pages: number;
  synopsis: string;
  cover_url: string | null;
  stock: number;
  created_at: string;
}

export interface ProfileRow {
  id: string;
  name: string;
  email: string;
  role: "user" | "admin";
  active: boolean;
  created_at: string;
}

export interface LoanRow {
  id: string;
  book_id: string;
  user_id: string;
  checkout_at: string;
  due_at: string;
  returned_at: string | null;
  status: "active" | "returned" | "expired";
}

export type Database = {
  public: {
    Tables: {
      books: { Row: BookRow; Insert: Omit<BookRow, "id" | "created_at">; Update: Partial<Omit<BookRow, "id" | "created_at">> };
      profiles: { Row: ProfileRow; Insert: Omit<ProfileRow, "created_at">; Update: Partial<Omit<ProfileRow, "id" | "created_at">> };
      loans: { Row: LoanRow; Insert: Omit<LoanRow, "id" | "checkout_at">; Update: Partial<Omit<LoanRow, "id">> };
    };
  };
};
