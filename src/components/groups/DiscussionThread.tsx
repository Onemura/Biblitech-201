import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Send, MessageCircle, ChevronRight } from "lucide-react";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";
import { Skeleton } from "../ui/Primitives";
import { useDiscussions, usePostDiscussion } from "../../hooks/useReadingGroups";
import type { GroupDiscussion } from "../../types/groups";

const MsgSchema = z.object({
  conteudo: z.string().min(2, "Digite pelo menos 2 caracteres.").max(4000),
});

interface Props {
  groupId: string;
  canPost: boolean;
}

function renderInitials(name: string): string {
  const parts = name.split(" ").filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0][0]?.toUpperCase() ?? "?";
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function fmtData(d: Date): string {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

function userLabel(uid: string): string {
  // mapeamento simples (demo). Em produção: join com profiles.
  return uid.startsWith("00000000") || uid.length > 20
    ? "Você"
    : uid.split("-")[0]?.slice(0, 8) ?? "Membro";
}

export function DiscussionThread({ groupId, canPost }: Props) {
  const { data, isLoading } = useDiscussions(groupId);
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const postMut = usePostDiscussion();
  const { register, handleSubmit, reset, formState } = useForm({
    resolver: zodResolver(MsgSchema),
    defaultValues: { conteudo: "" },
  });

  const messages = (data as GroupDiscussion[]) ?? [];
  const rootMessages = messages.filter((m) => !m.parent_id);
  const repliesOf = (id: string) => messages.filter((m) => m.parent_id === id);

  async function enviar(input: { conteudo: string }) {
    await postMut.mutateAsync({
      groupId,
      input: { conteudo: input.conteudo, parent_id: replyingTo },
    });
    reset();
    setReplyingTo(null);
  }

  return (
    <div className="flex flex-col gap-4">
      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-5/6" />
        </div>
      ) : rootMessages.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
          <MessageCircle aria-hidden className="mx-auto mb-2 h-6 w-6" />
          Ainda não há discussões. Seja o primeiro a comentar!
        </div>
      ) : (
        <ul className="space-y-3">
          {rootMessages.map((m) => (
            <li
              key={m.id}
              className="rounded-2xl border border-slate-200 bg-white/80 p-4 dark:border-slate-800 dark:bg-slate-900/60"
            >
              <div className="flex items-start gap-3">
                <span className="grid h-8 w-8 place-items-center rounded-full bg-indigo-100 text-xs font-semibold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-200">
                  {renderInitials(userLabel(m.user_id))}
                </span>
                <div className="flex-1">
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-medium text-slate-700 dark:text-slate-200">{userLabel(m.user_id)}</span>
                    <span>{fmtData(m.created_at)}</span>
                  </div>
                  <p className="mt-1 whitespace-pre-line text-sm text-slate-800 dark:text-slate-100">{m.conteudo}</p>
                  {canPost && (
                    <button
                      type="button"
                      onClick={() => setReplyingTo(replyingTo === m.id ? null : m.id)}
                      className="mt-2 inline-flex items-center gap-1 text-xs text-indigo-600 hover:text-indigo-500"
                    >
                      <ChevronRight aria-hidden className="h-3.5 w-3.5" />
                      {replyingTo === m.id ? "Cancelar resposta" : `Responder (${repliesOf(m.id).length})`}
                    </button>
                  )}
                  {repliesOf(m.id).map((r) => (
                    <div
                      key={r.id}
                      className="mt-3 rounded-xl border-l-2 border-indigo-200 bg-indigo-50/60 pl-3 dark:border-indigo-800 dark:bg-indigo-950/40"
                    >
                      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-medium text-slate-700 dark:text-slate-200">{userLabel(r.user_id)}</span>
                        <span>{fmtData(r.created_at)}</span>
                      </div>
                      <p className="mt-1 whitespace-pre-line text-sm text-slate-800 dark:text-slate-100">{r.conteudo}</p>
                    </div>
                  ))}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      {canPost && (
        <form onSubmit={handleSubmit(enviar)} className="flex items-end gap-2">
          <Input
            placeholder={replyingTo ? "Escreva sua resposta…" : "Compartilhe sua leitura com o grupo…"}
            {...register("conteudo")}
            error={formState.errors.conteudo?.message}
            className="flex-1"
          />
          <Button type="submit" loading={postMut.isPending} leftIcon={<Send aria-hidden className="h-4 w-4" />}>
            Enviar
          </Button>
        </form>
      )}
    </div>
  );
}
