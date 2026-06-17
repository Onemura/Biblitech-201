import { Link } from "react-router";
import { Compass, Home } from "lucide-react";
import { Button } from "../components/ui/Button";

export function NotFoundPage() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center gap-4 text-center">
      <span className="grid h-14 w-14 place-items-center rounded-full bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
        <Compass aria-hidden className="h-7 w-7" />
      </span>
      <h1 className="text-3xl font-semibold tracking-tight">Página não encontrada</h1>
      <p className="text-sm text-slate-500 dark:text-slate-400">
        A rota solicitada não existe ou foi movida. Você pode voltar ao catálogo e continuar sua leitura.
      </p>
      <Link to="/">
        <Button leftIcon={<Home aria-hidden className="h-4 w-4" />}>Voltar para a página inicial</Button>
      </Link>
    </div>
  );
}
