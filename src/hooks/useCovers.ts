import { useQuery } from "@tanstack/react-query";
import { resolveCoverBatch, type CoverInput } from "../lib/covers";
import type { Book } from "../lib/schemas";

function toCoverInputs(books: Book[]): CoverInput[] {
  return books.map((b) => ({
    id: b.id,
    isbn: b.isbn,
    title: b.title,
    author: b.author,
    genre: b.genre,
  }));
}

export function useCovers(books: Book[] | undefined): Record<string, string> {
  return useQuery({
    queryKey: ["covers", books?.map((b) => `${b.id}:${b.isbn}`).join("|")],
    queryFn: () => (books ? resolveCoverBatch(toCoverInputs(books)) : Promise.resolve({})),
    enabled: Array.isArray(books) && books.length > 0,
    staleTime: Infinity,
    gcTime: 1000 * 60 * 60 * 24,
  }).data ?? Object.fromEntries((books ?? []).map((b) => [b.id, b.cover_url ?? ""]));
}

export function useSingleCover(
  book: { id: string; isbn: string; title: string; author: string; genre?: string } | null | undefined,
): string {
  const input: CoverInput | null = book
    ? { id: book.id, isbn: book.isbn, title: book.title, author: book.author, genre: book.genre }
    : null;
  return useQuery({
    queryKey: ["cover", book?.id, book?.isbn],
    queryFn: () => (input ? import("../lib/covers").then((m) => m.resolveCoverUrl(input)) : Promise.resolve("")),
    enabled: Boolean(book),
    staleTime: Infinity,
    gcTime: 1000 * 60 * 60 * 24,
  }).data ?? "";
}
