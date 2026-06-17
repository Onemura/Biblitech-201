import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, Save, Trash2, RotateCcw, AlertTriangle } from "lucide-react";
import { Button } from "../components/ui/Button";
import { Input, Textarea, Select } from "../components/ui/Input";
import { Card, PageHeader } from "../components/ui/Primitives";
import { InviteLink } from "../components/groups/InviteLink";
import { useDissolveGroup, useGroup, useUpdateGroup } from "../hooks/useReadingGroups";
import { ReadingGroupCreate as BaseSchema, type ReadingGroupCreate } from "../lib/groups-schemas";
import { useToast } from "../providers/ToastProvider";

const GENERO_OPTIONS = [
  "Ficção", "Romance", "Tecnologia", "Ciência", "História",
  "Filosofia", "Fantasia", "Suspense", "Biografia", "Poesia",
];
const MAX_OPTIONS = [5, 10, 20, 30, 50, 100, 200].map((n) => ({ label: `${n} membros`, value: String(n) }));

const FormSchema = BaseSchema.partial();
type FormValues = ReadingGroupCreate & { privado_bool?: boolean };

export function GrupoConfiguracoesPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { success, error, info } = useToast();
  const { data: group, isLoading } = useGroup(id);
  const updateMut = useUpdateGroup();
  const dissolveMut = useDissolveGroup();

  if (isLoading) {
    return (
      <div className="mx-auto max-w-4xl py-12 text-center text-slate-500 dark:text-slate-400">Carregando…</div>
    );
  }

  if (!group) {
    return (
      <div className="mx-auto max-w-4xl py-12 text-center">
        <p className="text-slate-500 dark:text-slate-400">Grupo não encontrado.</p>
        <Link to="/grupos" className="mt-3 inline-block">
          <button className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white">
            Voltar para grupos
          </button>
        </Link>
      </div>
    );
  }

  const currentGroup = group;
  const [privado, setPrivado] = useState(currentGroup.privado);
  const [regenerating, setRegenerating] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(FormSchema),
    values: {
      nome: currentGroup.nome,
      descricao: currentGroup.descricao,
      genero_principal: currentGroup.genero_principal,
      livro_atual: currentGroup.livro_atual ?? "",
      max_membros: currentGroup.max_membros,
      privado: currentGroup.privado,
    },
  });

  async function onSubmit(values: FormValues) {
    try {
      await updateMut.mutateAsync({
        id: currentGroup.id,
        patch: {
          nome: values.nome || currentGroup.nome,
          descricao: values.descricao || currentGroup.descricao,
          genero_principal: values.genero_principal || currentGroup.genero_principal,
          livro_atual: values.livro_atual?.trim() || null,
          max_membros: Number(values.max_membros),
          privado,
        },
      });
      success("Configurações salvas.");
    } catch (err) {
      error(err instanceof Error ? err.message : "Não foi possível salvar.");
    }
  }

  async function regenerateToken() {
    try {
      setRegenerating(true);
      await updateMut.mutateAsync({
        id: currentGroup.id,
        patch: {
          nome: currentGroup.nome,
          descricao: currentGroup.descricao,
          genero_principal: currentGroup.genero_principal,
          regenerate_token: true as unknown as undefined,
        },
      });
      success("Token de convite regenerado.");
    } catch (err) {
      error(err instanceof Error ? err.message : "Não foi possível regenerar.");
    } finally {
      setRegenerating(false);
    }
  }

  async function dissolver() {
    if (!window.confirm(`Deseja realmente dissolver o grupo "${currentGroup.nome}"? Esta ação é irreversível.`)) return;
    try {
      await dissolveMut.mutateAsync(currentGroup.id);
      info("Grupo dissolvido.");
      navigate("/grupos");
    } catch (err) {
      error(err instanceof Error ? err.message : "Não foi possível dissolver.");
    }
  }

  return (
    <div className="flex flex-col gap-8">
      <Link to={`/grupos/${currentGroup.id}`} className="inline-flex w-fit items-center gap-2 text-sm text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100">
        <ArrowLeft aria-hidden className="h-4 w-4" />
        Voltar ao grupo
      </Link>

      <PageHeader
        title={`Configurações · ${currentGroup.nome}`}
        subtitle="Atualize dados do grupo, gerencie convites e, se necessário, dissolva o grupo."
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <Card className="p-6 sm:p-8">
          <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Input label="Nome do grupo" {...register("nome")} error={errors.nome?.message} />
            </div>
            <div className="sm:col-span-2">
              <Textarea label="Descrição" {...register("descricao")} error={errors.descricao?.message} />
            </div>
            <Select
              label="Gênero principal"
              options={GENERO_OPTIONS.map((g) => ({ label: g, value: g }))}
              {...register("genero_principal")}
              error={errors.genero_principal?.message}
            />
            <Select
              label="Tamanho máximo"
              options={MAX_OPTIONS}
              {...(register("max_membros") as unknown as object)}
              error={errors.max_membros?.message}
            />
            <div className="sm:col-span-2">
              <Input label="Livro atual (opcional)" {...register("livro_atual")} />
            </div>
            <div className="sm:col-span-2">
              <label className="inline-flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-indigo-600"
                  checked={privado}
                  onChange={(e) => setPrivado(e.target.checked)}
                />
                Grupo privado (apenas convidados)
              </label>
            </div>
            <div className="sm:col-span-2 flex items-center justify-end gap-3">
              <Button type="button" variant="ghost" onClick={() => reset()} leftIcon={<RotateCcw aria-hidden className="h-4 w-4" />}>
                Restaurar
              </Button>
              <Button type="submit" loading={updateMut.isPending} leftIcon={<Save aria-hidden className="h-4 w-4" />}>
                Salvar
              </Button>
            </div>
          </form>
        </Card>

        <div className="flex flex-col gap-4">
          <InviteLink
            groupId={currentGroup.id}
            token={currentGroup.convite_token}
            onRegenerate={regenerateToken}
            regenerating={regenerating}
          />
          <Card className="border-rose-200 bg-rose-50/60 p-6 dark:border-rose-900 dark:bg-rose-950/40">
            <h3 className="flex items-center gap-2 text-base font-semibold text-rose-800 dark:text-rose-100">
              <AlertTriangle aria-hidden className="h-4 w-4" /> Zona de perigo
            </h3>
            <p className="mt-2 text-sm text-rose-900/80 dark:text-rose-100/80">
              Dissolver o grupo remove permanentemente todos os membros e discussões.
            </p>
            <div className="mt-4 flex justify-end">
              <Button variant="danger" leftIcon={<Trash2 aria-hidden className="h-4 w-4" />} onClick={dissolver} loading={dissolveMut.isPending}>
                Dissolver grupo
              </Button>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
