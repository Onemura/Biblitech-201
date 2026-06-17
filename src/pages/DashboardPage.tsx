import { useMemo } from "react";
import { Link } from "react-router";
import {
  BookOpen, BookOpenText, Clock, AlertTriangle, CheckCircle2, CalendarDays, BookMarked, XCircle, ShieldCheck, ArrowRight,
} from "lucide-react";
import { PageHeader, Badge, Card, EmptyState, Skeleton } from "../components/ui/Primitives";
import { Button } from "../components/ui/Button";
import { useAuth } from "../providers/AuthProvider";
import { useMyLoans, useReturnLoan } from "../hooks/useLoans";
import { useToast } from "../providers/ToastProvider";
import { LOAN_DAYS, MAX_ACTIVE_LOANS_PER_USER, type Loan } from "../lib/schemas";

type LoanWithBook = Loan & { book: { id: string; title: string; author: string; cover_url: string | null } };

function fmt(d: Date): string {
  return new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" }).format(d);
}
function daysBetween(d: Date): number {
  return Math.ceil((d.getTime() - Date.now()) / 86400000);
}

export function DashboardPage() {
  const { user, logout } = useAuth();
  const { success, error } = useToast();
  const { data: loans, isLoading } = useMyLoans();
  const list = (loans as LoanWithBook[]) ?? [];
  const returnMut = useReturnLoan();

  const active = useMemo(() => list.filter((l) => l.status === "active"), [list]);
  const history = useMemo(() => list.filter((l) => l.status !== "active"), [list]);

  if (!user) return null;

  async function handleReturn(id: string, title: string) {
    try {
      await returnMut.mutateAsync(id);
      success(`"${title}" devolvido com sucesso.`);
    } catch (err) {
      error(err instanceof Error ? err.message : "Erro ao devolver.");
    }
  }

  const firstName = user.name.split(" ")[0] ?? "leitor";
  const progress = Math.min(100, (active.length / MAX_ACTIVE_LOANS_PER_USER) * 100);

  return (
    <div className="flex flex-col gap-10">
      <PageHeader
        title={`Olá, ${firstName} 👋`}
        subtitle="Acompanhe seus empréstimos ativos, histórico e gerencie sua leitura."
        actions={
          <>
            <Badge tone="indigo">
              <ShieldCheck aria-hidden className="h-3 w-3" /> {user.role === "admin" ? "Administrador" : "Leitor"}
            </Badge>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                logout();
                success("Sessão encerrada.");
              }}
            >
              Sair
            </Button>
          </>
        }
      />

      <section className="grid gap-4 sm:grid-cols-3">
        <Card className="p-6">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-slate-500 dark:text-slate-400">Empréstimos ativos</p>
              <p className="mt-2 text-3xl font-semibold">{active.length}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">de {MAX_ACTIVE_LOANS_PER_USER} permitidos</p>
            </div>
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-100 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-300">
              <BookMarked aria-hidden className="h-5 w-5" />
            </span>
          </div>
          <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800" aria-hidden>
            <div className="h-full bg-indigo-500" style={{ width: `${progress}%` }} />
          </div>
        </Card>
        <Card className="p-6">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-slate-500 dark:text-slate-400">Histórico</p>
              <p className="mt-2 text-3xl font-semibold">{list.length}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">livro(s) emprestados</p>
            </div>
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
              <BookOpenText aria-hidden className="h-5 w-5" />
            </span>
          </div>
        </Card>
        <Card className="p-6">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-slate-500 dark:text-slate-400">Atrasados</p>
              <p className="mt-2 text-3xl font-semibold">{list.filter((l) => l.status === "expired").length}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">requerem devolução</p>
            </div>
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300">
              <Clock aria-hidden className="h-5 w-5" />
            </span>
          </div>
        </Card>
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Empréstimos ativos</h2>
          <Link to="/" className="inline-flex items-center gap-1 text-sm text-indigo-600 hover:text-indigo-500">
            Explorar catálogo
            <ArrowRight aria-hidden className="h-4 w-4" />
          </Link>
        </div>
        {isLoading ? (
          <div className="grid gap-3 sm:grid-cols-2">
            {[0, 1].map((i) => (
              <Skeleton key={i} className="h-32 w-full rounded-2xl" />
            ))}
          </div>
        ) : active.length === 0 ? (
          <EmptyState
            icon={<BookOpen aria-hidden className="h-6 w-6" />}
            title="Nenhum empréstimo ativo"
            description={`Você não está com nenhum livro no momento. Prazo padrão de ${LOAN_DAYS} dias.`}
            action={
              <Link to="/">
                <Button variant="primary" size="sm">
                  Escolher um livro
                </Button>
              </Link>
            }
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {active.map((loan) => {
              const days = daysBetween(loan.due_at);
              const overdue = days < 0;
              return (
                <Card key={loan.id} className="flex flex-col gap-3 p-5">
                  <div className="flex items-start gap-4">
                    <div className="grid h-14 w-10 shrink-0 overflow-hidden rounded-lg bg-gradient-to-br from-slate-200 to-slate-100 dark:from-slate-800 dark:to-slate-900">
                      {loan.book.cover_url ? (
                        <img src={loan.book.cover_url} alt="" className="h-full w-full object-cover" />
                      ) : null}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-semibold leading-tight">{loan.book.title}</h3>
                        <Badge tone={overdue ? "rose" : "emerald"}>{overdue ? "Atrasado" : "Ativo"}</Badge>
                      </div>
                      <p className="text-sm text-slate-500 dark:text-slate-400">{loan.book.author}</p>
                      <div className="mt-3 grid gap-2 text-xs text-slate-500 dark:text-slate-400 sm:grid-cols-2">
                        <div className="flex items-center gap-1.5">
                          <CalendarDays aria-hidden className="h-3.5 w-3.5" />
                          Retirada: {fmt(loan.checkout_at)}
                        </div>
                        <div className="flex items-center gap-1.5">
                          {overdue ? <XCircle aria-hidden className="h-3.5 w-3.5" /> : <CheckCircle2 aria-hidden className="h-3.5 w-3.5" />}
                          Vencimento: {fmt(loan.due_at)}
                          <span className="ml-1 font-medium">
                            ({overdue ? `atrasado ${Math.abs(days)}d` : `faltam ${days}d`})
                          </span>
                        </div>
                      </div>
                      <div className="mt-4">
                        <Button
                          size="sm"
                          variant="primary"
                          onClick={() => handleReturn(loan.id, loan.book.title)}
                          loading={returnMut.isPending}
                          leftIcon={<CheckCircle2 aria-hidden className="h-4 w-4" />}
                        >
                          Devolver
                        </Button>
                      </div>
                    </div>
                  </div>
                  <div className="border-t border-slate-200 pt-3 dark:border-slate-800">
                    <Link to={`/books/${loan.book_id}`} className="text-sm text-indigo-600 hover:text-indigo-500">
                      Ver detalhes do livro →
                    </Link>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold">Histórico</h2>
        {history.length === 0 ? (
          <EmptyState
            icon={<BookOpenText aria-hidden className="h-6 w-6" />}
            title="Sem histórico"
            description="Assim que você devolver livros, eles aparecerão aqui."
          />
        ) : (
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-sm dark:divide-slate-800">
                <thead className="bg-slate-50 text-left text-xs uppercase tracking-wider text-slate-500 dark:bg-slate-900 dark:text-slate-400">
                  <tr>
                    <th className="px-6 py-3 font-semibold">Livro</th>
                    <th className="px-6 py-3 font-semibold">Retirada</th>
                    <th className="px-6 py-3 font-semibold">Vencimento</th>
                    <th className="px-6 py-3 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {history.map((l) => (
                    <tr key={l.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-900/40">
                      <td className="px-6 py-4">
                        <Link to={`/books/${l.book_id}`} className="font-medium text-slate-900 hover:text-indigo-600 dark:text-slate-100">
                          {l.book.title}
                        </Link>
                        <div className="text-xs text-slate-500 dark:text-slate-400">{l.book.author}</div>
                      </td>
                      <td className="px-6 py-4 text-slate-600 dark:text-slate-400">{fmt(l.checkout_at)}</td>
                      <td className="px-6 py-4 text-slate-600 dark:text-slate-400">{fmt(l.due_at)}</td>
                      <td className="px-6 py-4">
                        {l.status === "returned" ? (
                          <Badge tone="emerald">Devolvido em {l.returned_at ? fmt(l.returned_at) : ""}</Badge>
                        ) : (
                          <Badge tone="rose">
                            <AlertTriangle aria-hidden className="h-3 w-3" /> Expirado
                          </Badge>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </section>
    </div>
  );
}
