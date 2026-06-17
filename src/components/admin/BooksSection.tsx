import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { BookOpen, Plus, Trash2, Edit3, Search as SearchIcon, Save, RotateCcw } from "lucide-react";
import { Card, Badge, EmptyState, Skeleton } from "../ui/Primitives";
import { Button } from "../ui/Button";
import { Input, Select, Textarea } from "../ui/Input";
import { useBooks, useCreateBook, useDeleteBook, useUpdateBook } from "../../hooks/useBooks";
import { useToast } from "../../providers/ToastProvider";
import { Genre, type Book } from "../../lib/schemas";

const BookFormSchema = z.object({
  title: z.string().min(2).max(200),
  author: z.string().min(2).max(120),
  isbn: z.string().min(8).max(20),
  genre: Genre,
  year: z.coerce.number().int().min(1000).max(2100),
  pages: z.coerce.number().int().positive(),
  synopsis: z.string().min(20).max(3000),
  cover_url: z.string().trim().url().nullish().or(z.literal("")).transform((v) => (v ? v : null)),
  stock: z.coerce.number().int().min(0),
});

type FormValues = z.infer<typeof BookFormSchema>;

type Editor = { mode: "create" } | { mode: "edit"; book: Book };

export function BooksSection() {
  const [search, setSearch] = useState("");
  const [editor, setEditor] = useState<Editor | null>(null);
  const { success, error } = useToast();

  const { data, isLoading } = useBooks({ search: search || undefined, pageSize: 50 });
  const createMut = useCreateBook();
  const updateMut = useUpdateBook();
  const deleteMut = useDeleteBook();

  const list = data?.items ?? [];

  async function handleSubmit(values: FormValues) {
    if (!editor) return;
    const payload = { ...values, cover_url: values.cover_url ?? null };
    try {
      if (editor.mode === "create") {
        await createMut.mutateAsync(payload);
        success("Livro criado com sucesso.");
      } else {
        await updateMut.mutateAsync({ id: editor.book.id, input: payload });
        success("Livro atualizado.");
      }
      setEditor(null);
    } catch (err) {
      error(err instanceof Error ? err.message : "Não foi possível salvar.");
    }
  }

  async function handleDelete(b: Book) {
    if (!window.confirm(`Remover "${b.title}" do acervo?`)) return;
    try {
      await deleteMut.mutateAsync(b.id);
      success(`"${b.title}" removido.`);
    } catch (err) {
      error(err instanceof Error ? err.message : "Erro ao remover livro.");
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Input
          placeholder="Buscar livro por título, autor ou ISBN…"
          leftIcon={<SearchIcon aria-hidden className="h-4 w-4" />}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="sm:max-w-md"
        />
        <Button leftIcon={<Plus aria-hidden className="h-4 w-4" />} onClick={() => setEditor({ mode: "create" })}>
          Novo livro
        </Button>
      </div>

      {editor && (
        <Card className="p-6">
          <BookEditor
            initial={editor.mode === "edit" ? editor.book : undefined}
            onCancel={() => setEditor(null)}
            onSubmit={handleSubmit}
            title={editor.mode === "create" ? "Novo livro" : `Editar: ${editor.book.title}`}
            submitting={createMut.isPending || updateMut.isPending}
          />
        </Card>
      )}

      {isLoading ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full rounded-2xl" />
          ))}
        </div>
      ) : list.length === 0 ? (
        <EmptyState icon={<BookOpen aria-hidden className="h-6 w-6" />} title="Nenhum livro encontrado" description="Ajuste sua busca ou crie um novo registro." />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm dark:divide-slate-800">
              <thead className="bg-slate-50 text-left text-xs uppercase tracking-wider text-slate-500 dark:bg-slate-900 dark:text-slate-400">
                <tr>
                  <th className="px-6 py-3 font-semibold">Livro</th>
                  <th className="px-6 py-3 font-semibold">Gênero</th>
                  <th className="px-6 py-3 font-semibold">Ano</th>
                  <th className="px-6 py-3 font-semibold">Estoque</th>
                  <th className="px-6 py-3 text-right font-semibold">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {list.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-900/40">
                    <td className="px-6 py-4">
                      <div className="font-medium text-slate-900 dark:text-slate-100">{b.title}</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {b.author} · {b.isbn}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <Badge tone="indigo">{b.genre}</Badge>
                    </td>
                    <td className="px-6 py-4 text-slate-600 dark:text-slate-400">{b.year}</td>
                    <td className="px-6 py-4">{b.stock} uni.</td>
                    <td className="px-6 py-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <Button size="sm" variant="ghost" leftIcon={<Edit3 aria-hidden className="h-4 w-4" />} onClick={() => setEditor({ mode: "edit", book: b })}>
                          Editar
                        </Button>
                        <Button size="sm" variant="danger" leftIcon={<Trash2 aria-hidden className="h-4 w-4" />} onClick={() => handleDelete(b)}>
                          Remover
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}

function BookEditor({
  initial,
  onSubmit,
  onCancel,
  title,
  submitting,
}: {
  initial?: Book;
  onSubmit: (values: FormValues) => Promise<void>;
  onCancel: () => void;
  title: string;
  submitting: boolean;
}) {
  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<FormValues>({
    resolver: zodResolver(BookFormSchema),
    defaultValues: initial
      ? {
          title: initial.title,
          author: initial.author,
          isbn: initial.isbn,
          genre: initial.genre,
          year: initial.year,
          pages: initial.pages,
          synopsis: initial.synopsis,
          cover_url: initial.cover_url ?? "",
          stock: initial.stock,
        }
      : {
          title: "",
          author: "",
          isbn: "",
          genre: "Ficção",
          year: 2025,
          pages: 200,
          synopsis: "",
          cover_url: "",
          stock: 1,
        },
  });

  return (
    <form className="grid gap-4 sm:grid-cols-2" onSubmit={handleSubmit(onSubmit)} noValidate>
      <div className="sm:col-span-2 flex items-center justify-between">
        <h3 className="text-lg font-semibold">{title}</h3>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              reset();
              onCancel();
            }}
            leftIcon={<RotateCcw aria-hidden className="h-4 w-4" />}
          >
            Cancelar
          </Button>
          <Button type="submit" loading={submitting} leftIcon={<Save aria-hidden className="h-4 w-4" />}>
            Salvar
          </Button>
        </div>
      </div>
      <div className="sm:col-span-2">
        <Input label="Título" required {...register("title")} error={errors.title?.message} />
      </div>
      <div>
        <Input label="Autor" required {...register("author")} error={errors.author?.message} />
      </div>
      <div>
        <Input label="ISBN" required {...register("isbn")} error={errors.isbn?.message} />
      </div>
      <Select
        label="Gênero"
        required
        options={Genre.options.map((g) => ({ label: g, value: g }))}
        {...register("genre")}
        error={errors.genre?.message}
      />
      <div className="grid grid-cols-2 gap-3 sm:col-span-2">
        <Input label="Ano" type="number" required {...register("year")} error={errors.year?.message} />
        <Input label="Páginas" type="number" required {...register("pages")} error={errors.pages?.message} />
        <Input label="Estoque" type="number" required {...register("stock")} error={errors.stock?.message} />
        <Input label="URL da capa" type="url" {...register("cover_url")} error={errors.cover_url?.message} />
      </div>
      <div className="sm:col-span-2">
        <Textarea label="Sinopse" required {...register("synopsis")} error={errors.synopsis?.message} />
      </div>
    </form>
  );
}
