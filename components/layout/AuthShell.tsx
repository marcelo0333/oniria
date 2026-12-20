import Link from "next/link";
import Logo from "@/components/ui/Logo";
import type { ReactNode } from "react";
import { Starfield } from "@/components/background/Starfield";
import { NightGradient } from "@/components/background/NightGradient";

export default function AuthShell({ title, subtitle, children, footer }: { title: string; subtitle?: string; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="relative flex min-h-screen items-center justify-center px-4 py-16">
      <NightGradient />
      <Starfield count={120} />
      <Link href="/" className="fixed left-4 top-4 z-20 text-sm text-zinc-300 underline-offset-4 hover:text-zinc-50 hover:underline">Voltar ao início</Link>
      <div className="page-arrive relative z-10 w-full max-w-md surface rounded-2xl p-8 shadow-2xl shadow-black/30 backdrop-blur-md">
        <div className="mb-8">
          <Logo className="mb-3 text-2xl" />
          <h1 className="text-3xl text-zinc-50">{title}</h1>
          {subtitle && <p className="mt-2 text-zinc-300">{subtitle}</p>}
        </div>
        {children}
        {footer && <div className="mt-6 text-zinc-300">{footer}</div>}
      </div>
    </div>
  );
}
