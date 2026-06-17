import { Lock, Unlock, Users, BookOpen } from "lucide-react";
import type { GroupWithScore } from "../../types/groups";
import { Card, Badge, Skeleton } from "../ui/Primitives";
import { Button } from "../ui/Button";
import { AffinityBadge } from "./AffinityBadge";

interface Props {
  group: GroupWithScore;
  onEnter: (id: string) => void;
  onOpen: (id: string) => void;
  pending?: boolean;
  joinLabel?: string;
}

export function GroupCard({ group, onEnter, onOpen, pending, joinLabel }: Props) {
  const lotado = group.memberCount >= group.max_membros;
  return (
    <Card
      className="group flex h-full flex-col cursor-pointer border-cyan-500/30 p-6 transition-all hover:-translate-y-0.5 hover:border-cyan-400 hover:shadow-lg hover:shadow-cyan-500/30 dark:hover:border-cyan-300"
      onClick={() => onOpen(group.id)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onOpen(group.id);
        }
      }}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Badge tone="purple">{group.genero_principal}</Badge>
            {group.privado ? (
              <Badge tone="slate">
                <Lock aria-hidden className="h-3 w-3" /> Privado
              </Badge>
            ) : (
              <Badge tone="emerald">
                <Unlock aria-hidden className="h-3 w-3" /> Público
              </Badge>
            )}
          </div>
          <h3 className="mt-3 text-lg font-semibold leading-tight text-cyan-300 group-hover:text-cyan-200 dark:text-cyan-300 dark:group-hover:text-cyan-200">
            {group.nome}
          </h3>
          <p className="mt-2 line-clamp-3 text-sm text-slate-400 dark:text-slate-400">{group.descricao}</p>
        </div>
        <AffinityBadge value={group.affinityScore} />
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 text-xs text-slate-400 dark:text-slate-400">
        <div className="flex items-center gap-2 rounded-lg bg-slate-900/60 px-3 py-2 dark:bg-slate-900/60 border border-cyan-500/30">
          <BookOpen aria-hidden className="h-3.5 w-3.5 text-cyan-400" />
          <span className="truncate">
            Livro atual: <strong className="text-cyan-300 dark:text-cyan-300">{group.livro_atual ?? "—"}</strong>
          </span>
        </div>
        <div className="flex items-center gap-2 rounded-lg bg-slate-900/60 px-3 py-2 dark:bg-slate-900/60 border border-purple-500/30">
          <Users aria-hidden className="h-3.5 w-3.5 text-purple-400" />
          <span>
            <strong className="text-purple-300 dark:text-purple-300">{group.memberCount}</strong>/
            {group.max_membros} membros
          </span>
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between gap-3">
        <div className="text-xs text-slate-500 dark:text-slate-400">
          {group.isMember ? (
            <Badge tone="emerald">Você já é membro</Badge>
          ) : group.membershipStatus === "pendente" ? (
            <Badge tone="amber">Solicitação pendente</Badge>
          ) : group.membershipStatus === "banido" ? (
            <Badge tone="rose">Banido</Badge>
          ) : null}
        </div>
        <Button
          size="sm"
          variant={group.isMember ? "secondary" : "primary"}
          disabled={group.isMember || lotado || group.membershipStatus === "banido"}
          loading={pending}
          onClick={(e) => {
            e.stopPropagation();
            onEnter(group.id);
          }}
        >
          {joinLabel ?? (group.isMember ? "Abrir grupo" : lotado ? "Lotado" : group.privado ? "Entrar (convite)" : "Solicitar entrada")}
        </Button>
      </div>
    </Card>
  );
}

export function GroupCardSkeleton() {
  return (
    <Card className="flex h-full flex-col gap-4 p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1">
          <Skeleton className="h-5 w-24" />
          <Skeleton className="mt-3 h-6 w-3/4" />
          <Skeleton className="mt-2 h-3 w-full" />
          <Skeleton className="mt-1 h-3 w-5/6" />
        </div>
        <Skeleton className="h-14 w-14 rounded-xl" />
      </div>
      <Skeleton className="h-8 w-full" />
      <Skeleton className="h-9 w-full" />
    </Card>
  );
}
