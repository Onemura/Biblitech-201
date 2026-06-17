import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { library } from "../lib/api";
import type { User } from "../lib/schemas";

interface AuthContextValue {
  user: User | null;
  role: "user" | "admin" | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  loginAs: (role: "admin" | "user") => Promise<User>;
  register: (name: string, email: string, password: string, confirm: string) => Promise<User>;
  logout: () => Promise<void>;
  requestPasswordReset: (email: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<"user" | "admin" | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Simula "refresh de sessão" síncrono com estado em memória
    const session = library.session();
    if (session) {
      setUser(library.me());
      setRole(session.role);
    }
    setLoading(false);

    return library.subscribe(() => {
      setUser(library.me());
      const s = library.session();
      setRole(s?.role ?? null);
    });
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const u = await library.login({ email, password });
    setUser(u);
    setRole(u.role);
    return u;
  }, []);

  const loginAs = useCallback(async (r: "admin" | "user") => {
    const u = await library.loginAs(r);
    setUser(u);
    setRole(u.role);
    return u;
  }, []);

  const register = useCallback(
    async (name: string, email: string, password: string, confirm: string) => {
      const u = await library.register({ name, email, password, confirm });
      setUser(u);
      setRole(u.role);
      return u;
    },
    [],
  );

  const logout = useCallback(async () => {
    await library.logout();
    setUser(null);
    setRole(null);
  }, []);

  const requestPasswordReset = useCallback(async (email: string) => {
    await library.requestPasswordReset(email);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ user, role, loading, login, loginAs, register, logout, requestPasswordReset }),
    [user, role, loading, login, loginAs, register, logout, requestPasswordReset],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth precisa estar dentro de <AuthProvider>.");
  return ctx;
}
