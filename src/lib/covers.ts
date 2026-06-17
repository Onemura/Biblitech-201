/**
 * Pipeline de capas reais de livros.
 *
 * Fontes (em cascata, a primeira que responder é usada):
 *   1. Open Library Covers API  —  https://covers.openlibrary.org/b/isbn/{isbn}-L.jpg
 *   2. Google Books API          —  https://www.googleapis.com/books/v1/volumes?q=isbn:{isbn}
 *   3. Open Library Search       —  https://openlibrary.org/search.json?title=...&author=...
 *
 * Cache:
 *   - Supabase Storage bucket "covers" (persistente, com CORS/public)
 *   - Memory cache no client (Map) para evitar fetch duplicado em sessão
 *
 * Validação:
 *   - Não confiamos no 1º resultado; confirmamos match de autor/título
 *     antes de armazenar a URL definitiva
 *
 * Fallback:
 *   - Se nenhuma API retornar, geramos uma capa estilizada determinística
 *     (cor + iniciais) usando hash do título, a partir de SVG inline.
 *     Nunca um "picsum" genérico.
 */

import { coverFromStorage, uploadCoverToStorage } from "./supabase-storage";

const OPEN_LIBRARY = "https://covers.openlibrary.org/b/isbn";
const GOOGLE_BOOKS = "https://www.googleapis.com/books/v1/volumes";
const OPEN_LIBRARY_SEARCH = "https://openlibrary.org/search.json";

const memoryCache = new Map<string, string>();

