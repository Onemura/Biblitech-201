/**
 * AuthProvider REAL (substitua AuthProvider.tsx por este ao ir a produção).
 *
 * Depende de: src/lib/supabase-client.ts + @supabase/supabase-js instalado.
 *
 * - Login via email/senha (signInWithPassword)
 * - Cadastro (signUp) com raw_user_meta_data populando public.profiles via trigger
 * - Recuperação de senha (resetPasswordForEmail)
 * - Logout (signOut)
 * - Sessão atualizada em tempo real via onAuthStateChange
 */

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { getSupabase, type ProfileRow } from "../lib/supabase-client";

export interface AuthSessionUser {
  id: string;
  email: string;
  name: string;
  role: "user" | "admin";
  active: boolean;
}

interface SupabaseAuthContextValue {
  user: AuthSessionUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  requestPasswordReset: (email: string) => Promise<void>;
}

const Ctx = createContext<SupabaseAuthContextValue | null>(null);

export function SupabaseAuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthSessionUser | null>(null);
  const [loading, setLoading] = useState(true);

  // Carrega perfil (public.profiles) a partir do uid do auth.currentUser
  const loadProfile = useCallback(async (uid: string | undefined) => {
    if (!uid) {
      setUser(null);
      return;
    }
    const sb = getSupabase();
    const { data, error } = await sb
      .from("profiles")
      .select("id, email, name, role, active")
      .eq("id", uid)
      .limit(1)
      .single();

    if (error || !data) {
      setUser(null);
      return;
    }
    const row = data as ProfileRow;
    setUser({
      id: row.id,
      email: row.email,
      name: row.name,
      role: row.role,
      active: row.active,
    });
  }, []);

  useEffect(() => {
    const sb = getSupabase();

    // inicial
    sb.auth.getSession().then(({ data }) => {
      loadProfile(data.session?.user.id);
      setLoading(false);
    });

    // tempo real
    const { data: listener } = sb.auth.onAuthStateChange((_event, session) => {
      loadProfile(session?.user.id);
    });

    return () => listener.subscription.unsubscribe();
  }, [loadProfile]);

  const login = useCallback(async (email: string, password: string) => {
    const sb = getSupabase();
    const { error } = await sb.auth.signInWithPassword({ email, password });
    if (error) throw new Error(error.message);
  }, []);

  const register = useCallback(async (name: string, email: string, password: string) => {
    const sb = getSupabase();
    const { error } = await sb.auth.signUp({
      email,
      password,
      options: { data: { name } },
    });
    if (error) throw new Error(error.message);
  }, []);

  const logout = useCallback(async () => {
    const sb = getSupabase();
    await sb.auth.signOut();
    setUser(null);
  }, []);

  const requestPasswordReset = useCallback(async (email: string) => {
    const sb = getSupabase();
    // Configure a URL de redirect em Authentication → URL Configuration
    const { error } = await sb.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin + "/login",
    });
    if (error) throw new Error(error.message);
  }, []);

  const value = useMemo<SupabaseAuthContextValue>(
    () => ({ user, loading, login, register, logout, requestPasswordReset }),
    [user, loading, login, register, logout, requestPasswordReset],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth(): SupabaseAuthContextValue {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAuth requer <SupabaseAuthProvider>.");
  return ctx;
}
