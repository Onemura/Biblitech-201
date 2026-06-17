import { Card, Badge, EmptyState, Skeleton } from "../ui/Primitives";
import { Button } from "../ui/Button";
import { CheckCircle2, XCircle } from "lucide-react";
import { useToggleUserActive, useUsers } from "../../hooks/useUsers";
import { useToast } from "../../providers/ToastProvider";
import type { User } from "../../lib/schemas";

export function UsersSection() {
  const { data, isLoading } = useUsers();
  const toggleMut = useToggleUserActive();
  const { success, error } = useToast();
  const users = (data as User[]) ?? [];

  async function handleToggle(u: User) {
    try {
      const next = await toggleMut.mutateAsync(u.id);
      success(next.active ? `${u.name} ativado(a).` : `${u.name} desativado(a).`);
    } catch (err) {
      error(err instanceof Error ? err.message : "Operação não permitida.");
    }
  }

  if (isLoading) return <Skeleton className="h-40 w-full rounded-2xl" />;
  if (users.length === 0) return <EmptyState title="Sem usuários" />;

  return (
    <Card className="overflow-hidden">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-sm dark:divide-slate-800">
          <thead className="bg-slate-50 text-left text-xs uppercase tracking-wider text-slate-500 dark:bg-slate-900 dark:text-slate-400">
            <tr>
              <th className="px-6 py-3 font-semibold">Usuário</th>
              <th className="px-6 py-3 font-semibold">E-mail</th>
              <th className="px-6 py-3 font-semibold">Perfil</th>
              <th className="px-6 py-3 font-semibold">Status</th>
              <th className="px-6 py-3 text-right font-semibold">Ação</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {users.map((u) => (
              <tr key={u.id}>
                <td className="px-6 py-4 font-medium text-slate-900 dark:text-slate-100">{u.name}</td>
                <td className="px-6 py-4 text-slate-600 dark:text-slate-400">{u.email}</td>
                <td className="px-6 py-4">
                  <Badge tone={u.role === "admin" ? "indigo" : "slate"}>
                    {u.role === "admin" ? "Administrador" : "Leitor"}
                  </Badge>
                </td>
                <td className="px-6 py-4">
                  {u.active ? (
                    <Badge tone="emerald">
                      <CheckCircle2 aria-hidden className="h-3 w-3" /> Ativo
                    </Badge>
                  ) : (
                    <Badge tone="rose">
                      <XCircle aria-hidden className="h-3 w-3" /> Desativado
                    </Badge>
                  )}
                </td>
                <td className="px-6 py-4 text-right">
                  <Button size="sm" variant={u.active ? "outline" : "primary"} onClick={() => handleToggle(u)} disabled={toggleMut.isPending}>
                    {u.active ? "Desativar" : "Ativar"}
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
