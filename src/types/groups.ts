/**
 * Tipos do módulo de Grupos de Leitura.
 * São mirror do schema SQL em supabase/migrations/YYYYMMDDHHMMSS_groups.sql
 */

import type { User } from "../lib/schemas";

export type MemberRole = "admin" | "membro";
export type MemberStatus = "pendente" | "ativo" | "banido";

export interface ReadingGroup {
  id: string;
  criador_id: string;
  nome: string;
  descricao: string;
  livro_atual: string | null;
  genero_principal: string;
  max_membros: number;
  privado: boolean;
  convite_token: string;
  created_at: Date;
  updated_at: Date;
}

export interface GroupMember {
  id: string;
  group_id: string;
  user_id: string;
  papel: MemberRole;
  status: MemberStatus;
  joined_at: Date;
}

export interface GroupDiscussion {
  id: string;
  group_id: string;
  user_id: string;
  conteudo: string;
  parent_id: string | null;
  created_at: Date;
  updated_at: Date;
}

export interface GroupWithScore extends ReadingGroup {
  affinityScore: number; // 0..100
  memberCount: number;
  isMember: boolean;
  isAdmin: boolean;
  membershipStatus: MemberStatus | null;
}

export interface MemberWithProfile extends GroupMember {
  user: User;
}
