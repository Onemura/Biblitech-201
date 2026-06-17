import { Component } from "react";
import type { ErrorInfo, ReactNode } from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}
interface State {
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    // eslint-disable-next-line no-console
    console.error("[error-boundary]", error.message, info.componentStack ?? "");
  }

  private reset = (): void => {
    this.setState({ error: null });
    if (typeof window !== "undefined") window.location.reload();
  };

  render(): ReactNode {
    if (this.state.error) {
      if (this.props.fallback) return this.props.fallback;
      return (
        <main className="mx-auto flex min-h-dvh max-w-lg flex-col items-center justify-center gap-4 px-6 text-center">
          <div className="rounded-full bg-rose-100 p-4 text-rose-600 dark:bg-rose-950 dark:text-rose-300">
            <AlertTriangle aria-hidden className="h-8 w-8" />
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">Ops, algo deu errado.</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Um erro inesperado interrompeu a renderização desta seção. Você pode tentar recarregar a página.
          </p>
          <pre className="max-h-40 w-full overflow-auto rounded-lg border border-slate-200 bg-slate-100 p-3 text-left text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
            {this.state.error.message}
          </pre>
          <button
            type="button"
            onClick={this.reset}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow hover:bg-indigo-500"
          >
            <RotateCcw aria-hidden className="h-4 w-4" />
            Recarregar
          </button>
        </main>
      );
    }
    return this.props.children;
  }
}
