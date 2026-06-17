import { QueryCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";

let clientSingleton: QueryClient | null = null;

function buildClient(): QueryClient {
  return new QueryClient({
    queryCache: new QueryCache({
      onError: (err) => {
        // Log estruturado (em produção enviar para observabilidade real)
        // eslint-disable-next-line no-console
        console.error("[query-cache]", err instanceof Error ? err.message : String(err));
      },
    }),
    defaultOptions: {
      queries: {
        staleTime: 60_000,
        gcTime: 5 * 60_000,
        retry: (failureCount, error) => {
          const msg = error instanceof Error ? error.message : String(error);
          if (msg.includes("Sem permissão") || msg.includes("Autenticação")) return false;
          return failureCount < 2;
        },
        refetchOnWindowFocus: false,
        throwOnError: false,
      },
      mutations: {
        onError: (err) => {
          // eslint-disable-next-line no-console
          console.error("[mutation-error]", err instanceof Error ? err.message : String(err));
        },
      },
    },
  });
}

export function TanstackQueryProvider({ children }: { children: ReactNode }) {
  if (!clientSingleton) clientSingleton = buildClient();
  return <QueryClientProvider client={clientSingleton}>{children}</QueryClientProvider>;
}

export function getQueryClient(): QueryClient {
  if (!clientSingleton) clientSingleton = buildClient();
  return clientSingleton;
}
