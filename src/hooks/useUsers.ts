import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { library } from "../lib/api";

const KEY = ["users", "admin"];

export function useUsers() {
  return useQuery({ queryKey: KEY, queryFn: () => library.listUsers() });
}

export function useToggleUserActive() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => library.toggleUserActive(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}
