import {
  Book,
  BookCreate,
  BookSchema,
  Loan,
  LoanSchema,
  LOAN_DAYS,
  MAX_ACTIVE_LOANS_PER_USER,
  RegisterInput,
  User,
  UserSchema,
  AuthCredentials,
} from "./schemas";
import { seedDatabase, SeedData } from "./mock-db";

/**
 * Camada de serviço que abstrai o Supabase.
 * Substitua `state` por chamadas reais ao cliente Supabase em produção.
 *
 * Todos os métodos são `async` para preservar assinatura de rede.
 * Usamos Zod para validar qualquer dado de entrada.
 */

class LibraryService {
  private state: SeedData;
  private listeners = new Set<() => void>();

  constructor() {
    this.state = seedDatabase();
  }

  subscribe(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }

  private notify(): void {
    for (const fn of this.listeners) fn();
  }

  /* ---------- Autenticação ---------- */
  private currentUserId: string | null = null;
  private currentRole: "user" | "admin" | null = null;

  isAuthenticated(): boolean {
    return this.currentUserId !== null;
  }

  session(): { userId: string; role: "user" | "admin" } | null {
    if (!this.currentUserId || !this.currentRole) return null;
    return { userId: this.currentUserId, role: this.currentRole };
  }

  me(): User | null {
    if (!this.currentUserId) return null;
    return this.state.users.find((u) => u.id === this.currentUserId) ?? null;
  }

  async login(input: AuthCredentials): Promise<User> {
    // Em produção: supabase.auth.signInWithPassword
    const parsed = AuthCredentials.parse(input);
    // Simples validação (demo)
    let user = this.state.users.find((u) => u.email === parsed.email);
    if (!user) {
      // Autocria usuário comum caso não exista (demo friendly)
      user = UserSchema.parse({
        id: cryptoId("user"),
        name: parsed.email.split("@")[0],
        email: parsed.email,
        role: "user",
        active: true,
        created_at: new Date(),
      });
      this.state.users.push(user);
    }
    if (!user.active) {
      throw new Error("Conta desativada. Contate o administrador.");
    }
    this.currentUserId = user.id;
    this.currentRole = user.role;
    this.notify();
    return user;
  }

  async loginAs(role: "admin" | "user"): Promise<User> {
    const target =
      role === "admin" ? this.state.admin : this.state.users.find((u) => u.email === "leitor@bibliotech.io");
    if (!target) throw new Error("Usuário demo não encontrado");
    this.currentUserId = target.id;
    this.currentRole = target.role;
    this.notify();
    return target;
  }

  async logout(): Promise<void> {
    this.currentUserId = null;
    this.currentRole = null;
    this.notify();
  }

  async register(input: RegisterInput): Promise<User> {
    const data = RegisterInput.parse(input);
    if (this.state.users.some((u) => u.email === data.email)) {
      throw new Error("E-mail já cadastrado.");
    }
    const user = UserSchema.parse({
      id: cryptoId("user"),
      name: data.name,
      email: data.email,
      role: "user",
      active: true,
      created_at: new Date(),
    });
    this.state.users.push(user);
    this.currentUserId = user.id;
    this.currentRole = "user";
    this.notify();
    return user;
  }

  async requestPasswordReset(email: string): Promise<void> {
    if (!/.+@.+\..+/.test(email)) throw new Error("E-mail inválido.");
    // Em produção: supabase.auth.resetPasswordForEmail
    await delay(400);
  }

  /* ---------- Catálogo ---------- */
  async listBooks(params?: {
    search?: string;
    genre?: string;
    year?: number;
    available?: boolean;
    page?: number;
    pageSize?: number;
  }): Promise<{ items: Book[]; total: number; page: number; pageSize: number }> {
    await delay(150);
    const q = (params?.search ?? "").trim().toLowerCase();
    const genre = params?.genre;
    const year = params?.year;
    const onlyAvailable = params?.available;
    const page = Math.max(1, params?.page ?? 1);
    const pageSize = Math.min(60, Math.max(8, params?.pageSize ?? 12));

    const filtered = this.state.books.filter((b) => {
      if (q) {
        const hit =
          b.title.toLowerCase().includes(q) ||
          b.author.toLowerCase().includes(q) ||
          b.isbn.toLowerCase().includes(q);
        if (!hit) return false;
      }
      if (genre && b.genre !== genre) return false;
      if (year && b.year !== year) return false;
      if (onlyAvailable && b.stock <= this.countActiveLoans(b.id)) return false;
      return true;
    });

    const start = (page - 1) * pageSize;
    const items = filtered.slice(start, start + pageSize);
    return { items, total: filtered.length, page, pageSize };
  }

  async getBook(id: string): Promise<Book | null> {
    await delay(80);
    return this.state.books.find((b) => b.id === id) ?? null;
  }

  /* ---------- Empréstimos ---------- */
  private countActiveLoans(bookId: string): number {
    return this.state.loans.filter((l) => l.book_id === bookId && l.status === "active").length;
  }

  async myLoans(): Promise<Array<Loan & { book: Book }>> {
    if (!this.currentUserId) return [];
    await delay(100);
    return this.state.loans
      .filter((l) => l.user_id === this.currentUserId)
      .map((l) => ({ ...l, book: this.state.books.find((b) => b.id === l.book_id) as Book }))
      .sort((a, b) => b.checkout_at.getTime() - a.checkout_at.getTime());
  }

