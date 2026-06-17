import { useState } from "react";
import { ShieldCheck, BookText, Users, BookCheck, BarChart3 } from "lucide-react";
import { Badge, PageHeader, EmptyState } from "../components/ui/Primitives";
import { useAuth } from "../providers/AuthProvider";
import { MetricsSection } from "../components/admin/MetricsSection";
import { BooksSection } from "../components/admin/BooksSection";
import { UsersSection } from "../components/admin/UsersSection";
import { LoansSection } from "../components/admin/LoansSection";

type TabId = "dashboard" | "books" | "users" | "loans";

const TABS: Array<{ id: TabId; label: string; icon: typeof BarChart3 }> = [
  { id: "dashboard", label: "Métricas", icon: BarChart3 },
  { id: "books", label: "Livros", icon: BookText },
  { id: "users", label: "Usuários", icon: Users },
  { id: "loans", label: "Empréstimos", icon: BookCheck },
];

export function AdminPage() {
  const [tab, setTab] = useState<TabId>("dashboard");
  const { user } = useAuth();

  if (!user || user.role !== "admin") {
    return (
      <EmptyState
        icon={<ShieldCheck aria-hidden className="h-6 w-6" />}
        title="Acesso restrito"
        description="Esta área é reservada a administradores. Entre com uma conta admin para continuar."
      />
    );
  }

  return (
    <div className="flex flex-col gap-10">
      <PageHeader
        title="Painel Administrativo"
        subtitle="Controle total sobre acervo, usuários e empréstimos da BiblioTech Arcanum."
        actions={
          <Badge tone="cyan">
            <ShieldCheck aria-hidden className="h-3 w-3" /> Área administrativa
          </Badge>
        }
      />

      <div role="tablist" aria-label="Seções administrativas" className="flex flex-wrap gap-3">
        {TABS.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              role="tab"
              aria-selected={active}
              onClick={() => setTab(item.id)}
              className={
                "inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all " +
                (active
                  ? "bg-gradient-to-r from-cyan-500 to-purple-600 text-white shadow-lg shadow-cyan-500/40"
                  : "bg-slate-900/60 text-slate-300 ring-1 ring-inset ring-cyan-500/30 hover:bg-slate-800 hover:ring-cyan-400 dark:bg-slate-900 dark:text-slate-200 dark:ring-cyan-500/30 dark:hover:bg-slate-800")
              }
            >
              <Icon aria-hidden className="h-4 w-4" /> {item.label}
            </button>
          );
        })}
      </div>

      <div className="rounded-2xl border border-cyan-500/30 bg-slate-900/60 p-8 shadow-lg shadow-cyan-500/20 backdrop-blur-sm dark:border-cyan-500/40 dark:bg-slate-900/80 dark:shadow-cyan-500/20">
        {tab === "dashboard" && <MetricsSection />}
        {tab === "books" && <BooksSection />}
        {tab === "users" && <UsersSection />}
        {tab === "loans" && <LoansSection />}
      </div>
    </div>
  );
}

export type AdminNotif = { success: (m: string) => void; error: (m: string) => void; info: (m: string) => void };

export function fmtDate(d: Date): string {
  return new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" }).format(d);
}
