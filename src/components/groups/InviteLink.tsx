import { useState } from "react";
import { Copy, RefreshCw, Check } from "lucide-react";
import { Button } from "../ui/Button";
import { useToast } from "../../providers/ToastProvider";

interface Props {
  groupId: string;
  token: string;
  onRegenerate: () => void;
  regenerating?: boolean;
}

export function InviteLink({ groupId, token, onRegenerate, regenerating }: Props) {
  const { success } = useToast();
  const [copied, setCopied] = useState(false);
  const base =
    typeof window !== "undefined" ? `${window.location.origin}/grupos/convite/${token}` : `/grupos/convite/${token}`;

  async function copiar() {
    try {
      await navigator.clipboard.writeText(base);
      setCopied(true);
      success("Link de convite copiado.");
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // fallback
      const ta = document.createElement("textarea");
      ta.value = base;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
    // suprimir warning de groupId não utilizado (garbage)
    void groupId;
  }

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white/70 p-4 dark:border-slate-800 dark:bg-slate-900/60">
      <div className="text-xs uppercase tracking-widest text-slate-500 dark:text-slate-400">Link de convite</div>
      <code className="truncate rounded-lg bg-slate-100 px-3 py-2 text-xs text-slate-800 dark:bg-slate-800 dark:text-slate-100">
        {base}
      </code>
      <div className="flex items-center gap-2">
        <Button size="sm" variant="primary" onClick={copiar} leftIcon={copied ? <Check aria-hidden className="h-4 w-4" /> : <Copy aria-hidden className="h-4 w-4" />}>
          {copied ? "Copiado" : "Copiar"}
        </Button>
        <Button size="sm" variant="outline" onClick={onRegenerate} loading={regenerating} leftIcon={<RefreshCw aria-hidden className="h-4 w-4" />}>
          Regenerar token
        </Button>
      </div>
      <p className="text-xs text-slate-500 dark:text-slate-400">
        Qualquer pessoa com este link pode entrar diretamente no grupo como membro ativo. Regenere-o para invalidar o anterior.
      </p>
    </div>
  );
}
