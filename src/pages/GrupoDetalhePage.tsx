import { useMemo, useState } from "react";
import { Link, useParams } from "react-router";
import { ArrowLeft, Lock, Unlock, MessageCircle, Users as UsersIcon, BookOpenText, ShieldCheck } from "lucide-react";
import { PageHeader, Badge, EmptyState } from "../components/ui/Primitives";
import { DiscussionThread } from "../components/groups/DiscussionThread";
import { MemberList } from "../components/groups/MemberList";
import { CommonBooks } from "../components/groups/CommonBooks";
import { useGroup, useMembers } from "../hooks/useReadingGroups";
import { useAuth } from "../providers/AuthProvider";

type TabId = "discussao" | "membros" | "acervo";

export function GrupoDetalhePage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [tab, setTab] = useState<TabId>("discussao");
  const { data: group, isLoading: loadingGroup } = useGroup(id);
  const { data: members, isLoading: loadingMembers } = useMembers(id);

  const me = useMemo(() => {
    if (!user || !members) return null;
    return members.find((m) => m.user_id === user.id && m.status === "ativo") ?? null;
  }, [user, members]);

  if (loadingGroup || loadingMembers) {
    return (
      <div className="mx-auto max-w-4xl py-12 text-center text-slate-500 dark:text-slate-400">
        Carregando grupo…
      </div>
    );
  }

  if (!group) {
    return (
      <EmptyState
        title="Grupo não encontrado"
        description="O grupo que você tentou acessar não existe ou foi removido."
        action={
          <Link to="/grupos">
            <button className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white">
              Voltar para grupos
            </button>
          </Link>
        }
      />
    );
  }

  if (!me) {
    return (
      <div className="mx-auto max-w-3xl py-12 text-center">
        <EmptyState
          title="Acesso restrito a membros"
          description={
            group.privado
              ? "Este grupo é privado. Peça um link de convite a um administrador para participar."
              : "Este grupo só é visível a membros ativos. Solicite entrada na página de grupos."
          }
          action={
            <Link to="/grupos">
              <button className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white">
                <ArrowLeft aria-hidden className="h-4 w-4" />
                Voltar para grupos
              </button>
            </Link>
          }
        />
      </div>
    );
  }

  const isAdmin = me.papel === "admin";

  return (
    <div className="flex flex-col gap-8">
      <Link to="/grupos" className="inline-flex w-fit items-center gap-2 text-sm text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100">
        <ArrowLeft aria-hidden className="h-4 w-4" />
        Voltar para grupos
      </Link>

      <PageHeader
        title={group.nome}
        subtitle={group.descricao}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {group.privado ? (
              <Badge tone="slate">
                <Lock aria-hidden className="h-3 w-3" /> Privado
              </Badge>
            ) : (
              <Badge tone="emerald">
                <Unlock aria-hidden className="h-3 w-3" /> Público
              </Badge>
            )}
            <Badge tone="indigo">{group.genero_principal}</Badge>
            {isAdmin && (
              <Link to={`/grupos/${group.id}/configuracoes`}>
                <button className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
                  <ShieldCheck aria-hidden className="h-4 w-4" />
                  Configurações
                </button>
              </Link>
            )}
          </div>
        }
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white/70 p-4 dark:border-slate-800 dark:bg-slate-900/60">
          <div className="text-xs uppercase tracking-widest text-slate-500 dark:text-slate-400">Livro atual</div>
          <div className="mt-1 text-lg font-semibold">{group.livro_atual ?? "—"}</div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white/70 p-4 dark:border-slate-800 dark:bg-slate-900/60">
          <div className="text-xs uppercase tracking-widest text-slate-500 dark:text-slate-400">Membros</div>
          <div className="mt-1 text-lg font-semibold">
            {(members ?? []).filter((m) => m.status === "ativo").length}
            <span className="text-sm font-normal text-slate-500 dark:text-slate-400"> / {group.max_membros}</span>
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white/70 p-4 dark:border-slate-800 dark:bg-slate-900/60">
          <div className="text-xs uppercase tracking-widest text-slate-500 dark:text-slate-400">Criado em</div>
          <div className="mt-1 text-lg font-semibold">
            {new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" }).format(group.created_at)}
          </div>
        </div>
      </div>

      <div role="tablist" aria-label="Seções do grupo" className="flex flex-wrap gap-2 border-b border-slate-200 pb-2 dark:border-slate-800">
        {(
          [
            { id: "discussao", label: "Discussão", icon: MessageCircle },
            { id: "membros", label: "Membros", icon: UsersIcon },
            { id: "acervo", label: "Acervo em comum", icon: BookOpenText },
          ] as const
        ).map((t) => {
          const active = tab === t.id;
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              role="tab"
              aria-selected={active}
              onClick={() => setTab(t.id)}
              className={
                "inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors " +
                (active
                  ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900"
                  : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800")
              }
            >
              <Icon aria-hidden className="h-4 w-4" /> {t.label}
            </button>
          );
        })}
      </div>

      {tab === "discussao" && <DiscussionThread groupId={group.id} canPost={!!me} />}
      {tab === "membros" && <MemberList groupId={group.id} isAdmin={isAdmin} />}
      {tab === "acervo" && (
        <CommonBooks
          genero_principal={group.genero_principal}
          livros={
            (members ?? [])
              .flatMap(() => [])
              .concat([]) as Array<{ id: string; title: string; author: string; genre: string }>
          }
        />
      )}
    </div>
  );
}
