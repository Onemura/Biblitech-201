import { createContext, useCallback, useContext, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { CheckCircle2, AlertTriangle, Info, X } from "lucide-react";

type Kind = "success" | "error" | "info";
interface Toast {
  id: number;
  kind: Kind;
  message: string;
}

interface ToastCtx {
  push: (kind: Kind, message: string) => void;
  success: (m: string) => void;
  error: (m: string) => void;
  info: (m: string) => void;
}

const Ctx = createContext<ToastCtx | null>(null);
let idSeq = 0;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const push = useCallback((kind: Kind, message: string) => {
    const id = ++idSeq;
    setToasts((ts) => [...ts, { id, kind, message }]);
    window.setTimeout(() => {
      setToasts((ts) => ts.filter((t) => t.id !== id));
    }, 3500);
  }, []);

  const value = useMemo<ToastCtx>(
    () => ({
      push,
      success: (m) => push("success", m),
      error: (m) => push("error", m),
      info: (m) => push("info", m),
    }),
    [push],
  );

  return (
    <Ctx.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        aria-atomic
        className="pointer-events-none fixed bottom-4 right-4 z-[100] flex w-full max-sm:bottom-2 max-sm:right-0 max-sm:px-2 max-w-xs flex-col gap-2"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            role="status"
            className={`pointer-events-auto flex items-start gap-3 rounded-xl border px-4 py-3 shadow-lg backdrop-blur ${
              t.kind === "success"
                ? "border-emerald-300/60 bg-emerald-50/90 text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-950/70 dark:text-emerald-100"
                : t.kind === "error"
                ? "border-rose-300/60 bg-rose-50/90 text-rose-900 dark:border-rose-500/30 dark:bg-rose-950/70 dark:text-rose-100"
                : "border-sky-300/60 bg-sky-50/90 text-sky-900 dark:border-sky-500/30 dark:bg-sky-950/70 dark:text-sky-100"
            }`}
          >
            <span className="mt-0.5">
              {t.kind === "success" && <CheckCircle2 aria-hidden className="h-5 w-5" />}
              {t.kind === "error" && <AlertTriangle aria-hidden className="h-5 w-5" />}
              {t.kind === "info" && <Info aria-hidden className="h-5 w-5" />}
            </span>
            <p className="flex-1 text-sm leading-snug">{t.message}</p>
            <button
              type="button"
              aria-label="Fechar notificação"
              className="text-current/70 hover:text-current"
              onClick={() => setToasts((ts) => ts.filter((x) => x.id !== t.id))}
            >
              <X aria-hidden className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}

export function useToast(): ToastCtx {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useToast precisa estar em <ToastProvider>.");
  return ctx;
}
