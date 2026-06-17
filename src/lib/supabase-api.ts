/**
 * Camada de dados PRODUÇÃO usando Supabase PostgREST.
 *
 * Substitui `src/lib/api.ts`. Assinatura idêntica: todos os métodos
 * são `async` e lançam `Error` em caso de falha, permitindo que
 * TanStack Query faça retry/cache/error state normalmente.
 */

import { getSupabase, type BookRow, type LoanRow, type ProfileRow } from "./supabase-client";
import type { Book, BookCreate, Loan, User } from "./schemas";
import { LOAN_DAYS, MAX_ACTIVE_LOANS_PER_USER } from "./schemas";

function toBook(r: BookRow): Book {
  return {
    id: r.id,
    title: r.title,
    author: r.author,
    isbn: r.isbn,
    genre: r.genre as Book["genre"],
    year: r.year,
    pages: r.pages,
    synopsis: r.synopsis,
    cover_url: r.cover_url,
    stock: r.stock,
    created_at: new Date(r.created_at),
  };
}

function toUser(r: ProfileRow): User {
  return {
    id: r.id,
    name: r.name,
    email: r.email,
    role: r.role,
    active: r.active,
    created_at: new Date(r.created_at),
  };
}

function toLoan(r: LoanRow): Loan {
  return {
    id: r.id,
    book_id: r.book_id,
    user_id: r.user_id,
    checkout_at: new Date(r.checkout_at),
    due_at: new Date(r.due_at),
    returned_at: r.returned_at ? new Date(r.returned_at) : null,
    status: r.status,
  };
}

/* ======================================================== */
/*  CATALOGO                                                 */
/* ======================================================== */

export async function listBooks(params: {
  search?: string;
  genre?: string;
  year?: number;
  available?: boolean;
  page?: number;
  pageSize?: number;
}): Promise<{ items: Book[]; total: number; page: number; pageSize: number }> {
  const sb = getSupabase();
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.min(60, Math.max(8, params.pageSize ?? 12));
  const q = params.search?.trim().toLowerCase();

  // Build base query
  let query = sb.from("books").select("*", { count: "exact" });

  if (q) {
    // busca por termo via text search OR (fallback para ilike, mais simples)
    const term = `%${q}%`;
    query = query.or(`title.ilike.${term},author.ilike.${term},isbn.ilike.${term}`);
  }
  if (params.genre) query = query.eq("genre", params.genre);
  if (params.year) query = query.eq("year", params.year);

  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;
  const { data, error, count } = await query
    .order("created_at", { ascending: false })
    .range(from, to);

  if (error) throw new Error(error.message);
  const rows = (data as BookRow[]) ?? [];

  // "available" filtering: aplica pós-fetch porque exige contagem de loans
  let items = rows.map(toBook);
  if (params.available) {
    items = items.filter((b) => b.stock > 0);
  }

  return { items, total: count ?? items.length, page, pageSize };
}

export async function getBook(id: string): Promise<Book | null> {
  const sb = getSupabase();
  const { data, error } = await sb.from("books").select("*").eq("id", id).limit(1).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  return toBook(data as BookRow);
}

/* ======================================================== */
/*  ADMIN: livros                                            */
/* ======================================================== */

export async function createBook(input: BookCreate): Promise<Book> {
  const sb = getSupabase();
  const { data, error } = await sb
    .from("books")
    .insert({
      title: input.title,
      author: input.author,
      isbn: input.isbn,
      genre: input.genre,
      year: input.year,
      pages: input.pages,
      synopsis: input.synopsis,
      cover_url: input.cover_url ?? null,
      stock: input.stock,
    })
    .select("*")
    .limit(1)
    .single();

  if (error) throw new Error(error.message);
  return toBook(data as BookRow);
}

export async function updateBook(id: string, input: Partial<BookCreate>): Promise<Book> {
  const sb = getSupabase();
  const payload: Partial<BookRow> = {
    ...(input.title && { title: input.title }),
    ...(input.author && { author: input.author }),
    ...(input.isbn && { isbn: input.isbn }),
    ...(input.genre && { genre: input.genre }),
    ...(input.year && { year: input.year }),
    ...(input.pages && { pages: input.pages }),
    ...(input.synopsis && { synopsis: input.synopsis }),
    ...(input.cover_url !== undefined && { cover_url: input.cover_url ?? null }),
    ...(input.stock !== undefined && { stock: input.stock }),
  };
  const { data, error } = await sb
    .from("books")
    .update(payload)
    .eq("id", id)
    .select("*")
    .limit(1)
    .single();
  if (error) throw new Error(error.message);
  return toBook(data as BookRow);
}