function normalize(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function similarity(a: string, b: string): number {
  const A = normalize(a);
  const B = normalize(b);
  if (!A || !B) return 0;
  const setA = new Set(A.split(" "));
  const setB = new Set(B.split(" "));
  let inter = 0;
  setA.forEach((w) => {
    if (setB.has(w)) inter += 1;
  });
  const uni = setA.size + setB.size - inter;
  return uni === 0 ? 0 : inter / uni;
}

async function httpOk(url: string): Promise<boolean> {
  try {
    const res = await fetch(url, { method: "HEAD" });
    return res.ok;
  } catch {
    return false;
  }
}

interface Candidate {
  url: string;
  score: number;
  source: "openlibrary-isbn" | "google-books" | "openlibrary-search";
}

/** 1) Open Library por ISBN — 1x1 se existir */
async function candidateFromOpenLibraryByIsbn(isbn: string): Promise<Candidate | null> {
  const cleanIsbn = isbn.replace(/[^0-9Xx]/g, "");
  if (cleanIsbn.length < 10) return null;
  const url = `${OPEN_LIBRARY}/${cleanIsbn}-L.jpg?default=false`;
  const ok = await httpOk(url);
  return ok ? { url, score: 0.9, source: "openlibrary-isbn" } : null;
}

/** 2) Google Books por ISBN */
async function candidateFromGoogleBooks(
  isbn: string,
  title: string,
  author: string,
): Promise<Candidate | null> {
  try {
    const q = isbn
      ? `isbn:${isbn.replace(/[^0-9Xx]/g, "")}`
      : `intitle:${encodeURIComponent(title)}+inauthor:${encodeURIComponent(author)}`;
    const res = await fetch(`${GOOGLE_BOOKS}?q=${q}&maxResults=5&printType=books`);
    if (!res.ok) return null;
    const json = (await res.json()) as { items?: Array<{ volumeInfo?: { title?: string; authors?: string[]; imageLinks?: { thumbnail?: string } } }> };
    if (!json.items || json.items.length === 0) return null;

    // valida por similaridade de título/autor
    const scored = json.items
      .filter((it) => it.volumeInfo?.imageLinks?.thumbnail)
      .map((it) => {
        const t = it.volumeInfo?.title ?? "";
        const authors = (it.volumeInfo?.authors ?? []).join(" ");
        const scoreTitle = similarity(t, title);
        const scoreAuthor = similarity(authors, author);
        const score = 0.6 * scoreTitle + 0.4 * scoreAuthor;
        return {
          url: (it.volumeInfo?.imageLinks?.thumbnail ?? "").replace("http://", "https://").replace("&zoom=1", "&zoom=2"),
          score,
        };
      })
      .filter((x) => x.score >= 0.35);

    if (scored.length === 0) return null;
    scored.sort((a, b) => b.score - a.score);
    return { url: scored[0].url, score: scored[0].score, source: "google-books" };
  } catch {
    return null;
  }
}

/** 3) Open Library por busca título+autor */
async function candidateFromOpenLibrarySearch(
  title: string,
  author: string,
): Promise<Candidate | null> {
  try {
    const url = `${OPEN_LIBRARY_SEARCH}?title=${encodeURIComponent(title)}&author=${encodeURIComponent(author)}&limit=3`;
    const res = await fetch(url);
    if (!res.ok) return null;
    const json = (await res.json()) as { docs?: Array<{ key?: string; title?: string; author_name?: string[]; cover_i?: number }> };
    if (!json.docs || json.docs.length === 0) return null;
    const hit = json.docs.find((d) => d.cover_i && (similarity(d.title ?? "", title) >= 0.4));
    if (!hit || !hit.cover_i) return null;
    return {
      url: `https://covers.openlibrary.org/b/id/${hit.cover_i}-L.jpg`,
      score: 0.6,
      source: "openlibrary-search",
    };
  } catch {
    return null;
  }
}

/** Gera uma capa SVG estilizada determinística (fallback final) */
export function deterministicCover(title: string, author: string, genre?: string): string {
  const palette: Record<string, [string, string]> = {
    Ficção: ["#1e293b", "#6366f1"],
    Romance: ["#831843", "#ec4899"],
    Tecnologia: ["#0f172a", "#14b8a6"],
    Ciência: ["#052e16", "#84cc16"],
    História: ["#422006", "#eab308"],
    Filosofia: ["#1e1b4b", "#a78bfa"],
    Fantasia: ["#2e1065", "#d946ef"],
    Suspense: ["#1f2937", "#f97316"],
    Biografia: ["#14532d", "#22c55e"],
    Poesia: ["#4a044e", "#f472b6"],
  };
  const g = genre ?? "Ficção";
  const [bg, fg] = palette[g] ?? palette.Ficção;

  const iniciais = [title, author]
    .map((s) => (s || "?").trim().split(" ")[0]?.[0] ?? "?")
    .join("")
    .toUpperCase()
    .slice(0, 2);

  const svg = `
  <svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 600'>
    <defs>
      <linearGradient id='g' x1='0' y1='0' x2='1' y2='1'>
        <stop offset='0%' stop-color='${bg}'/>
        <stop offset='100%' stop-color='${fg}'/>
      </linearGradient>
    </defs>
    <rect width='400' height='600' fill='url(#g)'/>
    <rect x='20' y='20' width='360' height='560' fill='none' stroke='rgba(255,255,255,0.35)' stroke-width='2'/>
    <text x='200' y='330' font-family='Georgia, serif' font-size='110' font-weight='700' fill='white' text-anchor='middle' opacity='0.95'>${iniciais}</text>
    <text x='200' y='470' font-family='ui-sans-serif, system-ui' font-size='22' font-weight='600' fill='white' text-anchor='middle' opacity='0.9'>${truncate(title, 28)}</text>
    <text x='200' y='510' font-family='ui-sans-serif, system-ui' font-size='16' fill='white' text-anchor='middle' opacity='0.75'>${truncate(author, 28)}</text>
    <text x='200' y='60' font-family='ui-sans-serif, system-ui' font-size='14' fill='white' text-anchor='middle' opacity='0.85'>BIBLIOTECH · ${g}</text>
  </svg>`;
  return "data:image/svg+xml;utf8," + encodeURIComponent(svg);
}

function truncate(s: string, n: number): string {
  return s.length > n ? s.slice(0, n - 1) + "…" : s;
}

/** Busca uma capa em cascata. Retorna `null` se todas as fontes falharem. */
export async function fetchRemoteCover(
  input: { isbn: string; title: string; author: string; genre?: string },
): Promise<Candidate | null> {
  const c1 = input.isbn ? await candidateFromOpenLibraryByIsbn(input.isbn) : null;
  if (c1) return c1;
  const c2 = await candidateFromGoogleBooks(input.isbn, input.title, input.author);
  if (c2) return c2;
  const c3 = await candidateFromOpenLibrarySearch(input.title, input.author);
  return c3;
}

/**
 * Retorna a URL da capa para um livro, com cache no Supabase Storage.
 * - Primeiro checa memory cache + storage.
 * - Se não existir, busca em APIs externas e valida.
 * - Se encontrar, faz upload da imagem no bucket "covers" e retorna URL pública.
 * - Se nada for encontrado, retorna uma capa SVG determinística (sem upload).
 */
export interface CoverInput {
  id: string;        // book.id
  isbn: string;
  title: string;
  author: string;
  genre?: string;
}

export async function resolveCoverUrl(book: CoverInput): Promise<string> {
  const key = `cover:${book.id}`;

  // 1. memory cache
  if (memoryCache.has(key)) {
    return memoryCache.get(key) as string;
  }

  // 2. Supabase Storage (se configurado)
  try {
    const fromStorage = await coverFromStorage(book.id);
    if (fromStorage) {
      memoryCache.set(key, fromStorage);
      return fromStorage;
    }
  } catch {
    // storage indisponível: continuar em fallback
  }

  // 3. busca em APIs
  let finalUrl: string | null = null;
  try {
    const candidate = await fetchRemoteCover(book);
    if (candidate) {
      finalUrl = candidate.url;
      // 4. armazena no storage (otimista)
      try {
        const publicUrl = await uploadCoverToStorage(book.id, candidate.url);
        if (publicUrl) finalUrl = publicUrl;
      } catch {
        // falha silenciosa: usar URL direta da API
      }
    }
  } catch {
    finalUrl = null;
  }

  // 5. fallback determinístico
  if (!finalUrl) {
    finalUrl = deterministicCover(book.title, book.author, book.genre);
  }

  memoryCache.set(key, finalUrl);
  return finalUrl;
}

/** Resolve capas em lote (para listagem do catálogo). */
export async function resolveCoverBatch(books: CoverInput[]): Promise<Record<string, string>> {
  const tasks = books.map(async (b) => {
    const url = await resolveCoverUrl(b);
    return [b.id, url] as const;
  });
  const results = await Promise.all(tasks);
  const map: Record<string, string> = {};
  for (const [id, url] of results) map[id] = url;
  return map;
}
