import { z } from "zod";

export const ReadingGroupCreate = z.object({
  nome: z.string().min(3, "O nome precisa ter pelo menos 3 caracteres.").max(80),
  descricao: z.string().min(10, "Descreva melhor o grupo (mínimo 10 caracteres).").max(1200),
  genero_principal: z.string().min(2, "Selecione um gênero principal."),
  livro_atual: z.string().trim().max(200).nullable().optional(),
  max_membros: z.coerce
    .number()
    .int("Informe um número inteiro.")
    .min(5, "Mínimo 5 membros.")
    .max(200, "Máximo 200 membros.")
    .default(20),
  privado: z.boolean().default(false),
});
export type ReadingGroupCreate = z.infer<typeof ReadingGroupCreate>;

export const GroupDiscussionCreate = z.object({
  conteudo: z.string().min(2, "Digite pelo menos 2 caracteres.").max(4000),
  parent_id: z.string().uuid().nullable().optional(),
});
export type GroupDiscussionCreate = z.infer<typeof GroupDiscussionCreate>;

export const GroupSettingsUpdate = ReadingGroupCreate.partial().extend({
  regenerate_token: z.boolean().optional(),
  dissolver: z.boolean().optional(),
});
export type GroupSettingsUpdate = z.infer<typeof GroupSettingsUpdate>;
