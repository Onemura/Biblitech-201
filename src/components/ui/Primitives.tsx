import { cn } from "../../utils/cn";

export function Skeleton({ className, ...rest }: React.HTMLAttributes<HTMLDivElement>) {
  return <div aria-hidden className={cn("skeleton rounded-md", className)} {...rest} />;
}

export function Badge({
  children,
  tone = "slate",
  className,
}: {
  children: React.ReactNode;
  tone?: "slate" | "indigo" | "emerald" | "amber" | "rose" | "sky" | "cyan" | "purple";
  className?: string;
}) {
  const tones: Record<typeof tone, string> = {
    slate:
      "bg-slate-800/60 text-slate-300 ring-slate-700/60 dark:bg-slate-800 dark:text-slate-200 dark:ring-slate-700",
    indigo:
      "bg-indigo-950/60 text-indigo-300 font-semibold ring-indigo-900/60 shadow-lg shadow-indigo-500/30 dark:bg-indigo-950/60 dark:text-indigo-200 dark:ring-indigo-900/60 dark:shadow-indigo-900/20",
    emerald:
      "bg-emerald-950/60 text-emerald-300 font-semibold ring-emerald-900/60 shadow-lg shadow-emerald-500/30 dark:bg-emerald-950/60 dark:text-emerald-200 dark:ring-emerald-900/60 dark:shadow-emerald-900/20",
    amber:
      "bg-amber-950/60 text-amber-300 font-semibold ring-amber-900/60 shadow-lg shadow-amber-500/30 dark:bg-amber-950/60 dark:text-amber-200 dark:ring-amber-900/60 dark:shadow-amber-900/20",
    rose: "bg-rose-950/60 text-rose-300 font-semibold ring-rose-900/60 shadow-lg shadow-rose-500/30 dark:bg-rose-950/60 dark:text-rose-200 dark:ring-rose-900/60 dark:shadow-rose-900/20",
    sky: "bg-sky-950/60 text-sky-300 font-semibold ring-sky-900/60 shadow-lg shadow-sky-500/30 dark:bg-sky-950/60 dark:text-sky-200 dark:ring-sky-900/60 dark:shadow-sky-900/20",
    cyan: "bg-cyan-950/60 text-cyan-300 font-semibold ring-cyan-900/60 shadow-lg shadow-cyan-500/40 dark:bg-cyan-950/60 dark:text-cyan-200 dark:ring-cyan-900/60 dark:shadow-cyan-500/30",
    purple: "bg-purple-950/60 text-purple-300 font-semibold ring-purple-900/60 shadow-lg shadow-purple-500/40 dark:bg-purple-950/60 dark:text-purple-200 dark:ring-purple-900/60 dark:shadow-purple-500/30",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function Card({ className, ...rest }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-cyan-500/30 bg-slate-900/60 shadow-lg shadow-cyan-500/20 backdrop-blur-sm dark:border-cyan-500/40 dark:bg-slate-900/70 dark:shadow-cyan-500/20",
        className,
      )}
      {...rest}
    />
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-dashed border-cyan-500/30 bg-gradient-to-br from-slate-900/60 to-purple-900/40 px-6 py-20 text-center shadow-lg shadow-cyan-500/15 dark:border-cyan-500/40 dark:from-slate-900/60 dark:to-purple-900/40">
      <div className="rounded-full bg-gradient-to-br from-cyan-950/60 to-purple-950/60 p-4 text-cyan-400 shadow-lg shadow-cyan-500/30 dark:from-cyan-950/60 dark:to-purple-950/60 dark:text-cyan-300">
        {icon}
      </div>
      <h3 className="text-xl font-bold text-slate-100 dark:text-slate-100">{title}</h3>
      {description && <p className="max-w-sm text-sm leading-relaxed text-slate-400 dark:text-slate-400">{description}</p>}
      {action}
    </div>
  );
}

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}) {
  return (
    <header className="flex flex-col gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end sm:justify-between dark:border-slate-800">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}
