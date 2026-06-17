import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { library } from "../lib/api";
import type { BookCreate } from "../lib/schemas";

const QUERY_KEY = ["books"];

export interface BooksFilters {
  search?: string;
  genre?: string;
  year?: number;
  available?: boolean;
  page?: number;
  pageSize?: number;
}

export function useBooks(filters: BooksFilters = {}) {
  return useQuery({
    queryKey: [...QUERY_KEY, filters],
    queryFn: () => library.listBooks(filters),
    placeholderData: (prev) => prev,
  });
}

export function useBook(id: string | undefined) {
  return useQuery({
    queryKey: [...QUERY_KEY, "detail", id],
    queryFn: () => (id ? library.getBook(id) : Promise.resolve(null)),
    enabled: Boolean(id),
  });
}

export function useCreateBook() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: BookCreate) => library.createBook(input),
    onSuccess: () => qc.invalidateQueries({ queryKey: QUERY_KEY }),
  });
}

export function useUpdateBook() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: Partial<BookCreate> }) => library.updateBook(id, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: QUERY_KEY }),
  });
}

export function useDeleteBook() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => library.deleteBook(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: QUERY_KEY }),
  });
}
