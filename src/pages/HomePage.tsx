import { useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { ArrowRight, BookOpenText, Users, BookMarked } from "lucide-react";
import { BookCard, BookCardSkeleton } from "../components/books/BookCard";
import { CatalogFilters } from "../components/books/CatalogFilters";
import { Button } from "../components/ui/Button";
import { EmptyState } from "../components/ui/Primitives";
import { useBooks } from "../hooks/useBooks";
import { useCovers } from "../hooks/useCovers";
import { useAuth } from "../providers/AuthProvider";
import { Link } from "react-router";

export function HomePage() {
  const [params, setParams] = useSearchParams();
  const { user } = useAuth();
  const page = Number(params.get("page") ?? "1") || 1;
  const search = params.get("q") ?? "";
  const genre = params.get("genre") ?? undefined;
  const year = params.get("year") ? Number(params.get("year")) : undefined;
  const available = params.get("available") === "1";
  const [pageSize] = useState(12);

  const { data, isFetching, isLoading, error } = useBooks({
    search,
    genre,
    year,
    available,
    page,
    pageSize,
  });

  const total = data?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const covers = useCovers(data?.items);

  const skeletons = useMemo(() => Array.from({ length: 8 }, (_, i) => i), []);

  return (
    <div className="flex flex-col gap-10">
      {!user && (
        <section className="relative overflow-hidden rounded-[2rem] border border-cyan-500/40 bg-gradient-to-br from-slate-900/90 via-purple-900/50 to-slate-900/90 p-8 text-white shadow-2xl shadow-cyan-500/30 sm:p-16 dark:border-cyan-500/50">
          <div className="absolute -right-40 -top-40 h-[500px] w-[500px] rounded-full bg-cyan-500/20 blur-3xl" aria-hidden />
          <div className="absolute -bottom-32 -left-32 h-[400px] w-[400px] rounded-full bg-purple-500/15 blur-3xl" aria-hidden />
          <div className="absolute top-1/2 left-1/2 h-[300px] w-[300px] rounded-full bg-blue-500/10 blur-3xl -translate-x-1/2 -translate-y-1/2" aria-hidden />
          
          <div className="relative max-w-4xl">
            <div className="inline-flex items-center gap-3 rounded-full border border-cyan-500/50 bg-cyan-500/10 px-5 py-2 text-xs font-bold uppercase tracking-widest ring-1 ring-cyan-500/30 backdrop-blur-sm">
              <div className="h-2 w-2 rounded-full bg-cyan-400 animate-pulse" />
              Biblioteca Arcanum · 2026
            </div>
            
            <h1 className="mt-8 text-5xl font-black tracking-tighter sm:text-6xl lg:text-7xl leading-tight bg-gradient-to-r from-cyan-300 via-purple-300 to-cyan-400 bg-clip-text text-transparent drop-shadow-lg">
              O Saber Infinito
            </h1>
            
            <p className="mt-6 max-w-2xl text-lg text-slate-200 leading-relaxed sm:text-xl">
              Adentro um acervo mágico de conhecimento. Explore mistérios ocultos, gerencie empréstimos arcanos e conecte-se com outros leitores que buscam a verdade.
            </p>
            
            <div className="mt-10 flex flex-wrap items-center gap-4">
              <Link to="/register">
                <Button size="lg" variant="primary" rightIcon={<ArrowRight aria-hidden className="h-5 w-5" />}>
                  Entrar no Arcanum
                </Button>
              </Link>
              <Link to="/login">
                <Button
                  size="lg"
                  variant="outline"
                  className="border-cyan-400/50 bg-cyan-500/10 text-cyan-300 font-semibold hover:bg-cyan-500/20 dark:border-cyan-400/30 backdrop-blur-sm"
                >
                  Já sou leitor
                </Button>
              </Link>
            </div>
            
            <dl className="mt-14 grid grid-cols-3 gap-8 max-w-2xl">
              <div>
                <dt className="text-xs font-bold uppercase tracking-[0.2em] text-cyan-400/80">Títulos Arcanos</dt>
                <dd className="mt-2 text-4xl font-black bg-gradient-to-r from-cyan-300 to-purple-300 bg-clip-text text-transparent">1000+</dd>
              </div>
              <div>
                <dt className="text-xs font-bold uppercase tracking-[0.2em] text-purple-400/80">Leitores Místicos</dt>
                <dd className="mt-2 text-4xl font-black bg-gradient-to-r from-purple-300 to-blue-300 bg-clip-text text-transparent">250+</dd>
              </div>
              <div>
                <dt className="text-xs font-bold uppercase tracking-[0.2em] text-blue-400/80">Grupos Secretos</dt>
                <dd className="mt-2 text-4xl font-black bg-gradient-to-r from-blue-300 to-cyan-300 bg-clip-text text-transparent">60+</dd>
              </div>
            </dl>
          </div>
        </section>
      )}

      <section>
        <CatalogFilters total={total} />
      </section>

      <section aria-label="Resultados do catálogo">
        {error ? (
          <EmptyState
            icon={<BookOpenText aria-hidden className="h-6 w-6" />}
            title="Não conseguimos carregar o catálogo."
            description="Verifique sua conexão e tente novamente. Se o problema persistir, contate o suporte."
          />
        ) : isLoading ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {skeletons.map((i) => (
              <BookCardSkeleton key={i} />
            ))}
          </div>
        ) : !data || data.items.length === 0 ? (
          <EmptyState
            icon={<BookMarked aria-hidden className="h-6 w-6" />}
            title="Nenhum livro encontrado."
            description="Tente ajustar os filtros ou refinar sua busca por título, autor ou ISBN."
            action={
              <Link to="/">
                <Button size="sm" variant="outline">
                  Ver catálogo completo
                </Button>
              </Link>
            }
          />
        ) : (
          <>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {data.items.map((b) => (
                <BookCard key={b.id} book={b} available={b.stock} cover_url={covers[b.id] ?? undefined} />
              ))}
            </div>
            {total > pageSize && (
              <nav aria-label="Paginação" className="mt-8 flex flex-wrap items-center justify-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => {
                    const next = new URLSearchParams(params);
                    next.set("page", String(page - 1));
                    setParams(next);
                  }}
                >
                  Anterior
                </Button>
                <span className="text-sm text-slate-600 dark:text-slate-400">
                  Página <strong className="text-slate-900 dark:text-slate-100">{page}</strong> de{" "}
                  <strong className="text-slate-900 dark:text-slate-100">{pages}</strong>
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= pages}
                  onClick={() => {
                    const next = new URLSearchParams(params);
                    next.set("page", String(page + 1));
                    setParams(next);
                  }}
                >
                  Próxima
                </Button>
              </nav>
            )}
            {isFetching && (
              <p role="status" className="sr-only">
                Carregando mais resultados…
              </p>
            )}
          </>
        )}
      </section>

      {!user && (
        <section className="grid gap-6 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200/80 bg-white/90 p-7 shadow-lg shadow-slate-200/30 transition-all hover:shadow-xl dark:border-slate-800/80 dark:bg-slate-900/80 dark:shadow-slate-900/30">
            <span className="mb-4 inline-flex rounded-full bg-gradient-to-br from-indigo-50 to-blue-50 p-3 text-indigo-600 shadow-sm dark:from-indigo-950/40 dark:to-blue-950/40 dark:text-indigo-300">
              <BookOpenText aria-hidden className="h-5 w-5" />
            </span>
            <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">Catálogo curado</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Títulos selecionados de ficção, tecnologia, ciência, filosofia e muito mais.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200/80 bg-white/90 p-7 shadow-lg shadow-slate-200/30 transition-all hover:shadow-xl dark:border-slate-800/80 dark:bg-slate-900/80 dark:shadow-slate-900/30">
            <span className="mb-4 inline-flex rounded-full bg-gradient-to-br from-emerald-50 to-teal-50 p-3 text-emerald-600 shadow-sm dark:from-emerald-950/40 dark:to-teal-950/40 dark:text-emerald-300">
              <BookMarked aria-hidden className="h-5 w-5" />
            </span>
            <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">Empréstimo virtual</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Regras claras, limites por usuário e histórico completo de suas leituras.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200/80 bg-white/90 p-7 shadow-lg shadow-slate-200/30 transition-all hover:shadow-xl dark:border-slate-800/80 dark:bg-slate-900/80 dark:shadow-slate-900/30">
            <span className="mb-4 inline-flex rounded-full bg-gradient-to-br from-amber-50 to-orange-50 p-3 text-amber-600 shadow-sm dark:from-amber-950/40 dark:to-orange-950/40 dark:text-amber-300">
              <Users aria-hidden className="h-5 w-5" />
            </span>
            <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">Comunidade</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Conecte-se com leitores apaixonados e crie grupos de discussões temáticas.
            </p>
          </div>
        </section>
      )}
    </div>
  );
}
