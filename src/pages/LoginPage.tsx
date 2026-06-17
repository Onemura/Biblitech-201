import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Mail, KeyRound } from "lucide-react";
import { AuthScreen } from "../components/auth/AuthScreen";
import { AuthInput } from "../components/auth/AuthInput";
import { useAuth } from "../providers/AuthProvider";
import { useToast } from "../providers/ToastProvider";
import { AuthCredentials } from "../lib/schemas";

export function LoginPage() {
  const { login, loginAs } = useAuth();
  const { success, error } = useToast();
  const navigate = useNavigate();
  const [pending, setPending] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(AuthCredentials),
    defaultValues: { email: "", password: "" },
  });

  async function onSubmit(data: { email: string; password: string }) {
    try {
      setPending(true);
      await login(data.email, data.password);
      success("Bem-vindo(a) à BiblioTech!");
      navigate("/");
    } catch (err) {
      error(err instanceof Error ? err.message : "Não foi possível efetuar login.");
    } finally {
      setPending(false);
    }
  }

  async function quickLogin(role: "admin" | "user") {
    try {
      setPending(true);
      const u = await loginAs(role);
      success(`Entrou como ${u.name}`);
      navigate(role === "admin" ? "/admin" : "/");
    } catch (err) {
      error(err instanceof Error ? err.message : "Erro ao entrar.");
    } finally {
      setPending(false);
    }
  }

  return (
    <AuthScreen>
      <form className="space-y-4" onSubmit={handleSubmit(onSubmit)} noValidate>
        <AuthInput
          type="email"
          autoComplete="email"
          placeholder="E-mail"
          icon={<Mail aria-hidden className="h-4 w-4" />}
          error={errors.email?.message}
          {...register("email")}
        />
        <div>
          <AuthInput
            type="password"
            autoComplete="current-password"
            placeholder="Senha"
            icon={<KeyRound aria-hidden className="h-4 w-4" />}
            error={errors.password?.message}
            {...register("password")}
          />
          <Link
            to="/forgot"
            className="mt-2 inline-block pl-1 text-sm font-semibold text-cyan-300 hover:text-cyan-200"
          >
            Esqueceu a senha do Arcanum?
          </Link>
        </div>

        <button
          type="submit"
          disabled={pending}
          className="w-full rounded-2xl bg-gradient-to-r from-cyan-500 to-purple-600 py-3.5 text-[15px] font-bold text-white shadow-lg shadow-cyan-500/40 transition hover:from-cyan-400 hover:to-purple-500 disabled:opacity-60"
        >
          {pending ? "Entrando..." : "Entrar no Arcanum"}
        </button>
      </form>

      <p className="mt-8 text-center text-sm font-bold leading-relaxed text-zinc-200">
        Não tem uma conta?{" "}
        <Link to="/register" className="text-white underline-offset-2 hover:underline">
          Cadastre-se
        </Link>
      </p>

      <div className="mt-6 flex items-center justify-center gap-4 text-xs text-zinc-500">
        <button type="button" onClick={() => quickLogin("user")} disabled={pending} className="hover:text-zinc-300">
          Entrar como leitor (demo)
        </button>
        <span aria-hidden>·</span>
        <button type="button" onClick={() => quickLogin("admin")} disabled={pending} className="hover:text-zinc-300">
          Admin (demo)
        </button>
      </div>
    </AuthScreen>
  );
}
