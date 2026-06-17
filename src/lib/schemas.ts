import { z } from "zod";

/**
 * Schemas Zod compartilhados entre frontend e API.
 * Representam o contrato de dados da Biblioteca.
 */

export const Role = z.enum(["user", "admin"]);
export type Role = z.infer<typeof Role>;

export const LoanStatus = z.enum(["active", "returned", "expired"]);
export type LoanStatus = z.infer<typeof LoanStatus>;

export const Genre = z.enum([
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
]);
export type Genre = z.infer<typeof Genre>;

export const BookSchema = z.object({
  id: z.string().uuid(),
  title: z.string().min(2).max(200),
  author: z.string().min(2).max(120),
  isbn: z.string().min(8).max(20),
  genre: Genre,
  year: z.number().int().min(1000).max(2100),
  pages: z.number().int().positive(),
  synopsis: z.string().min(20).max(3000),
  cover_url: z.string().url().nullable().default(null),
  stock: z.number().int().min(0).default(1),
  created_at: z.coerce.date(),
});
export type Book = z.infer<typeof BookSchema>;

export const BookCreateSchema = BookSchema.omit({ id: true, created_at: true });
export type BookCreate = z.infer<typeof BookCreateSchema>;

export const UserSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(2).max(80),
  email: z.string().email().max(120),
  role: Role.default("user"),
  active: z.boolean().default(true),
  created_at: z.coerce.date(),
});
export type User = z.infer<typeof UserSchema>;

export const AuthCredentials = z.object({
  email: z.string().email("E-mail inválido"),
  password: z.string().min(6, "Mínimo 6 caracteres"),
});
export type AuthCredentials = z.infer<typeof AuthCredentials>;

export const RegisterInput = z
  .object({
    name: z.string().min(2, "Informe seu nome"),
    email: z.string().email("E-mail inválido"),
    password: z.string().min(6, "Mínimo 6 caracteres"),
    confirm: z.string(),
  })
  .refine((d) => d.password === d.confirm, {
    path: ["confirm"],
    message: "Senhas não coincidem",
  });
export type RegisterInput = z.infer<typeof RegisterInput>;

export const LoanSchema = z.object({
  id: z.string().uuid(),
  book_id: z.string().uuid(),
  user_id: z.string().uuid(),
  checkout_at: z.coerce.date(),
  due_at: z.coerce.date(),
  returned_at: z.coerce.date().nullable(),
  status: LoanStatus.default("active"),
});
export type Loan = z.infer<typeof LoanSchema>;

export const LoanRequestSchema = z.object({
  book_id: z.string().uuid(),
});

export const MAX_ACTIVE_LOANS_PER_USER = 3;
export const LOAN_DAYS = 14;
