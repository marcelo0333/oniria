import type { Metadata } from "next";
import Link from "next/link";
import SiteShell, { PageContainer } from "@/components/layout/SiteShell";
import { SIGNS } from "@/lib/mystic/signs";

export const metadata: Metadata = {
  title: "Signos do zodíaco: horóscopo do dia, datas e características",
  description: "Veja o horóscopo de hoje, as características, datas e compatibilidade dos 12 signos do zodíaco: Áries, Touro, Gêmeos, Câncer, Leão, Virgem, Libra, Escorpião, Sagitário, Capricórnio, Aquário e Peixes.",
  alternates: { canonical: "/signos" },
};

const fmt = ([m, d]: [number, number]) => `${String(d).padStart(2, "0")}/${String(m).padStart(2, "0")}`;

export default function Page() {
  return (
    <SiteShell>
      <PageContainer>
        <header className="mb-10 max-w-2xl">
          <h1 className="text-5xl sm:text-6xl">Os doze signos</h1>
          <p className="mt-3 text-lg text-zinc-300">Horóscopo do dia, personalidade, amor e carreira de cada um.</p>
        </header>
        <ul className="grid gap-x-12 border-t border-white/[0.08] md:grid-cols-2">
          {SIGNS.map((s) => (
            <li key={s.slug} className="border-b border-white/[0.08]">
              <Link href={`/signos/${s.slug}`} className="group flex gap-5 py-6">
                <span className="w-12 shrink-0 font-display text-5xl leading-none text-apricot" aria-hidden>{s.glyph}{"\uFE0E"}</span>
                <span>
                  <span className="block font-display text-2xl text-zinc-50 group-hover:text-apricot">{s.name}</span>
                  <span className="block text-sm text-zinc-400">A partir de {fmt(s.start)}, signo de {s.element.toLowerCase()}</span>
                  <span className="mt-2 block leading-relaxed text-zinc-300">{s.description}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </PageContainer>
    </SiteShell>
  );
}
