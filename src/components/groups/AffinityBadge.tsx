import { TrendingUp } from "lucide-react";

/** Badge circular que exibe score de afinidade 0-100. */
export function AffinityBadge({ value }: { value: number }) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  const tone =
    clamped >= 70 ? "emerald" : clamped >= 40 ? "indigo" : clamped >= 20 ? "amber" : "rose";
  const palette = {
    emerald: "bg-emerald-100 text-emerald-800 ring-emerald-200 dark:bg-emerald-950 dark:text-emerald-200 dark:ring-emerald-900",
    indigo: "bg-indigo-100 text-indigo-800 ring-indigo-200 dark:bg-indigo-950 dark:text-indigo-200 dark:ring-indigo-900",
    amber: "bg-amber-100 text-amber-800 ring-amber-200 dark:bg-amber-950 dark:text-amber-200 dark:ring-amber-900",
    rose: "bg-rose-100 text-rose-800 ring-rose-200 dark:bg-rose-950 dark:text-rose-200 dark:ring-rose-900",
  } as const;

  return (
    <div
      aria-label={`Afinidade ${clamped}%`}
      className={`flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-2xl ring-1 ring-inset ${palette[tone]}`}
    >
      <span className="text-[10px] font-medium uppercase tracking-widest opacity-80">
        <TrendingUp aria-hidden className="h-3 w-3" /> match
      </span>
      <span className="text-lg font-bold leading-none">{clamped}%</span>
    </div>
  );
}
