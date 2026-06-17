import type { Book, Loan, User } from "./schemas";

/**
 * Banco em memória (demo). Em produção: Supabase PostgREST via src/lib/supabase-api.ts.
 *
 * Observação sobre capas: `cover_url` inicia como null.
 * O pipeline em src/lib/covers.ts resolve capas reais em runtime
 * (Open Library → Google Books → Open Library Search), caches no
 * Supabase Storage e gera um fallback estilizado quando nenhuma
 * fonte responde. Nunca usamos placeholders genéricos/picsum.
 */

interface BookSeed {
  title: string;
  author: string;
  isbn: string;
  genre: Book["genre"];
  year: number;
  pages: number;
  stock: number;
  synopsis: string;
}

const SEED: BookSeed[] = [
  { title: "Código Limpo: Habilidades de Agile Software", author: "Robert C. Martin", isbn: "978-0132350884", genre: "Tecnologia", year: 2008, pages: 464, stock: 4, synopsis: "Um guia essencial para escrever código de qualidade. Ensina princípios, padrões e heurísticas para construir sistemas manuteníveis." },
  { title: "O Senhor dos Anéis: A Sociedade do Anel", author: "J. R. R. Tolkien", isbn: "978-8533603173", genre: "Fantasia", year: 1954, pages: 576, stock: 3, synopsis: "Primeiro volume da épica trilogia que definiu a alta fantasia moderna. A jornada de Frodo para destruir o Um Anel." },
  { title: "O Pequeno Príncipe", author: "Antoine de Saint-Exupéry", isbn: "978-8572320122", genre: "Ficção", year: 1943, pages: 96, stock: 6, synopsis: "Clássico universal sobre amor, amizade e o que é essencial. Uma fábula delicada que atravessa gerações." },
  { title: "Sapiens: Uma Breve História da Humanidade", author: "Yuval Noah Harari", isbn: "978-8535922781", genre: "História", year: 2011, pages: 448, stock: 2, synopsis: "Como o Homo sapiens passou de animal insignificante a dono do planeta? Uma investigação fascinante sobre revolução cognitiva, agricultura e ciência." },
  { title: "O Homem Que Calculava", author: "Malba Tahan", isbn: "978-8501018131", genre: "Ficção", year: 1938, pages: 256, stock: 5, synopsis: "O sábio Beremiz resolve enigmas matemáticos em meio ao cenário exótico do Oriente Médio. Um clássico brasileiro que torna a matemática acessível." },
  { title: "Dom Casmurro", author: "Machado de Assis", isbn: "978-8520925681", genre: "Romance", year: 1899, pages: 240, stock: 3, synopsis: "Bentinho narra sua trajetória de amor e ciúmes ao lado de Capitu. Obra-prima de Machado de Assis." },
  { title: "Clean Architecture", author: "Robert C. Martin", isbn: "978-0134494166", genre: "Tecnologia", year: 2017, pages: 432, stock: 2, synopsis: "Guia sobre arquitetura de software baseado em fronteiras limpas entre casos de uso, entidades, frameworks e drivers." },
  { title: "1984", author: "George Orwell", isbn: "978-0451524935", genre: "Ficção", year: 1949, pages: 328, stock: 4, synopsis: "Distopia clássica sobre um regime totalitário que monitora cada pensamento. Uma advertência atemporal sobre poder e liberdade." },
  { title: "A Revolução dos Bichos", author: "George Orwell", isbn: "978-8522031672", genre: "Ficção", year: 1945, pages: 128, stock: 5, synopsis: "Fábula política sobre uma fazenda em que os animais expulsam o dono e instauram uma sociedade igualitária, com suas contradições." },
  { title: "Fundação", author: "Isaac Asimov", isbn: "978-8576570667", genre: "Ficção", year: 1951, pages: 320, stock: 2, synopsis: "O psicohistoriador Hari Seldon prevê a queda do Império Galáctico e organiza um plano para preservar o conhecimento humano." },
  { title: "O Mito de Sísifo", author: "Albert Camus", isbn: "978-8533612692", genre: "Filosofia", year: 1942, pages: 160, stock: 3, synopsis: "Ensaio sobre o absurdo da condição humana. Camus defende que a felicidade reside na revolta consciente contra o sem sentido do mundo." },
  { title: "Breves Respostas para Grandes Questões", author: "Stephen Hawking", isbn: "978-8551003878", genre: "Ciência", year: 2018, pages: 256, stock: 2, synopsis: "O legado final de Hawking, respondendo às grandes perguntas da cosmologia: origem do universo, vida extraterrestre, IA e futuro da humanidade." },
];

function uuidFrom(prefix: string, index: number): string {
  // UUID v4 determinístico-ish e válido para o seed (schemas exigem z.string().uuid()).
  const c = globalThis.crypto as Crypto | undefined;
  if (c?.randomUUID) return c.randomUUID();
  const seed = `${prefix}${index}${Math.random()}`;
  let i = 0;
  const hex = () => {
    i += 1;
    return Math.abs(Math.sin(seed.length + i) * 16) % 16 | 0;
  };
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (ch) => {
    const r = hex();
    const v = ch === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export interface SeedData {
  users: User[];
  books: Book[];
  loans: Loan[];
  admin: User;
}

export function seedDatabase(): SeedData {
  const now = new Date("2026-01-01T00:00:00Z");
  const admin: User = { id: uuidFrom("a", 0), name: "Ana Beatriz (Admin)", email: "admin@bibliotech.io", role: "admin", active: true, created_at: now };
  const sampleUser: User = { id: uuidFrom("u", 1), name: "Usuário Leitor", email: "leitor@bibliotech.io", role: "user", active: true, created_at: now };

  const names = ["Ana Beatriz", "Carlos Eduardo", "Daniela Souza", "Eduardo Lima", "Fernanda Dias", "Gustavo Alves", "Helena Vasconcelos", "Igor Moreira"];
  const users: User[] = [admin, sampleUser, ...names.map((n, i) => ({
    id: uuidFrom("u", i + 2),
    name: n,
    email: `${n.toLowerCase().replace(/\s+/g, ".")}@bibliotech.io`,
    role: "user" as const,
    active: i % 7 !== 0,
    created_at: now,
  }))];

  const books: Book[] = SEED.map((b, i) => ({
    id: uuidFrom("b", i),
    created_at: now,
    cover_url: null, // resolvido em runtime por src/lib/covers.ts
    ...b,
  }));

  const dayMs = 86400000;
  const loans: Loan[] = [
    {
      id: uuidFrom("l", 0),
      book_id: books[2].id,
      user_id: sampleUser.id,
      checkout_at: new Date(now.getTime() - 3 * dayMs),
      due_at: new Date(now.getTime() + 11 * dayMs),
      returned_at: null,
      status: "active",
    },
    {
      id: uuidFrom("l", 1),
      book_id: books[4].id,
      user_id: users[3].id,
      checkout_at: new Date(now.getTime() - 20 * dayMs),
      due_at: new Date(now.getTime() - 6 * dayMs),
      returned_at: null,
      status: "expired",
    },
    {
      id: uuidFrom("l", 2),
      book_id: books[1].id,
      user_id: users[2].id,
      checkout_at: new Date(now.getTime() - 10 * dayMs),
      due_at: new Date(now.getTime() + 4 * dayMs),
      returned_at: new Date(now.getTime() - 2 * dayMs),
      status: "returned",
    },
  ];

  return { users, books, loans, admin };
}
