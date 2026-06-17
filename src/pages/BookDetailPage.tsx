import { useMemo } from "react";
import { Link, useParams, useNavigate } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  BookOpenText,
  Calendar,
  BookMarked,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  UserCheck,
  Clock,
} from "lucide-react";
import { Button } from "../components/ui/Button";
import { Badge, EmptyState, PageHeader, Skeleton } from "../components/ui/Primitives";
import { BookCoverImage } from "../components/books/BookCover";
import { useBook } from "../hooks/useBooks";
import { useMyLoans, useRequestLoan, useReturnLoan } from "../hooks/useLoans";
import { useAuth } from "../providers/AuthProvider";
import { useToast } from "../providers/ToastProvider";
import { MAX_ACTIVE_LOANS_PER_USER, LOAN_DAYS } from "../lib/schemas";

function formatDate(d: Date): string {
  return new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" }).format(d);
}

function daysUntil(d: Date): number {
  const ms = d.getTime() - Date.now();
  return Math.ceil(ms / 86400000);
}

export function BookDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { success, error, info } = useToast();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const { data: book, isLoading: bookLoading, error: bookError } = useBook(id);
  const { data: myLoans = [], isLoading: loansLoading } = useMyLoans();
  const loanMutation = useRequestLoan();
  const returnMutation = useReturnLoan();

  const activeLoan = useMemo(
    () => myLoans.find((l) => l.book_id === id && l.status === "active"),
    [myLoans, id],
  );
  const pastLoans = useMemo(
    () => myLoans.filter((l) => l.book_id === id && l.status !== "active"),
    [myLoans, id],
  );

  if (bookLoading) {
    return (
      <div className="grid gap-8 lg:grid-cols-[320px_1fr]">
        <Skeleton className="aspect-[3/4] w-full rounded-2xl" />
        <div className="space-y-4">
          <Skeleton className="h-8 w-1/3" />
          <Skeleton className="h-10 w-2/3" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-3/4" />
        </div>
      </div>
    );
  }

  if (bookError || !book) {
    return (
      <EmptyState
        icon={<BookOpenText aria-hidden className="h-6 w-6" />}
        title="Livro não encontrado"
        description="O título solicitado não existe ou foi removido do acervo."
        action={
          <Link to="/">
            <Button variant="outline" size="sm">
              <ArrowLeft aria-hidden className="h-4 w-4" />
              Voltar ao catálogo
            </Button>
          </Link>
        }
      />
    );
  }

  const currentBook = book;
  const available = currentBook.stock;
  const statusTone = available > 0 ? "emerald" : "rose";
  const myActiveCount = myLoans.filter((l) => l.status === "active").length;
  const canRequest = Boolean(user) && !activeLoan && available > 0 && myActiveCount < MAX_ACTIVE_LOANS_PER_USER;

  async function handleRequest() {
    if (!user) {
      info("Entre na sua conta para solicitar empréstimo.");
      navigate("/login");
      return;
    }
    try {
      await loanMutation.mutateAsync(currentBook.id);
      success(`Empréstimo de "${currentBook.title}" solicitado com sucesso!`);
      qc.invalidateQueries({ queryKey: ["books"] });
    } catch (err) {
      error(err instanceof Error ? err.message : "Não foi possível concluir a solicitação.");
    }
  }

  async function handleReturn(loanId: string) {
    try {
      await returnMutation.mutateAsync(loanId);
      success("Devolução confirmada. Obrigado por ler com a BiblioTech!");
      qc.invalidateQueries({ queryKey: ["books"] });
    } catch (err) {
      error(err instanceof Error ? err.message : "Erro ao processar devolução.");
    }
  }

  // cover removido — agora resolvido em BookCoverImage via useSingleCover

  return (
    <div className="flex flex-col gap-10">
      <Link to="/" className="inline-flex w-fit items-center gap-2 text-sm text-slate-400 hover:text-cyan-300 dark:text-slate-400 dark:hover:text-cyan-300">
        <ArrowLeft aria-hidden className="h-4 w-4" />
        Voltar ao catálogo
      </Link>

      <div className="grid gap-8 lg:grid-cols-[320px_1fr]">
        <BookCoverImage book={currentBook} />
        

        <div>
          <PageHeader
            title={currentBook.title}
            subtitle={currentBook.author}
            actions={
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="cyan">
                  <BookMarked aria-hidden className="h-3 w-3" /> {currentBook.genre}
                </Badge>
                <Badge tone={statusTone as "emerald" | "rose"}>
                  {available > 0 ? <CheckCircle2 aria-hidden className="h-3 w-3" /> : <AlertTriangle aria-hidden className="h-3 w-3" />}
                  {available > 0 ? `${available} disponível` : "Indisponível"}
                </Badge>
              </div>
            }
          />

          <div className="mt-6 grid gap-3 text-sm sm:grid-cols-3">
            <div className="rounded-xl border border-cyan-500/30 bg-slate-900/60 p-4 dark:border-cyan-500/40 dark:bg-slate-900/60">
              <div className="text-xs uppercase tracking-widest text-cyan-400/80 dark:text-cyan-400/80">Ano</div>
              <div className="mt-1 text-lg font-semibold text-cyan-300">{currentBook.year}</div>
            </div>
            <div className="rounded-xl border border-purple-500/30 bg-slate-900/60 p-4 dark:border-purple-500/40 dark:bg-slate-900/60">
              <div className="text-xs uppercase tracking-widest text-purple-400/80 dark:text-purple-400/80">Páginas</div>
              <div className="mt-1 text-lg font-semibold text-purple-300">{currentBook.pages}</div>
            </div>
            <div className="rounded-xl border border-blue-500/30 bg-slate-900/60 p-4 dark:border-blue-500/40 dark:bg-slate-900/60">
              <div className="text-xs uppercase tracking-widest text-blue-400/80 dark:text-blue-400/80">ISBN</div>
              <div className="mt-1 truncate text-sm font-semibold text-blue-300" title={currentBook.isbn}>{currentBook.isbn}</div>
            </div>
          </div>

          <section className="mt-8">
            <h2 className="text-lg font-semibold text-cyan-300">Sinopse</h2>
            <p className="mt-3 whitespace-pre-line leading-relaxed text-slate-300 dark:text-slate-300">{currentBook.synopsis}</p>
          </section>

          <section className="mt-8 rounded-2xl border border-cyan-500/30 bg-slate-900/60 p-6 shadow-lg shadow-cyan-500/20 dark:border-cyan-500/40 dark:bg-slate-900/60">
            <h2 className="flex items-center gap-2 text-lg font-semibold text-cyan-300">
              <UserCheck aria-hidden className="h-5 w-5 text-cyan-400" />
              Empréstimo Arcano
            </h2>
            <p className="mt-2 text-sm text-slate-400 dark:text-slate-400">
              Período padrão de <strong className="text-cyan-300">{LOAN_DAYS} dias</strong>. Limite de{" "}
              <strong className="text-cyan-300">{MAX_ACTIVE_LOANS_PER_USER}</strong> empréstimos ativos por usuário.
            </p>

            {loansLoading ? (
              <div className="mt-4 flex items-center gap-2 text-sm text-slate-500">
                <Loader2 aria-hidden className="h-4 w-4 animate-spin" />
                Verificando seu histórico…
              </div>
            ) : activeLoan ? (
              <div className="mt-4 rounded-xl border border-emerald-300/60 bg-gradient-to-r from-emerald-50/90 to-emerald-50/50 p-5 shadow-sm shadow-emerald-200/30 dark:border-emerald-800 dark:from-emerald-950/40 dark:to-emerald-950/20">
                <div className="flex items-center gap-2 text-emerald-800 font-semibold dark:text-emerald-200">
                  <CheckCircle2 aria-hidden className="h-5 w-5" />
                  <span>Você está com este exemplar</span>
                </div>
                <p className="mt-2 text-sm text-emerald-900/80 dark:text-emerald-100/80">
                  Retirado em <strong>{formatDate(activeLoan.checkout_at)}</strong>. Data limite para devolução:{" "}
                  <strong>{formatDate(activeLoan.due_at)}</strong> (
                  {daysUntil(activeLoan.due_at) >= 0
                    ? `faltam ${daysUntil(activeLoan.due_at)} dia(s)`
                    : `atrasado em ${Math.abs(daysUntil(activeLoan.due_at))} dia(s)`}
                  ).
                </p>
                <div className="mt-3">
                  <Button
                    variant="primary"
                    onClick={() => handleReturn(activeLoan.id)}
                    loading={returnMutation.isPending}
                    leftIcon={<Calendar aria-hidden className="h-4 w-4" />}
                  >
                    Devolver agora
                  </Button>
                </div>
              </div>
            ) : (
              <div className="mt-4 flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="text-sm text-slate-600 dark:text-slate-400">
                  {user ? (
                    <>
                      Você tem <strong>{myActiveCount}</strong> de {MAX_ACTIVE_LOANS_PER_USER} empréstimos ativos.
                    </>
                  ) : (
                    <>Entre na sua conta para solicitar este exemplar.</>
                  )}
                </div>
                <Button
                  size="lg"
                  variant="primary"
                  disabled={!canRequest}
                  loading={loanMutation.isPending}
                  leftIcon={<BookMarked aria-hidden className="h-4 w-4" />}
                  onClick={handleRequest}
                >
                  {!user
                    ? "Entrar para solicitar"
                    : activeLoan
                    ? "Você já tem este livro"
                    : available === 0
                    ? "Indisponível no momento"
                    : myActiveCount >= MAX_ACTIVE_LOANS_PER_USER
                    ? "Limite de empréstimos atingido"
                    : "Solicitar empréstimo"}
                </Button>
              </div>
            )}
          </section>

          {pastLoans.length > 0 && (
            <section className="mt-8">
              <h2 className="flex items-center gap-2 text-lg font-semibold">
                <Clock aria-hidden className="h-5 w-5 text-slate-500" />
                Seu histórico com este livro
              </h2>
              <ul className="mt-4 space-y-3 text-sm">
                {pastLoans.map((l) => (
                  <li key={l.id} className="flex items-center justify-between rounded-xl border border-slate-200 bg-white/70 p-4 dark:border-slate-800 dark:bg-slate-900/60">
                    <div>
                      <div>
                        <span className="text-slate-500 dark:text-slate-400">Retirada:</span> {formatDate(l.checkout_at)}
                      </div>
                      <div>
                        <span className="text-slate-500 dark:text-slate-400">
                          {l.status === "returned" ? "Devolvido em:" : "Expirado em:"}
                        </span>{" "}
                        {l.returned_at ? formatDate(l.returned_at) : formatDate(l.due_at)}
                      </div>
                    </div>
                    <Badge tone={l.status === "returned" ? "emerald" : "rose"}>{l.status === "returned" ? "Devolvido" : "Expirado"}</Badge>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
