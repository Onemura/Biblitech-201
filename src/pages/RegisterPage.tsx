import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { User as UserIcon, Mail, KeyRound } from "lucide-react";
import { AuthScreen } from "../components/auth/AuthScreen";
import { AuthInput } from "../components/auth/AuthInput";
import { useAuth } from "../providers/AuthProvider";
import { useToast } from "../providers/ToastProvider";

const SignupForm = z.object({
  name: z.string().min(2, "Informe seu nome de usuário"),
  email: z.string().email("E-mail inválido"),
  password: z.string().min(6, "Mínimo 6 caracteres"),
});
type SignupForm = z.infer<typeof SignupForm>;

export function RegisterPage() {
  const { register: signup } = useAuth();
  const { success, error } = useToast();
  const navigate = useNavigate();
  const [pending, setPending] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SignupForm>({
    resolver: zodResolver(SignupForm),
    defaultValues: { name: "", email: "", password: "" },
  });

  async function onSubmit(data: SignupForm) {
    try {
      setPending(true);
      await signup(data.name, data.email, data.password, data.password);
      success("Conta criada com sucesso!");
      navigate("/");
    } catch (err) {
      error(err instanceof Error ? err.message : "Não foi possível criar a conta.");
    } finally {
      setPending(false);
    }
  }

  return (
    <AuthScreen>
      <form className="space-y-4" onSubmit={handleSubmit(onSubmit)} noValidate>
        <AuthInput
          type="text"
          autoComplete="username"
          placeholder="Nome de usuário"
          icon={<UserIcon aria-hidden className="h-4 w-4" />}
          error={errors.name?.message}
          {...register("name")}
        />
        <AuthInput
          type="email"
          autoComplete="email"
          placeholder="E-mail"
          icon={<Mail aria-hidden className="h-4 w-4" />}
          error={errors.email?.message}
          {...register("email")}
        />
        <AuthInput
          type="password"
          autoComplete="new-password"
          placeholder="Senha"
          icon={<KeyRound aria-hidden className="h-4 w-4" />}
          error={errors.password?.message}
          {...register("password")}
        />

        <button
          type="submit"
          disabled={pending}
          className="w-full rounded-2xl bg-gradient-to-r from-cyan-500 to-purple-600 py-3.5 text-[15px] font-bold text-white shadow-lg shadow-cyan-500/40 transition hover:from-cyan-400 hover:to-purple-500 disabled:opacity-60"
        >
          {pending ? "Abrindo portal..." : "Entrar no Arcanum"}
        </button>
      </form>

      <p className="mt-8 text-center text-sm font-bold leading-relaxed text-zinc-200">
        Já tem uma conta?{" "}
        <Link to="/login" className="text-white underline-offset-2 hover:underline">
          Entrar
        </Link>
      </p>
    </AuthScreen>
  );
}
