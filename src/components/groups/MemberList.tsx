import { ShieldCheck, UserX, UserPlus2 } from "lucide-react";
import { Card, Badge, Skeleton } from "../ui/Primitives";
import { Button } from "../ui/Button";
import { useMembers, usePromoteMember, useRemoveMember } from "../../hooks/useReadingGroups";
import type { MemberWithProfile } from "../../types/groups";

interface Props {
  groupId: string;
  isAdmin: boolean;
}

export function MemberList({ groupId, isAdmin }: Props) {
  const { data, isLoading } = useMembers(groupId);
  const promoteMut = usePromoteMember();
  const removeMut = useRemoveMember();
  const members = (data as MemberWithProfile[]) ?? [];

  if (isLoading) {
    return (
      <Card className="p-6">
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-10 w-full" />
          ))}
        </div>
      </Card>
    );
  }

  return (
    <Card className="p-6">
      <ul className="divide-y divide-slate-200 dark:divide-slate-800">
        {members.map((m) => (
          <li key={m.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
            <div className="flex items-center gap-3">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-indigo-100 text-xs font-semibold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-200">
                {m.user.name
                  .split(" ")
                  .filter(Boolean)
                  .slice(0, 2)
                  .map((p) => p[0])
                  .join("")
                  .toUpperCase() || "?"}
              </span>
              <div>
                <div className="font-medium text-slate-900 dark:text-slate-100">{m.user.name}</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">{m.user.email}</div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Badge tone={m.status === "ativo" ? "emerald" : m.status === "pendente" ? "amber" : "rose"}>{m.status}</Badge>
              <Badge tone={m.papel === "admin" ? "indigo" : "slate"}>
                {m.papel === "admin" ? <ShieldCheck aria-hidden className="h-3 w-3" /> : null} {m.papel}
              </Badge>
              {isAdmin && m.status === "ativo" && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() =>
                    promoteMut.mutateAsync({
                      groupId,
                      user_id: m.user_id,
                      role: m.papel === "admin" ? "membro" : "admin",
                    })
                  }
                  loading={promoteMut.isPending}
                  leftIcon={m.papel === "admin" ? <UserX aria-hidden className="h-4 w-4" /> : <UserPlus2 aria-hidden className="h-4 w-4" />}
                >
                  {m.papel === "admin" ? "Rebaixar" : "Promover"}
                </Button>
              )}
              {isAdmin && m.user_id !== "" && (
                <Button
                  size="sm"
                  variant="danger"
                  onClick={() => removeMut.mutateAsync({ groupId, user_id: m.user_id })}
                  loading={removeMut.isPending}
                  leftIcon={<UserX aria-hidden className="h-4 w-4" />}
                >
                  Remover
                </Button>
              )}
            </div>
          </li>
        ))}
        {members.length === 0 && <li className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">Sem membros ainda.</li>}
      </ul>
    </Card>
  );
}
