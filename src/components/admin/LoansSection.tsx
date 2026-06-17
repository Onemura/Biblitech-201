import { useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle } from "lucide-react";
import { Card, Badge, EmptyState, Skeleton } from "../ui/Primitives";
import { Button } from "../ui/Button";
import { useLoansAdmin } from "../../hooks/useLoans";
import { useToast } from "../../providers/ToastProvider";
import { library } from "../../lib/api";
import type { Book, Loan, User } from "../../lib/schemas";
import { fmtDate } from "../../pages/AdminPage";

type LoanRow = Loan & { book: Book; user: User };
type Filter = "all" | "active" | "returned" | "expired";

const FILTERS: Array<{ id: Filter; label: string }> = [
  { id: "all", label: "Todos" },
  { id: "active", label: "Ativos" },
  { id: "returned", label: "Devolvidos" },
  { id: "expired", label: "Expirados" },
];

export function LoansSection() {
  const { data, isLoading } = useLoansAdmin();
  const rows = (data as LoanRow[]) ?? [];
  const [filter, setFilter] = useState<Filter>("all");
  const filtered = useMemo(() => (filter === "all" ? rows : rows.filter((r) => r.status === filter)), [rows, filter]);
  const { success, error } = useToast();
  const qc = useQueryClient();
  const returnMut = useMutation({ mutationFn: (id: string) => library.returnLoan(id) });

  async function handleReturn(l: LoanRow) {
    try {
      await returnMut.mutateAsync(l.id);
      success(`Devolução confirmada: ${l.book.title}`);
      qc.invalidateQueries({ queryKey: ["loans"] });
    } catch (err) {
      error(err instanceof Error ? err.message : "Erro.");
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            onClick={() => setFilter(f.id)}
            className={
              "rounded-lg px-3 py-1.5 text-sm font-medium ring-1 ring-inset ring-slate-200 dark:ring-slate-800 " +
              (filter === f.id
                ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900"
                : "bg-white text-slate-700 dark:bg-slate-900 dark:text-slate-200")
            }
          >
            {f.label}
          </button>
        ))}
      </div>
      {isLoading ? (
        <Skeleton className="h-40 w-full rounded-2xl" />
      ) : filtered.length === 0 ? (
        <EmptyState icon={<AlertTriangle aria-hidden className="h-6 w-6" />} title="Nenhum empréstimo" description="Ajuste o filtro para ver outros registros." />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm dark:divide-slate-800">
              <thead className="bg-slate-50 text-left text-xs uppercase tracking-wider text-slate-500 dark:bg-slate-900 dark:text-slate-400">
                <tr>
                  <th className="px-6 py-3 font-semibold">Livro</th>
                  <th className="px-6 py-3 font-semibold">Usuário</th>
                  <th className="px-6 py-3 font-semibold">Retirada</th>
                  <th className="px-6 py-3 font-semibold">Vencimento</th>
                  <th className="px-6 py-3 font-semibold">Status</th>
                  <th className="px-6 py-3 text-right font-semibold">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {filtered.map((l) => (
                  <tr key={l.id}>
                    <td className="px-6 py-4">
                      <div className="font-medium">{l.book.title}</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">{l.book.author}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-medium">{l.user.name}</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">{l.user.email}</div>
                    </td>
                    <td className="px-6 py-4 text-slate-600 dark:text-slate-400">{fmtDate(l.checkout_at)}</td>
                    <td className="px-6 py-4 text-slate-600 dark:text-slate-400">{fmtDate(l.due_at)}</td>
                    <td className="px-6 py-4">
                      <Badge tone={l.status === "active" ? "emerald" : l.status === "returned" ? "slate" : "rose"}>
                        {l.status === "active" ? "Ativo" : l.status === "returned" ? "Devolvido" : "Expirado"}
                      </Badge>
                    </td>
                    <td className="px-6 py-4 text-right">
                      {l.status === "active" && (
                        <Button size="sm" variant="outline" onClick={() => handleReturn(l)} disabled={returnMut.isPending}>
                          Marcar devolvido
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
