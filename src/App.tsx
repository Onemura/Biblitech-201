import { lazy, Suspense } from "react";
import { createBrowserRouter, Navigate, Outlet, RouterProvider } from "react-router";
import { Layout } from "./components/layout/Layout";
import { HomePage } from "./pages/HomePage";
import { LoginPage } from "./pages/LoginPage";
import { RegisterPage } from "./pages/RegisterPage";
import { ForgotPage } from "./pages/ForgotPage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { AuthProvider, useAuth } from "./providers/AuthProvider";
import { ThemeProvider } from "./providers/ThemeProvider";
import { TanstackQueryProvider } from "./providers/TanstackQueryProvider";
import { ToastProvider } from "./providers/ToastProvider";
import { ErrorBoundary } from "./providers/ErrorBoundary";
import { Skeleton } from "./components/ui/Primitives";

// Lazy load rotas potencialmente mais pesadas
const BookDetailPage = lazy(() =>
  import("./pages/BookDetailPage").then((m) => ({ default: m.BookDetailPage })),
);
const DashboardPage = lazy(() =>
  import("./pages/DashboardPage").then((m) => ({ default: m.DashboardPage })),
);
const AdminPage = lazy(() => import("./pages/AdminPage").then((m) => ({ default: m.AdminPage })));
const GruposPage = lazy(() => import("./pages/GruposPage").then((m) => ({ default: m.GruposPage })));
const GrupoNovoPage = lazy(() => import("./pages/GrupoNovoPage").then((m) => ({ default: m.GrupoNovoPage })));
const GrupoDetalhePage = lazy(() => import("./pages/GrupoDetalhePage").then((m) => ({ default: m.GrupoDetalhePage })));
const GrupoConfiguracoesPage = lazy(() =>
  import("./pages/GrupoConfiguracoesPage").then((m) => ({ default: m.GrupoConfiguracoesPage })),
);
const GrupoConvitePage = lazy(() => import("./pages/GrupoConvitePage").then((m) => ({ default: m.GrupoConvitePage })));

function PageShell({ children }: { children: React.ReactNode }) {
  return (
    <Layout>
      <Suspense
        fallback={
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className="aspect-[3/4] w-full rounded-2xl" />
            ))}
          </div>
        }
      >
        {children}
      </Suspense>
    </Layout>
  );
}

function RequireAuth({ requireAdmin }: { requireAdmin?: boolean }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <PageShell>
        <div className="grid gap-4">
          <Skeleton className="h-10 w-1/2 rounded-2xl" />
          <Skeleton className="h-40 w-full rounded-2xl" />
          <Skeleton className="h-40 w-full rounded-2xl" />
        </div>
      </PageShell>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  if (requireAdmin && user.role !== "admin") return <Navigate to="/" replace />;
  return <Outlet />;
}

function RedirectIfAuthed() {
  const { user } = useAuth();
  if (user) return <Navigate to="/" replace />;
  return <Outlet />;
}

const router = createBrowserRouter([
  {
    path: "/",
    element: (
      <ErrorBoundary>
        <PageShell>
          <HomePage />
        </PageShell>
      </ErrorBoundary>
    ),
  },
  {
    path: "books/:id",
    element: (
      <ErrorBoundary>
        <PageShell>
          <BookDetailPage />
        </PageShell>
      </ErrorBoundary>
    ),
  },
  {
    path: "grupos",
    children: [
      {
        index: true,
        element: (
          <ErrorBoundary>
            <PageShell>
              <GruposPage />
            </PageShell>
          </ErrorBoundary>
        ),
      },
      {
        path: "novo",
        element: (
          <ErrorBoundary>
            <PageShell>
              <GrupoNovoPage />
            </PageShell>
          </ErrorBoundary>
        ),
      },
      {
        path: ":id",
        element: (
          <ErrorBoundary>
            <PageShell>
              <GrupoDetalhePage />
            </PageShell>
          </ErrorBoundary>
        ),
      },
      {
        path: ":id/configuracoes",
        element: (
          <ErrorBoundary>
            <PageShell>
              <GrupoConfiguracoesPage />
            </PageShell>
          </ErrorBoundary>
        ),
      },
      {
        path: "convite/:token",
        element: (
          <ErrorBoundary>
            <PageShell>
              <GrupoConvitePage />
            </PageShell>
          </ErrorBoundary>
        ),
      },
    ],
  },
  {
    element: <RedirectIfAuthed />,
    children: [
      {
        path: "login",
        element: (
          <ErrorBoundary>
            <LoginPage />
          </ErrorBoundary>
        ),
      },
      {
        path: "register",
        element: (
          <ErrorBoundary>
            <RegisterPage />
          </ErrorBoundary>
        ),
      },
      {
        path: "forgot",
        element: (
          <PageShell>
            <ForgotPage />
          </PageShell>
        ),
      },
    ],
  },
  {
    element: <RequireAuth />,
    children: [
      {
        path: "dashboard",
        element: (
          <PageShell>
            <DashboardPage />
          </PageShell>
        ),
      },
    ],
  },
  {
    element: <RequireAuth requireAdmin />,
    children: [
      {
        path: "admin",
        element: (
          <PageShell>
            <AdminPage />
          </PageShell>
        ),
      },
    ],
  },
  {
    path: "*",
    element: (
      <PageShell>
        <NotFoundPage />
      </PageShell>
    ),
  },
]);

export default function App() {
  return (
    <ThemeProvider>
      <TanstackQueryProvider>
        <AuthProvider>
          <ToastProvider>
            <RouterProvider router={router} />
          </ToastProvider>
        </AuthProvider>
      </TanstackQueryProvider>
    </ThemeProvider>
  );
}
