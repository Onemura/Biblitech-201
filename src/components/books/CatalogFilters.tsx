import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { Filter, RotateCcw, ChevronDown, Search } from "lucide-react";
import { Genre } from "../../lib/schemas";
import { Button } from "../ui/Button";
import { Input, Select } from "../ui/Input";
import { cn } from "../../utils/cn";

const YEAR_OPTIONS = Array.from({ length: 2026 - 1930 + 1 }, (_, i) => 1930 + i).reverse();

interface Props {
  total?: number;
  counts?: { available: number };
}

export function CatalogFilters({ total }: Props) {
  const [params, setParams] = useSearchParams();
  const [open, setOpen] = useState(false);

  const search = params.get("q") ?? "";
  const genre = params.get("genre") ?? "";
  const year = params.get("year") ?? "";
  const availableOnly = params.get("available") === "1";

  const [localSearch, setLocalSearch] = useState(search);

  useEffect(() => {
    setLocalSearch(search);
  }, [search]);

  const anyFilter = useMemo(
    () => Boolean(search || genre || year || availableOnly),
    [search, genre, year, availableOnly],
  );

  function update<K extends string>(key: K, value: string | null) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    next.delete("page");
    setParams(next);
  }

  function clearAll() {
    setParams(new URLSearchParams());
    setLocalSearch("");
  }

  return (
    <section
      aria-label="Filtros do catálogo"
      className="rounded-2xl border border-cyan-500/30 bg-slate-900/60 p-5 shadow-lg shadow-cyan-500/20 backdrop-blur-sm dark:border-cyan-500/40 dark:bg-slate-900/80 dark:shadow-cyan-500/20"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            update("q", localSearch.trim() || null);
          }}
          className="flex-1"
        >
          <Input
            id="q"
            name="q"
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            placeholder="Buscar por título, autor ou ISBN…"
            leftIcon={<Search aria-hidden className="h-4 w-4" />}
            aria-label="Buscar no catálogo"
          />
        </form>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="md"
            className={cn("sm:hidden", open && "border-cyan-400 text-cyan-300")}
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            leftIcon={<Filter aria-hidden className="h-4 w-4" />}
            rightIcon={<ChevronDown aria-hidden className={cn("h-4 w-4 transition-transform", open && "rotate-180")} />}
          >
            Filtros
            {anyFilter && <span className="ml-1 rounded-full bg-cyan-600 px-1.5 text-[10px] font-semibold text-white">!</span>}
          </Button>
          {total !== undefined && (
            <div className="hidden text-xs text-slate-400 sm:block dark:text-slate-400">
              <strong className="text-cyan-300 dark:text-cyan-300">{total}</strong> resultado{total === 1 ? "" : "s"}
            </div>
          )}
        </div>
      </div>

      <div className={cn("grid gap-3 pt-3 sm:grid-cols-4", !open && "sm:grid", open ? "grid" : "hidden")}>
        <Select
          label="Gênero"
          placeholder="Todos os gêneros"
          value={genre}
          onChange={(e) => update("genre", e.target.value || null)}
          options={Genre.options.map((g) => ({ label: g, value: g }))}
        />
        <Select
          label="Ano"
          placeholder="Qualquer ano"
          value={year}
          onChange={(e) => update("year", e.target.value || null)}
          options={YEAR_OPTIONS.map((y) => ({ label: String(y), value: String(y) }))}
        />
        <div className="flex flex-col gap-1.5 sm:col-span-1">
          <span className="text-sm font-medium text-cyan-300 dark:text-cyan-300">Disponibilidade</span>
          <label className="flex h-10 items-center gap-2 rounded-lg border border-cyan-500/50 bg-slate-900/60 px-3 text-sm text-slate-100 dark:border-cyan-500/50 dark:bg-slate-900/60">
            <input
              type="checkbox"
              className="h-4 w-4 accent-cyan-500"
              checked={availableOnly}
              onChange={(e) => update("available", e.target.checked ? "1" : null)}
            />
            Apenas disponíveis
          </label>
        </div>
        <div className="flex items-end">
          <Button variant="ghost" size="md" onClick={clearAll} leftIcon={<RotateCcw aria-hidden className="h-4 w-4" />} disabled={!anyFilter}>
            Limpar filtros
          </Button>
        </div>
      </div>
    </section>
  );
}
