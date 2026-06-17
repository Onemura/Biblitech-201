import { useMemo, useState } from "react";
import { Link } from "react-router";
import { Plus, Search as SearchIcon } from "lucide-react";
import { PageHeader, EmptyState } from "../components/ui/Primitives";
import { Button } from "../components/ui/Button";
import { Input, Select } from "../components/ui/Input";
import { GroupCard, GroupCardSkeleton } from "../components/groups/GroupCard";
import { useGroups, useRequestJoin } from "../hooks/useReadingGroups";
import { useAuth } from "../providers/AuthProvider";
import { useToast } from "../providers/ToastProvider";
import { useNavigate } from "react-router";

const GENERO_OPTIONS = [
  "Ficção",
  "Romance",
  "Tecnologia",
  "Ciência",
  "História",
  "Filosofia",
  "Fantasia",
  "Suspense",
  "Biografia",
  "Poesia",
];

const SORT_OPTIONS = [
  { value: "affinity", label: "Por afinidade" },
  { value: "recent", label: "Mais recentes" },
];

export function GruposPage() {
  const { user } = useAuth();
  const { success, error, info } = useToast();
  const navigate = useNavigate();
  const joinMut = useRequestJoin();

  const [search, setSearch] = useState("");
  const [genero, setGenero] = useState("");
  const [sort, setSort] = useState("affinity");

  const { data, isLoading, isFetching } = useGroups();
  const grupos = data ?? [];

  const filtered = useMemo(() => {
    let list = grupos.filter((g) => !g.privado);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter((g) => g.nome.toLowerCase().includes(q) || g.descricao.toLowerCase().includes(q));
    }
    if (genero) list = list.filter((g) => g.genero_principal === genero);
    if (sort === "recent") {
      list = [...list].sort((a, b) => b.created_at.getTime() - a.created_at.getTime());
    } else {
      list = [...list].sort((a, b) => b.affinityScore - a.affinityScore);
    }
    return list;
  }, [grupos, search, genero, sort]);

  async function entrar(groupId: string) {
    if (!user) {
      info("Entre na sua conta para participar de grupos.");
      navigate("/login");
      return;
    }
    try {
      await joinMut.mutateAsync({ id: groupId });
      success("Solicitação enviada! Você receberá acesso em breve.");
    } catch (err) {
      error(err instanceof Error ? err.message : "Não foi possível entrar.");
    }
  }

  function abrir(groupId: string) {
    navigate(`/grupos/${groupId}`);
  }

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="Grupos de Leitura"
        subtitle="Encontre pessoas com gostos literários parecidos com os seus. A afinidade é calculada a partir do seu histórico."
        actions={
          user ? (
            <Link to="/grupos/novo">
              <Button leftIcon={<Plus aria-hidden className="h-4 w-4" />}>
                Criar grupo
              </Button>
            </Link>
          ) : (
            <Link to="/login">
              <Button>Entrar para participar</Button>
            </Link>
          )
        }
      />

      <div className="grid gap-3 sm:grid-cols-12">
        <div className="sm:col-span-5">
          <Input
            placeholder="Buscar por nome ou descrição…"
            leftIcon={<SearchIcon aria-hidden className="h-4 w-4" />}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="sm:col-span-3">
          <Select
            label=""
            placeholder="Todos os gêneros"
            options={GENERO_OPTIONS.map((g) => ({ label: g, value: g }))}
            value={genero}
            onChange={(e) => setGenero(e.target.value)}
          />
        </div>
        <div className="sm:col-span-3">
          <Select
            label=""
            options={SORT_OPTIONS}
            value={sort}
            onChange={(e) => setSort(e.target.value)}
          />
        </div>
        <div className="sm:col-span-12 text-xs text-slate-500 dark:text-slate-400">
          {filtered.length} grupo(s) encontrado(s){isFetching ? " — atualizando…" : ""}.
        </div>
      </div>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <GroupCardSkeleton key={i} />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          title="Nenhum grupo encontrado"
          description="Tente ajustar filtros ou criar o seu próprio grupo — pode ser o ponto de encontro perfeito."
          action={
            user ? (
              <Link to="/grupos/novo">
                <Button>Criar grupo</Button>
              </Link>
            ) : null
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((g) => (
            <GroupCard
              key={g.id}
              group={g}
              onEnter={() => entrar(g.id)}
              onOpen={() => abrir(g.id)}
              pending={joinMut.isPending}
            />
          ))}
        </div>
      )}
    </div>
  );
}
