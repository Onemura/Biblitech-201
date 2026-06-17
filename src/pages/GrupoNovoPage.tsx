import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link, useNavigate } from "react-router";
import { ArrowLeft, Save } from "lucide-react";
import { Button } from "../components/ui/Button";
import { Input, Textarea, Select } from "../components/ui/Input";
import { Card, PageHeader } from "../components/ui/Primitives";
import { useCreateGroup } from "../hooks/useReadingGroups";
import { useAuth } from "../providers/AuthProvider";
import { useToast } from "../providers/ToastProvider";
import { ReadingGroupCreate as FormSchema, type ReadingGroupCreate } from "../lib/groups-schemas";

const GENERO_OPTIONS = [
  "Ficção", "Romance", "Tecnologia", "Ciência", "História",
  "Filosofia", "Fantasia", "Suspense", "Biografia", "Poesia",
];

const MAX_OPTIONS = [5, 10, 20, 30, 50, 100, 200].map((n) => ({ label: `${n} membros`, value: String(n) }));

type Form = ReadingGroupCreate & { privado_bool?: boolean };

export function GrupoNovoPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { success, error } = useToast();
  const createMut = useCreateGroup();
  const [privado, setPrivado] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<Form>({
    resolver: zodResolver(FormSchema),
    defaultValues: {
      nome: "",
      descricao: "",
      genero_principal: "Ficção",
      livro_atual: "",
      max_membros: 20,
      privado: false,
    },
  });

  if (!user) {
    return (
      <div className="mx-auto max-w-lg py-12 text-center">
        <p className="mb-4 text-slate-600 dark:text-slate-400">Você precisa estar logado para criar grupos.</p>
        <Link to="/login">
          <Button>Entrar</Button>
        </Link>
      </div>
    );
  }

  async function onSubmit(values: Form) {
    try {
      const created = await createMut.mutateAsync({
        nome: values.nome,
        descricao: values.descricao,
        genero_principal: values.genero_principal,
        livro_atual: values.livro_atual?.trim() || null,
        max_membros: Number(values.max_membros),
        privado,
      });
      success("Grupo criado com sucesso!");
      navigate(`/grupos/${created.id}`);
    } catch (err) {
      error(err instanceof Error ? err.message : "Não foi possível criar o grupo.");
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <Link to="/grupos" className="inline-flex w-fit items-center gap-2 text-sm text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100">
        <ArrowLeft aria-hidden className="h-4 w-4" />
        Voltar para grupos
      </Link>
      <PageHeader
        title="Criar grupo de leitura"
        subtitle="Defina um nome, gênero e descrição. Você será o administrador principal."
      />
      <Card className="p-6 sm:p-8">
        <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Input label="Nome do grupo" required {...register("nome")} error={errors.nome?.message} />
          </div>
          <div className="sm:col-span-2">
            <Textarea label="Descrição" required {...register("descricao")} error={errors.descricao?.message} />
          </div>
          <Select
            label="Gênero principal"
            required
            options={GENERO_OPTIONS.map((g) => ({ label: g, value: g }))}
            {...register("genero_principal")}
            error={errors.genero_principal?.message}
          />
          <Select
            label="Tamanho máximo"
            required
            options={MAX_OPTIONS}
            {...(register("max_membros") as unknown as object)}
            error={errors.max_membros?.message}
          />
          <div className="sm:col-span-2">
            <Input label="Livro atual (opcional)" {...register("livro_atual")} error={errors.livro_atual?.message} />
          </div>
          <div className="sm:col-span-2">
            <label className="inline-flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
              <input
                type="checkbox"
                className="h-4 w-4 accent-indigo-600"
                checked={privado}
                onChange={(e) => setPrivado(e.target.checked)}
              />
              Grupo privado (apenas convidados podem participar)
            </label>
          </div>
          <div className="sm:col-span-2 flex justify-end gap-3">
            <Button type="submit" loading={createMut.isPending} leftIcon={<Save aria-hidden className="h-4 w-4" />}>
              Criar grupo
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
