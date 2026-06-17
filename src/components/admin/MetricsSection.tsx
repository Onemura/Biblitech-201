import { Card, EmptyState, Skeleton } from "../ui/Primitives";
import { useMetrics } from "../../hooks/useLoans";

export function MetricsSection() {
  const { data, isLoading, error } = useMetrics();

  if (isLoading) {
    return (
      <div className="grid gap-4 sm:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-28 w-full rounded-2xl" />
        ))}
      </div>
    );
  }

  if (error || !data) {
    return <EmptyState title="Sem dados" description="Não foi possível carregar as métricas." />;
  }

  return (
    <div className="flex flex-col gap-6">
      <section className="grid gap-4 sm:grid-cols-4">
        <Card className="p-6">
          <p className="text-sm text-slate-500 dark:text-slate-400">Livros cadastrados</p>
          <p className="mt-2 text-3xl font-semibold">{data.totalBooks}</p>
        </Card>
        <Card className="p-6">
          <p className="text-sm text-slate-500 dark:text-slate-400">Usuários</p>
          <p className="mt-2 text-3xl font-semibold">{data.totalUsers}</p>
        </Card>
        <Card className="p-6">
          <p className="text-sm text-slate-500 dark:text-slate-400">Empréstimos ativos</p>
          <p className="mt-2 text-3xl font-semibold">{data.activeLoans}</p>
        </Card>
        <Card className="p-6">
          <p className="text-sm text-slate-500 dark:text-slate-400">Atrasados</p>
          <p className="mt-2 text-3xl font-semibold text-rose-600 dark:text-rose-400">{data.overdueLoans}</p>
        </Card>
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold">Distribuição por gênero</h2>
        <Card className="p-6">
          <div className="space-y-3">
            {data.byGenre.map((row) => {
              const max = Math.max(...data.byGenre.map((r) => r.count), 1);
              const pct = (row.count / max) * 100;
              return (
                <div key={row.genre}>
                  <div className="mb-1 flex items-center justify-between text-sm">
                    <span className="font-medium">{row.genre}</span>
                    <span className="text-slate-500 dark:text-slate-400">{row.count} livro(s)</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                    <div className="h-full bg-indigo-500" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </section>
    </div>
  );
}