export async function deleteBook(id: string): Promise<void> {
  const sb = getSupabase();
  const { error } = await sb.from("books").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

/* ======================================================== */
/*  EMPRESTIMOS                                              */
/* ======================================================== */

export async function myLoans(): Promise<Array<Loan & { book: Book }>> {
  const sb = getSupabase();
  const { data: user } = await sb.auth.getUser();
  if (!user.user) return [];
  const { data, error } = await sb
    .from("loans")
    .select(`*, book:books(*)`)
    .eq("user_id", user.user.id)
    .order("checkout_at", { ascending: false });
  if (error) throw new Error(error.message);

  const rows = (data as Array<LoanRow & { book: BookRow }>) ?? [];
  return rows.map((r) => ({ ...toLoan(r), book: toBook(r.book) }));
}

export async function requestLoan(bookId: string): Promise<Loan> {
  const sb = getSupabase();
  const { data: who } = await sb.auth.getUser();
  if (!who.user) throw new Error("Autenticação necessária.");

  // Validação cliente-side antes de acionar a RPC/insert (políticas RLS também checam)
  const book = await getBook(bookId);
  if (!book) throw new Error("Livro não encontrado.");

  const { count: activeCount, error: activeErr } = await sb
    .from("loans")
    .select("*", { count: "exact", head: true })
    .eq("user_id", who.user.id)
    .eq("status", "active");
  if (activeErr) throw new Error(activeErr.message);
  if ((activeCount ?? 0) >= MAX_ACTIVE_LOANS_PER_USER) {
    throw new Error(`Limite de ${MAX_ACTIVE_LOANS_PER_USER} empréstimos ativos atingido.`);
  }

  const now = new Date();
  const due = new Date(now.getTime() + LOAN_DAYS * 86400000);

  const { data, error } = await sb
    .from("loans")
    .insert({
      book_id: bookId,
      user_id: who.user.id,
      due_at: due.toISOString(),
      status: "active",
    })
    .select("*")
    .limit(1)
    .single();
  if (error) throw new Error(error.message);
  return toLoan(data as LoanRow);
}

export async function returnLoan(loanId: string): Promise<Loan> {
  const sb = getSupabase();
  const { data: who } = await sb.auth.getUser();
  if (!who.user) throw new Error("Autenticação necessária.");

  // Busca o empréstimo (RLS garante visibilidade)
  const { data: loan, error: findErr } = await sb
    .from("loans")
    .select("*")
    .eq("id", loanId)
    .limit(1)
    .maybeSingle();
  if (findErr) throw new Error(findErr.message);
  if (!loan) throw new Error("Empréstimo não encontrado.");
  const row = loan as LoanRow;
  if (row.status !== "active") throw new Error("Este empréstimo já foi fechado.");

  const { data: updated, error } = await sb
    .from("loans")
    .update({ status: "returned", returned_at: new Date().toISOString() })
    .eq("id", loanId)
    .select("*")
    .limit(1)
    .single();
  if (error) throw new Error(error.message);
  return toLoan(updated as LoanRow);
}

/* ======================================================== */
/*  ADMIN                                                    */
/* ======================================================== */

export async function listUsers(): Promise<User[]> {
  const sb = getSupabase();
  const { data, error } = await sb.from("profiles").select("*").order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return ((data as ProfileRow[]) ?? []).map(toUser);
}

export async function toggleUserActive(id: string): Promise<User> {
  const sb = getSupabase();
  const { data: current, error: curErr } = await sb
    .from("profiles")
    .select("active, id")
    .eq("id", id)
    .limit(1)
    .maybeSingle();
  if (curErr || !current) throw new Error("Usuário não encontrado.");

  const { data, error } = await sb
    .from("profiles")
    .update({ active: !(current as { active: boolean }).active })
    .eq("id", id)
    .select("*")
    .limit(1)
    .single();
  if (error) throw new Error(error.message);
  return toUser(data as ProfileRow);
}

export async function listLoansAdmin(): Promise<Array<Loan & { book: Book; user: User }>> {
  const sb = getSupabase();
  const { data, error } = await sb
    .from("loans")
    .select(`*, book:books(*), user:profiles(*)`)
    .order("checkout_at", { ascending: false });
  if (error) throw new Error(error.message);
  const rows = (data as Array<LoanRow & { book: BookRow; user: ProfileRow }>) ?? [];
  return rows.map((r) => ({
    ...toLoan(r),
    book: toBook(r.book),
    user: toUser(r.user),
  }));
}

export async function metrics(): Promise<{
  totalBooks: number;
  totalUsers: number;
  activeLoans: number;
  overdueLoans: number;
  byGenre: Array<{ genre: string; count: number }>;
}> {
  const sb = getSupabase();

  const counts = await Promise.all([
    sb.from("books").select("*", { count: "exact", head: true }),
    sb.from("profiles").select("*", { count: "exact", head: true }),
    sb.from("loans").select("*", { count: "exact", head: true }).eq("status", "active"),
    sb.from("loans").select("*", { count: "exact", head: true }).eq("status", "expired"),
  ]).then((results) => results.map((r) => (r as unknown as { count: number | null; error: unknown }).count ?? 0));

  let byGenre: Array<{ genre: string; count: number }> = [];
  try {
    const { data: all } = await sb.from("books").select("genre");
    const map = new Map<string, number>();
    ((all as unknown as Array<{ genre: string }>) ?? []).forEach((r) =>
      map.set(r.genre, (map.get(r.genre) ?? 0) + 1),
    );
    byGenre = Array.from(map.entries())
      .map(([genre, count]) => ({ genre, count }))
      .sort((a, b) => b.count - a.count);
  } catch {
    // ignora
  }

  return {
    totalBooks: counts[0],
    totalUsers: counts[1],
    activeLoans: counts[2],
    overdueLoans: counts[3],
    byGenre,
  };
}
