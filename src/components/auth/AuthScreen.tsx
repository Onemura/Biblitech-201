import type { ReactNode } from "react";
import bgUrl from "../../assets/auth-library-bg.png";
import owlUrl from "../../assets/auth-owl.png";

type AuthScreenProps = {
  children: ReactNode;
};

/**
 * Tela de autenticação em formato imersivo, inspirada no design do Figma:
 * fundo de biblioteca escura, card preto com a arte da coruja à esquerda
 * e o formulário à direita.
 */
export function AuthScreen({ children }: AuthScreenProps) {
  return (
    <div
      className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-slate-950 p-4 sm:p-8"
      style={{
        backgroundImage: `radial-gradient(circle at 20% 20%, rgba(56, 189, 248, 0.15), transparent 26%), linear-gradient(180deg, rgba(15, 23, 42, 0.9), rgba(15, 23, 42, 0.98) 45%), url(${bgUrl})`,
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      <div className="grid w-full max-w-3xl overflow-hidden rounded-[2rem] bg-slate-950/90 shadow-[0_40px_120px_-40px_rgba(15,23,42,0.75)] ring-1 ring-white/10 backdrop-blur-xl md:grid-cols-2">
        <div className="relative hidden overflow-hidden rounded-[2rem] bg-slate-900/70 p-6 md:flex md:items-center md:justify-center">
          <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/10 via-transparent to-fuchsia-500/10" />
          <img
            src={owlUrl}
            alt="Ilustração de uma coruja branca mística"
            className="relative h-auto w-full max-w-[260px] select-none object-contain"
            draggable={false}
          />
        </div>

        <div className="flex flex-col justify-center bg-slate-950/95 px-6 py-10 sm:px-10">
          <div className="mb-8 rounded-3xl border border-white/10 bg-white/5 p-5 text-center text-slate-200 shadow-inner shadow-slate-900/20 backdrop-blur-sm">
            <p className="text-sm uppercase tracking-[0.3em] text-cyan-300/80">Bem-vindo à BiblioTech</p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-white sm:text-4xl">Faça login ou crie sua conta com estilo.</h2>
            <p className="mt-3 text-sm leading-6 text-slate-400">Acesse seu acervo pessoal, gerencie empréstimos e descubra novos títulos com uma experiência visual moderna.</p>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
