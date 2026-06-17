import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { Button } from "../components/ui/Button";
import { Card, PageHeader } from "../components/ui/Primitives";
import { useGroupByToken, useRequestJoin } from "../hooks/useReadingGroups";
import { useAuth } from "../providers/AuthProvider";
import { useToast } from "../providers/ToastProvider";

/**
 * Página de convite: acessível via /grupos/convite/:token.
 * Se o usuário não estiver autenticado, redireciona para /login com returnUrl.
 * Se já for membro ativo, redireciona direto para o grupo.
 * Caso contrário, mostra o resumo do grupo + botão "Entrar no grupo" (status='ativo' direto).
 */
export function GrupoConvitePage() {
  const { token } = useParams();
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const { success, error } = useToast();
  const { data: group, isLoading } = useGroupByToken(token);
  const joinMut = useRequestJoin();
  const [joined, setJoined] = useState(false);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      const returnUrl = encodeURIComponent(`/grupos/convite/${token ?? ""}`);
      navigate(`/login?returnUrl=${returnUrl}`, { replace: true });
    }
  }, [user, loading, navigate, token]);

  if (isLoading || loading) {
    return <div className="mx-auto max-w-2xl py-12 text-center text-slate-500 dark:text-slate-400">Carregando convite…</div>;
  }

  if (!group) {
    return (
      <div className="mx-auto max-w-2xl py-12 text-center">
        <p className="mb-4 text-slate-600 dark:text-slate-400">Este link de convite é inválido ou expirou.</p>
        <Link to="/grupos">
          <Button>Ver grupos públicos</Button>
        </Link>
      </div>
    );
  }

  const currentGroup = group;

  async function entrar() {
    if (!user) return;
    try {
      await joinMut.mutateAsync({ id: currentGroup.id, token });
      success(`Bem-vindo ao grupo "${currentGroup.nome}"!`);
      setJoined(true);
      window.setTimeout(() => navigate(`/grupos/${currentGroup.id}`), 1200);
    } catch (err) {
      error(err instanceof Error ? err.message : "Não foi possível entrar.");
    }
  }

  return (
    <div className="flex flex-col gap-8">
      <Link to="/grupos" className="inline-flex w-fit items-center gap-2 text-sm text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100">
        <ArrowLeft aria-hidden className="h-4 w-4" />
        Voltar para grupos
      </Link>

      <PageHeader
        title="Convite de grupo"
        subtitle="Você foi convidado para participar de um grupo de leitura."
      />

      <Card className="p-8">
        <div className="flex items-start gap-4">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-200">
            <ShieldCheck aria-hidden className="h-6 w-6" />
          </span>
          <div className="flex-1">
            <h2 className="text-xl font-semibold">{currentGroup.nome}</h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{currentGroup.descricao}</p>
            <dl className="mt-4 grid gap-3 sm:grid-cols-3 text-sm">
              <div>
                <dt className="text-xs uppercase tracking-widest text-slate-500 dark:text-slate-400">Gênero</dt>
                <dd className="mt-1 font-medium">{currentGroup.genero_principal}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-widest text-slate-500 dark:text-slate-400">Livro atual</dt>
                <dd className="mt-1 font-medium">{currentGroup.livro_atual ?? "—"}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-widest text-slate-500 dark:text-slate-400">Máximo de membros</dt>
                <dd className="mt-1 font-medium">{currentGroup.max_membros}</dd>
              </div>
            </dl>
          </div>
        </div>

        <div className="mt-6 flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Ao entrar, você receberá acesso direto como membro ativo.
          </p>
          <Button size="lg" onClick={entrar} loading={joinMut.isPending || joined}>
            {joined ? "Entrando…" : "Entrar no grupo"}
          </Button>
        </div>
      </Card>
    </div>
  );
}
