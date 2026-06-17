import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowLeft, MailCheck, ArrowRight } from "lucide-react";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { Card } from "../components/ui/Primitives";
import { useAuth } from "../providers/AuthProvider";
import { useToast } from "../providers/ToastProvider";

const Schema = z.object({ email: z.string().email("Informe um e-mail válido") });

export function ForgotPage() {
  const { requestPasswordReset } = useAuth();
  const { success, error } = useToast();
  const navigate = useNavigate();
  const [pending, setPending] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(Schema), defaultValues: { email: "" } });

  async function onSubmit(data: { email: string }) {
    try {
      setPending(true);
      await requestPasswordReset(data.email);
      success("Se o e-mail existir, um link de recuperação foi enviado.");
      navigate("/login");
    } catch (err) {
      error(err instanceof Error ? err.message : "Tente novamente.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-6 py-10">
      <Link to="/login" className="inline-flex items-center gap-2 text-sm text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100">
        <ArrowLeft aria-hidden className="h-4 w-4" /> Voltar para login
      </Link>
      <Card className="p-6 sm:p-8">
        <div className="mb-6">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300">
            <MailCheck aria-hidden className="h-5 w-5" />
          </span>
          <h1 className="mt-4 text-2xl font-semibold tracking-tight">Recuperar senha</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Informe o e-mail cadastrado. Enviaremos um link para redefinir sua senha.
          </p>
        </div>
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          <Input label="E-mail" type="email" required placeholder="voce@exemplo.com" error={errors.email?.message} {...register("email")} />
          <Button type="submit" className="w-full" loading={pending} rightIcon={<ArrowRight aria-hidden className="h-4 w-4" />}>
            Enviar link
          </Button>
        </form>
      </Card>
    </div>
  );
}
