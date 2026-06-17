import { forwardRef, type InputHTMLAttributes, type ReactNode } from "react";

type AuthInputProps = InputHTMLAttributes<HTMLInputElement> & {
  icon: ReactNode;
  error?: string;
};

/**
 * Campo de formulário no estilo do design do Figma:
 * fundo escuro azulado, cantos arredondados e ícone em círculo à direita.
 */
export const AuthInput = forwardRef<HTMLInputElement, AuthInputProps>(
  ({ icon, error, className, ...props }, ref) => {
    return (
      <div>
        <div className="relative">
          <input
            ref={ref}
            className={`w-full rounded-2xl border border-white/10 bg-[#1d2433] py-3.5 pl-5 pr-14 text-[15px] text-zinc-100 placeholder:text-zinc-400 outline-none transition focus:border-white/30 focus:ring-2 focus:ring-white/20 ${className ?? ""}`}
            aria-invalid={!!error}
            {...props}
          />
          <span
            aria-hidden
            className="pointer-events-none absolute right-3 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full bg-white/15 text-zinc-200"
          >
            {icon}
          </span>
        </div>
        {error ? <p className="mt-1.5 pl-1 text-xs text-red-400">{error}</p> : null}
      </div>
    );
  },
);

AuthInput.displayName = "AuthInput";
