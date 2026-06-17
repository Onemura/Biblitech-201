import { useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router";
import { BookOpenText, Search, Menu, X, Moon, Sun, LogIn, LogOut, User as UserIcon, Shield } from "lucide-react";
import { useAuth } from "../../providers/AuthProvider";
import { useTheme } from "../../providers/ThemeProvider";
import { cn } from "../../utils/cn";
import { Button } from "../ui/Button";
import { useToast } from "../../providers/ToastProvider";

const NAV_ITEMS: Array<{ to: string; label: string }> = [
  { to: "/", label: "Catálogo" },
  { to: "/grupos", label: "Grupos" },
  { to: "/dashboard", label: "Minha Área" },
];

export function Navbar({ onSearchFocus }: { onSearchFocus?: () => void }) {
  const { user, role, logout } = useAuth();
  const { theme, toggle } = useTheme();
  const { info, success } = useToast();
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-40 border-b border-cyan-500/30 bg-slate-950/80 backdrop-blur-xl shadow-lg shadow-cyan-500/20 dark:border-cyan-500/40 dark:bg-slate-950/90">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-3 px-4 py-3 sm:px-6">
        <Link to="/" className="flex items-center gap-2 text-cyan-300" aria-label="Ir para página inicial">
          <span className="grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-br from-cyan-500 via-purple-500 to-blue-600 text-white shadow-lg shadow-cyan-500/50">
            <BookOpenText aria-hidden className="h-5 w-5" />
          </span>
          <div className="leading-tight">
            <div className="text-base font-bold tracking-wider bg-gradient-to-r from-cyan-300 via-purple-300 to-cyan-400 bg-clip-text text-transparent">BiblioTech</div>
            <div className="text-[10px] uppercase tracking-[0.2em] text-purple-400/70">Arcanum</div>
          </div>
        </Link>

        <nav aria-label="Principal" className="ml-4 hidden items-center gap-1 sm:flex">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/"}
              className={({ isActive }) =>
                cn(
                  "rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white",
                )
              }
            >
              {item.label}
            </NavLink>
          ))}
          {role === "admin" && (
            <NavLink
              to="/admin"
              className={({ isActive }) =>
                cn(
                  "inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-indigo-600 text-white"
                    : "text-indigo-700 hover:bg-indigo-50 dark:text-indigo-300 dark:hover:bg-indigo-950",
                )
              }
            >
              <Shield aria-hidden className="h-4 w-4" />
              Admin
            </NavLink>
          )}
        </nav>

        <div className="ml-auto hidden flex-1 max-w-md md:block">
          <label htmlFor="nav-query" className="sr-only">
            Buscar no catálogo
          </label>
          <div className="relative">
            <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="nav-query"
              type="search"
              placeholder="Buscar por título, autor ou ISBN…"
              onFocus={() => {
                onSearchFocus?.();
                const params = new URLSearchParams(location.search);
                if (location.pathname !== "/") {
                  navigate("/");
                }
                params.set("focus", "search");
              }}
              onChange={(e) => {
                const params = new URLSearchParams(location.search);
                if (e.target.value) params.set("q", e.target.value);
                else params.delete("q");
                if (location.pathname !== "/") {
                  navigate(`/?${params.toString()}`);
                } else {
                  navigate(`?${params.toString()}`, { replace: false });
                }
              }}
              className="w-full rounded-2xl border border-cyan-500/50 bg-slate-900/80 py-2.5 pl-11 pr-3 text-sm shadow-lg shadow-cyan-500/20 placeholder:text-slate-500 transition focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-500/40 dark:text-slate-100 backdrop-blur-sm"
            />
          </div>
        </div>

        <div className="ml-auto flex items-center gap-2 md:ml-0">
          <button
            type="button"
            aria-label={theme === "dark" ? "Ativar modo claro" : "Ativar modo escuro"}
            onClick={() => {
              toggle();
              info(theme === "dark" ? "Modo claro ativado" : "Modo escuro ativado");
            }}
            className="grid h-9 w-9 place-items-center rounded-2xl border border-cyan-500/40 bg-slate-900/60 text-cyan-400 shadow-lg shadow-cyan-500/20 transition hover:border-cyan-400 hover:bg-slate-800 dark:text-cyan-300"
          >
            {theme === "dark" ? <Sun aria-hidden className="h-5 w-5" /> : <Moon aria-hidden className="h-5 w-5" />}
          </button>

          {user ? (
            <div className="hidden items-center gap-2 sm:flex">
              <div className="hidden text-right leading-tight sm:block">
                <div className="text-sm font-medium">{user.name}</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {role === "admin" ? "Administrador" : "Leitor"}
                </div>
              </div>
              <span className="grid h-9 w-9 place-items-center rounded-full bg-indigo-100 text-sm font-semibold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-200">
                <UserIcon aria-hidden className="h-4 w-4" />
              </span>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Sair"
                onClick={() => {
                  logout();
                  success("Você saiu da sua conta.");
                }}
              >
                <LogOut aria-hidden className="h-5 w-5" />
              </Button>
            </div>
          ) : (
            <Link to="/login" className="hidden sm:inline-flex">
              <Button size="sm" variant="primary" leftIcon={<LogIn aria-hidden className="h-4 w-4" />}>
                Entrar
              </Button>
            </Link>
          )}

          <button
            type="button"
            aria-label={open ? "Fechar menu" : "Abrir menu"}
            aria-expanded={open}
            onClick={() => setOpen((o) => !o)}
            className="grid h-9 w-9 place-items-center rounded-lg text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 sm:hidden"
          >
            {open ? <X aria-hidden className="h-5 w-5" /> : <Menu aria-hidden className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-cyan-500/30 bg-slate-950/90 px-4 py-3 shadow-xl shadow-cyan-500/20 sm:hidden backdrop-blur-sm">
          <div className="mb-3">
            <div className="relative">
              <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                placeholder="Buscar livro…"
                onChange={(e) => {
                  const params = new URLSearchParams();
                  if (e.target.value) params.set("q", e.target.value);
                  navigate(`/?${params.toString()}`);
                  setOpen(false);
                }}
                className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>
          </div>
          <nav className="flex flex-col gap-1" aria-label="Mobile">
            {NAV_ITEMS.map((it) => (
              <NavLink
                key={it.to}
                to={it.to}
                end={it.to === "/"}
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  cn(
                    "rounded-lg px-3 py-2 text-sm font-medium",
                    isActive ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900" : "text-slate-700 dark:text-slate-200",
                  )
                }
              >
                {it.label}
              </NavLink>
            ))}
            {role === "admin" && (
              <Link to="/admin" onClick={() => setOpen(false)} className="rounded-lg bg-indigo-600 px-3 py-2 text-sm font-medium text-white">
                Painel Administrativo
              </Link>
            )}
            <div className="mt-2 flex items-center justify-between">
              {user ? (
                <>
                  <span className="text-sm">{user.name}</span>
                  <Button size="sm" variant="outline" onClick={() => { logout(); success("Você saiu."); setOpen(false); }}>
                    Sair
                  </Button>
                </>
              ) : (
                <Link to="/login" onClick={() => setOpen(false)} className="w-full">
                  <Button size="sm" variant="primary" className="w-full">
                    Entrar
                  </Button>
                </Link>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
