/**
 * Estado em memória para o módulo de Grupos de Leitura (demo).
 *
 * Em produção: substitua as funções abaixo por chamadas ao Supabase
 *   - reading_groups (RLS: público leitura; admin/criador escrita)
 *   - group_members
 *   - group_discussions
 *
 * Esta camada usa a instância `library` exportada de src/lib/api.ts
 * para validar usuários autenticados e confrontar com livros do acervo.
 */

import { library } from "./api";
import {
  type ReadingGroup,
  type GroupMember,
  type GroupDiscussion,
  type GroupWithScore,
  type MemberWithProfile,
} from "../types/groups";
import type { Book } from "./schemas";
import type { User } from "./schemas";

let idCounter = 1_000;
function newId(prefix: string): string {
  idCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${idCounter.toString(16).padStart(6, "0")}`;
}

const state: {
  groups: ReadingGroup[];
  members: GroupMember[];
  discussions: GroupDiscussion[];
} = {
  groups: [],
  members: [],
  discussions: [],
};

const subscribers = new Set<() => void>();
function notify(): void {
  for (const fn of subscribers) fn();
}

/** Seed com 4 grupos de exemplo ao inicializar */
(function seed() {
  const now = new Date();
  const seeds: Array<Omit<ReadingGroup, "id" | "created_at" | "updated_at" | "convite_token"> & { tokenSeed: string }> = [
    {
      criador_id: "admin-seed",
      nome: "Leitores de Ficção Científica",
      descricao: "Grupo dedicado a clássicos e contemporâneos de FC, com encontros mensais e discussão aprofundada.",
      livro_atual: "Fundação",
      genero_principal: "Ficção",
      max_membros: 20,
      privado: false,
      tokenSeed: "fc-1",
    },
    {
      criador_id: "admin-seed",
      nome: "Livros de Tecnologia & Carreira",
      descricao: "Trocamos ideias sobre arquitetura de software, liderança técnica e aprendizado contínuo.",
      livro_atual: "Clean Architecture",
      genero_principal: "Tecnologia",
      max_membros: 20,
      privado: false,
      tokenSeed: "tech-1",
    },
    {
      criador_id: "admin-seed",
      nome: "Clube da Fantasia Épica",
      descricao: "Mergulhamos em universos de fantasia — Tolkien, Sanderson, Rothfuss e companhia.",
      livro_atual: "O Senhor dos Anéis",
      genero_principal: "Fantasia",
      max_membros: 20,
      privado: false,
      tokenSeed: "fantasy-1",
    },
    {
      criador_id: "admin-seed",
      nome: "Não Ficção & Filosofia",
      descricao: "Debates sobre ensaios, história e os grandes filósofos — encontros quinzenais.",
      livro_atual: "Sapiens",
      genero_principal: "História",
      max_membros: 15,
      privado: true,
      tokenSeed: "nf-1",
    },
  ];

  state.groups = seeds.map((s) => ({
    id: newId("grp"),
    criador_id: s.criador_id,
    nome: s.nome,
    descricao: s.descricao,
    livro_atual: s.livro_atual,
    genero_principal: s.genero_principal,
    max_membros: s.max_membros,
    privado: s.privado,
    convite_token: newId(s.tokenSeed),
    created_at: now,
    updated_at: now,
  }));
})();

/* ============================================================
 *  HELPERS de sessão & score
 * ============================================================ */

function sessionUserId(): string | null {
  const s = library.session();
  return s?.userId ?? null;
}

function userBooks(userId: string): Book[] {
  // "acervo do usuário" = interseção entre empréstimos já feitos + busca implícita por gênero
  const stateAny = library as unknown as { state: { books: Book[]; loans: { book_id: string; user_id: string; status: string }[] } };
  const loans = stateAny.state.loans;
  const bookIds = new Set(loans.filter((l) => l.user_id === userId).map((l) => l.book_id));
  const books = stateAny.state.books.filter((b) => bookIds.has(b.id));
  return books;
}

function allBooks(): Book[] {
  const stateAny = library as unknown as { state: { books: Book[] } };
  return stateAny.state.books;
}

function allUsers(): User[] {
  const stateAny = library as unknown as { state: { users: User[] } };
  return stateAny.state.users;
}

/**
 * Score de afinidade (0–100) calculado 100% no frontend.
 *   40% → match entre gêneros do usuário e genero_principal do grupo
 *   35% → usuário tem o livro_atual em seu acervo
 *   25% → taxa (gêneros iguais / acervo do usuário) como sinal de engajamento
 */
export function computeAffinity(userId: string | null, group: Pick<ReadingGroup, "genero_principal" | "livro_atual">): number {
  if (!userId) return 30; // usuários anônimos veem afinidade neutra
  const books = userBooks(userId);
  const genres = books.map((b) => b.genre);
  const matchGenre = genres.includes(group.genero_principal as (typeof books)[number]["genre"]) ? 100 : 0;

  const libraryBooks = allBooks();
  const hasCurrent =
    !!group.livro_atual &&
    libraryBooks.some(
      (b) => b.title.toLowerCase().includes(String(group.livro_atual).toLowerCase()),
    )
      ? 100
      : 0;

  const genreRatio =
    books.length === 0 ? 20 : genres.filter((g) => g === group.genero_principal).length / books.length * 100;

  const score = 0.4 * matchGenre + 0.35 * hasCurrent + 0.25 * genreRatio;
  return Math.round(Math.min(100, Math.max(0, score)));
}

/* ============================================================
 *  QUERIES
 * ============================================================ */

export function subscribeGroups(fn: () => void): () => void {
  subscribers.add(fn);
  return () => {
    subscribers.delete(fn);
  };
}

export async function listGroupsPublic(): Promise<GroupWithScore[]> {
  await new Promise((r) => setTimeout(r, 150));
  const userId = sessionUserId();
  return state.groups
    .filter((g) => !g.privado)
    .map((g) => withMembership(userId, g))
    .sort((a, b) => b.affinityScore - a.affinityScore);
}

export async function getGroupById(id: string): Promise<ReadingGroup | null> {
  await new Promise((r) => setTimeout(r, 80));
  return state.groups.find((g) => g.id === id) ?? null;
}

export async function getGroupByToken(token: string): Promise<ReadingGroup | null> {
  await new Promise((r) => setTimeout(r, 80));
  return state.groups.find((g) => g.convite_token === token) ?? null;
}

function membership(groupId: string, userId: string | null): GroupMember | null {
  if (!userId) return null;
  return state.members.find((m) => m.group_id === groupId && m.user_id === userId) ?? null;
}

function countMembers(groupId: string): number {
  return state.members.filter((m) => m.group_id === groupId && m.status === "ativo").length;
}

function withMembership(userId: string | null, group: ReadingGroup): GroupWithScore {
  const m = membership(group.id, userId);
  return {
    ...group,
    affinityScore: computeAffinity(userId, group),
    memberCount: countMembers(group.id),
    isMember: !!m && m.status === "ativo",
    isAdmin: !!m && m.papel === "admin" && m.status === "ativo",
    membershipStatus: m ? m.status : null,
  };
}

/* ============================================================
 *  MUTAÇÕES
 * ============================================================ */

export async function createGroup(
  input: Omit<ReadingGroup, "id" | "convite_token" | "created_at" | "updated_at" | "criador_id"> & {
    criador_id?: string;
  },
): Promise<ReadingGroup> {
  const userId = sessionUserId();
  if (!userId) throw new Error("Autenticação necessária para criar grupo.");

  const now = new Date();
  const group: ReadingGroup = {
    id: newId("grp"),
    criador_id: userId,
    nome: input.nome,
    descricao: input.descricao,
    livro_atual: input.livro_atual ?? null,
    genero_principal: input.genero_principal,
    max_membros: input.max_membros,
    privado: input.privado ?? false,
    convite_token: newId("convite"),
    created_at: now,
    updated_at: now,
  };

  state.groups.unshift(group);
  state.members.push({
    id: newId("mem"),
    group_id: group.id,
    user_id: userId,
    papel: "admin",
    status: "ativo",
    joined_at: now,
  });
  notify();
  return group;
}

export async function updateGroup(
  groupId: string,
  patch: Partial<Omit<ReadingGroup, "id" | "created_at" | "convite_token">> & {
    regenerate_token?: boolean;
  },
): Promise<ReadingGroup> {
  const userId = sessionUserId();
  const group = state.groups.find((g) => g.id === groupId);
  if (!group) throw new Error("Grupo não encontrado.");
  const isAdmin = userId && membership(groupId, userId)?.papel === "admin" && membership(groupId, userId)?.status === "ativo";
  const isOwner = group.criador_id === userId;
  if (!isAdmin && !isOwner) throw new Error("Permissões insuficientes para editar grupo.");

  const { regenerate_token, ...rest } = patch;
  Object.assign(group, rest);
  if (regenerate_token) group.convite_token = newId("convite");
  group.updated_at = new Date();
  notify();
  return group;
}

export async function dissolveGroup(groupId: string): Promise<void> {
  const userId = sessionUserId();
  const group = state.groups.find((g) => g.id === groupId);
  if (!group) throw new Error("Grupo não encontrado.");
  if (group.criador_id !== userId && membership(groupId, userId)?.papel !== "admin") {
    throw new Error("Apenas o criador ou um administrador pode dissolver o grupo.");
  }
  state.groups = state.groups.filter((g) => g.id !== groupId);
  state.members = state.members.filter((m) => m.group_id !== groupId);
  state.discussions = state.discussions.filter((d) => d.group_id !== groupId);
  notify();
}

export async function requestJoin(groupId: string, token?: string): Promise<GroupMember> {
  const userId = sessionUserId();
  if (!userId) throw new Error("Entre na sua conta para participar do grupo.");

  const group = state.groups.find((g) => g.id === groupId);
  if (!group) throw new Error("Grupo não encontrado.");

  if (group.privado && token && group.convite_token !== token) {
    throw new Error("Token de convite inválido.");
  }

  const existing = state.members.find((m) => m.group_id === groupId && m.user_id === userId);
  if (existing) {
    if (existing.status === "ativo") throw new Error("Você já é membro ativo deste grupo.");
    if (existing.status === "banido") throw new Error("Você foi banido deste grupo.");
    return existing; // pendente
  }

  if (countMembers(groupId) >= group.max_membros) {
    throw new Error("Grupo já está com sua capacidade máxima.");
  }

  const member: GroupMember = {
    id: newId("mem"),
    group_id: groupId,
    user_id: userId,
    papel: "membro",
    status: group.privado ? "ativo" : "pendente",
    joined_at: new Date(),
  };
  state.members.push(member);
  notify();
  return member;
}

export async function promoteMember(groupId: string, memberUserId: string, role: "admin" | "membro"): Promise<GroupMember> {
  const adminId = sessionUserId();
  const admin = adminId ? membership(groupId, adminId) : null;
  if (!admin || admin.papel !== "admin" || admin.status !== "ativo") throw new Error("Apenas administradores podem promover membros.");
  const target = state.members.find((m) => m.group_id === groupId && m.user_id === memberUserId);
  if (!target) throw new Error("Membro não encontrado.");
  target.papel = role;
  notify();
  return target;
}

export async function removeMember(groupId: string, memberUserId: string): Promise<void> {
  const adminId = sessionUserId();
  const admin = adminId ? membership(groupId, adminId) : null;
  if (!admin || admin.papel !== "admin" || admin.status !== "ativo") throw new Error("Apenas administradores podem remover membros.");
  state.members = state.members.filter((m) => !(m.group_id === groupId && m.user_id === memberUserId));
  notify();
}

export function isGroupAdmin(groupId: string): boolean {
  const userId = sessionUserId();
  if (!userId) return false;
  const m = membership(groupId, userId);
  return !!m && m.papel === "admin" && m.status === "ativo";
}

export function groupMembership(groupId: string): GroupMember | null {
  return membership(groupId, sessionUserId());
}

export async function listMembers(groupId: string): Promise<MemberWithProfile[]> {
  const users = new Map(allUsers().map((u) => [u.id, u]));
  return state.members
    .filter((m) => m.group_id === groupId)
    .map((m) => ({ ...m, user: users.get(m.user_id) ?? dummyUser(m.user_id) }));
}

function dummyUser(id: string): User {
  return {
    id,
    name: "Usuário",
    email: "usuario@bibliotech.io",
    role: "user",
    active: true,
    created_at: new Date(),
  };
}

/* ============================================================
 *  DISCUSSÕES
 * ============================================================ */

export async function listDiscussions(groupId: string): Promise<GroupDiscussion[]> {
  await new Promise((r) => setTimeout(r, 120));
  return state.discussions
    .filter((d) => d.group_id === groupId)
    .sort((a, b) => a.created_at.getTime() - b.created_at.getTime());
}

export async function postDiscussion(groupId: string, input: { conteudo: string; parent_id: string | null }): Promise<GroupDiscussion> {
  const userId = sessionUserId();
  if (!userId) throw new Error("Autenticação necessária.");
  const m = membership(groupId, userId);
  if (!m || m.status !== "ativo") throw new Error("Apenas membros ativos podem postar.");

  const item: GroupDiscussion = {
    id: newId("msg"),
    group_id: groupId,
    user_id: userId,
    conteudo: input.conteudo.trim(),
    parent_id: input.parent_id ?? null,
    created_at: new Date(),
    updated_at: new Date(),
  };
  state.discussions.push(item);
  notify();
  return item;
}
