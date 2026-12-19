import type { Metadata } from "next";
import Link from "next/link";
import SiteShell, { PageContainer } from "@/components/layout/SiteShell";
import { DREAM_SYMBOLS } from "@/lib/mystic/symbols";

export const metadata: Metadata = {
  title: "Significado dos sonhos: dicionário de símbolos",
  description: "O que significa sonhar com cobra, água, queda, dentes, morte, casa e mais? Dicionário de símbolos dos sonhos com interpretação psicológica e simbólica.",
  alternates: { canonical: "/simbolos" },
};

export default function Page() {
  return (
    <SiteShell>
      <PageContainer>
        <header className="mb-10 max-w-2xl">
          <h1 className="text-5xl sm:text-6xl">O que significa sonhar com…</h1>
          <p className="mt-3 text-lg text-zinc-300">Os símbolos mais comuns dos sonhos e o que costumam representar. Para entender o <em>seu</em> sonho, com o seu contexto, conte para o Oniria.</p>
        </header>
        <ul className="grid gap-x-12 border-t border-white/[0.08] md:grid-cols-2 lg:grid-cols-3">
          {DREAM_SYMBOLS.map((s) => (
            <li key={s.slug} className="border-b border-white/[0.08]">
              <Link href={`/simbolos/${s.slug}`} className="group block py-5">
                <span className="block font-display text-xl text-zinc-50 group-hover:text-apricot">{s.title}</span>
                <span className="mt-1 block text-zinc-400">{s.summary}</span>
              </Link>
            </li>
          ))}
        </ul>
      </PageContainer>
    </SiteShell>
  );
}
