import { Link } from "react-router";
import { CheckCircle2, AlertTriangle } from "lucide-react";
import type { Book } from "../../lib/schemas";
import { Badge, Skeleton } from "../ui/Primitives";
import { deterministicCover } from "../../lib/covers";

interface Props {
  book: Book;
  available: number;
  cover_url?: string;
}

export function BookCard({ book, available, cover_url }: Props) {
  const inStock = available > 0;
  const resolved = cover_url ?? book.cover_url ?? deterministicCover(book.title, book.author, book.genre);

  return (
    <Link
      to={`/books/${book.id}`}
      className="group flex h-full flex-col overflow-hidden rounded-2xl border border-cyan-500/30 bg-slate-900/60 shadow-lg shadow-cyan-500/20 transition-all hover:-translate-y-1 hover:border-cyan-400 hover:shadow-2xl hover:shadow-cyan-500/40 focus-visible:ring-2 focus-visible:ring-cyan-500 focus-visible:outline-none dark:border-cyan-500/40 dark:bg-slate-900/70 dark:shadow-cyan-500/20 dark:hover:border-cyan-300 dark:hover:shadow-cyan-500/50"
      aria-label={`Ver detalhes de ${book.title}`}
    >
      <div className="relative aspect-[3/4] overflow-hidden bg-gradient-to-br from-slate-800 to-slate-700 dark:from-slate-800 dark:to-slate-900">
        <img
          src={resolved}
          alt={`Capa do livro ${book.title}`}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.05]"
          onError={(e) => {
            const img = e.currentTarget as HTMLImageElement;
            if (!img.src.startsWith("data:image/svg")) {
              img.src = deterministicCover(book.title, book.author, book.genre);
            } else {
              img.style.display = "none";
            }
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/30 via-transparent to-transparent opacity-0 transition-opacity group-hover:opacity-100" />
        <div className="absolute left-3 top-3">
          <Badge tone={inStock ? "emerald" : "rose"}>
            {inStock ? <CheckCircle2 aria-hidden className="h-3 w-3" /> : <AlertTriangle aria-hidden className="h-3 w-3" />}
            {inStock ? `${available}` : "Indisponível"}
          </Badge>
        </div>
        <div className="absolute right-3 top-3">
          <Badge tone="cyan">{book.genre}</Badge>
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-2 p-5">
        <h3 className="line-clamp-2 text-base font-bold leading-snug text-cyan-300 group-hover:text-cyan-200 dark:text-cyan-300 dark:group-hover:text-cyan-200 transition-colors">
          {book.title}
        </h3>
        <p className="text-sm font-medium text-purple-300/70 dark:text-purple-300/70">{book.author}</p>
        <div className="mt-auto flex items-center justify-between text-xs font-semibold text-slate-400 dark:text-slate-400">
          <span>{book.year}</span>
          <span>{book.pages} pág.</span>
        </div>
      </div>
    </Link>
  );
}

export function BookCardSkeleton() {
  return (
    <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <Skeleton className="aspect-[3/4] w-full rounded-none" />
      <div className="flex flex-col gap-2 p-4">
        <Skeleton className="h-4 w-4/5" />
        <Skeleton className="h-3 w-2/5" />
        <Skeleton className="h-3 w-full" />
      </div>
    </div>
  );
}