  async requestLoan(bookId: string): Promise<Loan> {
    if (!this.currentUserId) throw new Error("Autenticação necessária.");
    const book = this.state.books.find((b) => b.id === bookId);
    if (!book) throw new Error("Livro não encontrado.");
    const activeByUser = this.state.loans.filter(
      (l) => l.user_id === this.currentUserId && l.status === "active",
    );
    if (activeByUser.length >= MAX_ACTIVE_LOANS_PER_USER) {
      throw new Error(`Limite de ${MAX_ACTIVE_LOANS_PER_USER} empréstimos simultâneos atingido.`);
    }
    if (activeByUser.some((l) => l.book_id === bookId)) {
      throw new Error("Você já possui um exemplar em empréstimo.");
    }
    if (book.stock <= this.countActiveLoans(bookId)) {
      throw new Error("Não há exemplares disponíveis no momento.");
    }
    const now = new Date();
    const loan = LoanSchema.parse({
      id: cryptoId("loan"),
      book_id: bookId,
      user_id: this.currentUserId,
      checkout_at: now,
      due_at: new Date(now.getTime() + LOAN_DAYS * 86400000),
      returned_at: null,
      status: "active",
    });
    this.state.loans.push(loan);
    this.notify();
    return loan;
  }

  async returnLoan(loanId: string): Promise<Loan> {
    const loan = this.state.loans.find((l) => l.id === loanId);
    if (!loan) throw new Error("Empréstimo não encontrado.");
    if (this.currentUserId !== loan.user_id && this.currentRole !== "admin") {
      throw new Error("Sem permissão para devolver este empréstimo.");
    }
    loan.status = "returned";
    loan.returned_at = new Date();
    this.notify();
    return loan;
  }

  /* ---------- Admin ---------- */
  private ensureAdmin(): void {
    if (this.currentRole !== "admin") throw new Error("Acesso restrito a administradores.");
  }

  async createBook(input: BookCreate): Promise<Book> {
    this.ensureAdmin();
    const data = BookSchema.omit({ id: true, created_at: true }).parse(input);
    const book = BookSchema.parse({ id: cryptoId("book"), created_at: new Date(), ...data });
    this.state.books.unshift(book);
    this.notify();
    return book;
  }

  async updateBook(id: string, input: Partial<BookCreate>): Promise<Book> {
    this.ensureAdmin();
    const idx = this.state.books.findIndex((b) => b.id === id);
    if (idx === -1) throw new Error("Livro não encontrado.");
    const merged = { ...this.state.books[idx], ...input };
    const parsed = BookSchema.parse(merged);
    this.state.books[idx] = parsed;
    this.notify();
    return parsed;
  }

  async deleteBook(id: string): Promise<void> {
    this.ensureAdmin();
    this.state.books = this.state.books.filter((b) => b.id !== id);
    this.state.loans = this.state.loans.filter((l) => l.book_id !== id);
    this.notify();
  }

  async listUsers(): Promise<User[]> {
    this.ensureAdmin();
    return this.state.users;
  }

  async toggleUserActive(id: string): Promise<User> {
    this.ensureAdmin();
    const user = this.state.users.find((u) => u.id === id);
    if (!user) throw new Error("Usuário não encontrado.");
    if (user.id === this.currentUserId) throw new Error("Não pode desativar a própria conta.");
    user.active = !user.active;
    this.notify();
    return user;
  }

  async listLoansAdmin(): Promise<Array<Loan & { book: Book; user: User }>> {
    this.ensureAdmin();
    return this.state.loans
      .map((l) => ({
        ...l,
        book: this.state.books.find((b) => b.id === l.book_id) as Book,
        user: this.state.users.find((u) => u.id === l.user_id) as User,
      }))
      .sort((a, b) => b.checkout_at.getTime() - a.checkout_at.getTime());
  }

  async metrics(): Promise<{
    totalBooks: number;
    totalUsers: number;
    activeLoans: number;
    overdueLoans: number;
    byGenre: Array<{ genre: string; count: number }>;
  }> {
    this.ensureAdmin();
    const byGenre = new Map<string, number>();
    for (const b of this.state.books) byGenre.set(b.genre, (byGenre.get(b.genre) ?? 0) + 1);
    return {
      totalBooks: this.state.books.length,
      totalUsers: this.state.users.length,
      activeLoans: this.state.loans.filter((l) => l.status === "active").length,
      overdueLoans: this.state.loans.filter((l) => l.status === "expired").length,
      byGenre: Array.from(byGenre.entries())
        .map(([genre, count]) => ({ genre, count }))
        .sort((a, b) => b.count - a.count),
    };
  }
}

/* ---------- Helpers ---------- */
function delay(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

function cryptoId(_prefix?: string): string {
  // Gera um UUID v4 válido (exigido pelos schemas Zod com z.string().uuid()).
  const c = globalThis.crypto as Crypto | undefined;
  if (c?.randomUUID) return c.randomUUID();
  // Fallback compatível caso crypto.randomUUID não esteja disponível.
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (ch) => {
    const r = (Math.random() * 16) | 0;
    const v = ch === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export const library = new LibraryService();
