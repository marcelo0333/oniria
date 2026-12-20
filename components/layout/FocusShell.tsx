import type { ReactNode } from "react";
import Link from "next/link";
import Logo from "@/components/ui/Logo";
import { Starfield } from "@/components/background/Starfield";
import { NightGradient } from "@/components/background/NightGradient";

/**
 * Casca sem distrações para fluxos de uma coisa só (o questionário de /descobrir):
 * o céu, a marca e o "Já tenho conta". Sem menu e sem rodapé, para não abrir saídas no meio do caminho.
 */
export default function FocusShell({ children }: { children: ReactNode }) {
  return (
    <div className="relative min-h-screen">
      <NightGradient />
      <Starfield />
      <header className="relative z-20 mx-auto flex h-14 max-w-3xl items-center justify-between px-4">
        <Link href="/" aria-label="Oniria, página inicial"><Logo className="text-xl" /></Link>
        <Link href="/entrar" className="text-sm text-zinc-400 hover:text-zinc-100">Já tenho conta</Link>
      </header>
      <main className="page-arrive relative z-10">{children}</main>
    </div>
  );
}
