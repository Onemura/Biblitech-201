import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  listGroupsPublic,
  getGroupById,
  getGroupByToken,
  createGroup as createGroupApi,
  updateGroup as updateGroupApi,
  dissolveGroup,
  requestJoin,
  promoteMember,
  removeMember,
  listMembers as listMembersApi,
  listDiscussions as listDiscussionsApi,
  postDiscussion as postDiscussionApi,
  isGroupAdmin as isGroupAdminApi,
  groupMembership as groupMembershipApi,
  type subscribeGroups,
} from "../lib/groups-store";
import type { ReadingGroupCreate, GroupDiscussionCreate } from "../lib/groups-schemas";

export function useGroups() {
  return useQuery({
    queryKey: ["groups", "public"],
    queryFn: () => listGroupsPublic(),
    placeholderData: (prev) => prev,
  });
}

export function useGroup(id: string | undefined) {
  return useQuery({
    queryKey: ["groups", "detail", id],
    queryFn: () => (id ? getGroupById(id) : Promise.resolve(null)),
    enabled: Boolean(id),
  });
}

export function useGroupByToken(token: string | undefined) {
  return useQuery({
    queryKey: ["groups", "token", token],
    queryFn: () => (token ? getGroupByToken(token) : Promise.resolve(null)),
    enabled: Boolean(token),
  });
}

export function useCreateGroup() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: ReadingGroupCreate) =>
      createGroupApi({ ...input, livro_atual: input.livro_atual ?? null }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["groups"] }),
  });
}

export function useUpdateGroup() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (args: { id: string; patch: Parameters<typeof updateGroupApi>[1] }) => updateGroupApi(args.id, args.patch),
    onSuccess: (_, { id }) => {
      qc.invalidateQueries({ queryKey: ["groups"] });
      qc.invalidateQueries({ queryKey: ["groups", "detail", id] });
    },
  });
}

export function useDissolveGroup() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => dissolveGroup(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["groups"] }),
  });
}

export function useRequestJoin() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (args: { id: string; token?: string }) => requestJoin(args.id, args.token),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["groups"] }),
  });
}

export function useMembers(id: string | undefined) {
  return useQuery({
    queryKey: ["groups", id, "members"],
    queryFn: () => (id ? listMembersApi(id) : Promise.resolve([])),
    enabled: Boolean(id),
  });
}

export function usePromoteMember() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (args: { groupId: string; user_id: string; role: "admin" | "membro" }) =>
      promoteMember(args.groupId, args.user_id, args.role),
    onSuccess: (_, { groupId }) => qc.invalidateQueries({ queryKey: ["groups", groupId, "members"] }),
  });
}

export function useRemoveMember() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (args: { groupId: string; user_id: string }) => removeMember(args.groupId, args.user_id),
    onSuccess: (_, { groupId }) => qc.invalidateQueries({ queryKey: ["groups", groupId, "members"] }),
  });
}

export function useDiscussions(id: string | undefined) {
  return useQuery({
    queryKey: ["groups", id, "discussions"],
    queryFn: () => (id ? listDiscussionsApi(id) : Promise.resolve([])),
    enabled: Boolean(id),
    refetchInterval: 30_000, // polling de 30s (em produção usar Supabase Realtime)
  });
}

export function usePostDiscussion() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (args: { groupId: string; input: GroupDiscussionCreate }) =>
      postDiscussionApi(args.groupId, {
        conteudo: args.input.conteudo,
        parent_id: args.input.parent_id ?? null,
      }),
    onSuccess: (_, { groupId }) => qc.invalidateQueries({ queryKey: ["groups", groupId, "discussions"] }),
  });
}

export function useGroupAdminStatus(groupId: string | undefined) {
  return isGroupAdminApi(groupId ?? "");
}

export function useGroupMembership(groupId: string | undefined) {
  return groupMembershipApi(groupId ?? "");
}

// expõe subscribe para hooks de atualização
export const subscribeGroupsApi: typeof subscribeGroups = (() => {
  // apenas declare tipagem — importado de fato no provider quando necessário
  return () => {
    return () => undefined;
  };
}) as unknown as typeof subscribeGroups;
