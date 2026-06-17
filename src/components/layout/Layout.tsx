import type { ReactNode } from "react";
import { Navbar } from "./Navbar";

export function Layout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-[200] focus:rounded-md focus:bg-indigo-600 focus:px-3 focus:py-2 focus:text-sm focus:text-white focus:shadow"
      >
        Ir para o conteúdo
      </a>
      <Navbar />
      <main id="main" className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <div className="min-h-full rounded-[2rem] border border-slate-200/80 bg-white/90 shadow-[0_30px_80px_-45px_rgba(15,23,42,0.35)] backdrop-blur dark:border-slate-800/80 dark:bg-slate-950/80">
          {children}
        </div>
      </main>
      <footer className="border-t border-slate-200 bg-white/70 py-6 text-center text-xs text-slate-500 backdrop-blur dark:border-slate-800 dark:bg-slate-950/70 dark:text-slate-400">
        © {new Date().getFullYear()} BiblioTech — Construído com React 19, Vite, Tailwind, TanStack Query e Zod.
      </footer>
    </div>
  );
}
