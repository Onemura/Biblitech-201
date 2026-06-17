import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { library } from "../lib/api";

const KEY_MY = ["loans", "me"];
const KEY_ADMIN = ["loans", "admin"];

export function useMyLoans() {
  return useQuery({
    queryKey: KEY_MY,
    queryFn: () => library.myLoans(),
  });
}

export function useRequestLoan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (bookId: string) => library.requestLoan(bookId),
    onMutate: async (bookId) => {
      await qc.cancelQueries({ queryKey: KEY_MY });
      const prev = qc.getQueryData<ReturnType<typeof library.myLoans> extends Promise<infer T> ? T : never>(KEY_MY);
      // optimistic update
      qc.setQueryData(KEY_MY, (existing: unknown) => {
        const arr = (existing as Array<unknown> | undefined) ?? [];
        return [
          {
            id: `opt-${bookId}`,
            book_id: bookId,
            status: "active",
            checkout_at: new Date(),
            due_at: new Date(Date.now() + 14 * 86400000),
            returned_at: null,
          },
          ...arr,
        ];
      });
      return { prev };
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY_MY }),
    onError: () => qc.invalidateQueries({ queryKey: KEY_MY }),
  });
}

export function useReturnLoan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (loanId: string) => library.returnLoan(loanId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: KEY_MY });
      qc.invalidateQueries({ queryKey: KEY_ADMIN });
    },
  });
}

export function useLoansAdmin() {
  return useQuery({
    queryKey: KEY_ADMIN,
    queryFn: () => library.listLoansAdmin(),
  });
}

export function useMetrics() {
  return useQuery({
    queryKey: ["admin", "metrics"],
    queryFn: () => library.metrics(),
  });
}
