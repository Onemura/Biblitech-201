import { BookOpenText } from "lucide-react";
import { Card } from "../ui/Primitives";
import { useAuth } from "../../providers/AuthProvider";

/**
 * "Acervo em comum": exibe os livros mais frequentes entre os membros
 * ativos do grupo. Em demo, mostramos os livros do acervo global que
 * compartilham o gênero principal do grupo.
 */
export function CommonBooks({
  genero_principal,
  livros,
}: {
  genero_principal: string;
  livros: Array<{ id: string; title: string; author: string; genre: string }>;
}) {
  const { user } = useAuth();
  const items = livros
    .filter((b) => b.genre === genero_principal)
    .slice(0, 6);

  if (!user) return null;

  return (
    <Card className="p-6">
      <h3 className="text-base font-semibold">
        <BookOpenText aria-hidden className="mr-2 inline h-4 w-4 text-indigo-500" />
        Acervo em comum
      </h3>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
        Títulos compartilhados por membros ativos do grupo — gênero principal: <strong>{genero_principal}</strong>.
      </p>
      {items.length === 0 ? (
        <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
          Nenhum título em comum ainda — convide mais leitores!
        </p>
      ) : (
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {items.map((b) => (
            <li key={b.id} className="rounded-xl border border-slate-200 bg-slate-50/60 p-3 dark:border-slate-800 dark:bg-slate-900/40">
              <div className="font-medium text-slate-900 dark:text-slate-100">{b.title}</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">{b.author}</div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
