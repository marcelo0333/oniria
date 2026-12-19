import type { Metadata } from "next";
import SiteShell, { PageContainer } from "@/components/layout/SiteShell";
import MoonPhaseArt from "@/components/mystic/MoonPhaseArt";
import { moonMood } from "@/components/mystic/moon-mood";
import { ButtonLink } from "@/components/ui/Button";
import { moonInfo, upcomingMoonPhases } from "@/lib/mystic/astro";
import { formatDateBR } from "@/lib/dates";

const PHASE_ANGLE: Record<string, number> = { "Lua Nova": 0, "Quarto Crescente": 90, "Lua Cheia": 180, "Quarto Minguante": 270 };

export const metadata: Metadata = {
  title: "Fase da Lua hoje e calendário lunar",
  description: "Veja a fase da Lua de hoje, o signo da Lua e as próximas luas novas, cheias, quartos crescentes e minguantes.",
  alternates: { canonical: "/lua" },
};

export default function Page() {
  const now = new Date();
  const moon = moonInfo(now);
  const next = upcomingMoonPhases(now, 8);
  return (
    <SiteShell>
      <PageContainer narrow>
        <header className="mb-12 flex flex-col-reverse items-start gap-8 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-zinc-400 first-letter:uppercase">{formatDateBR(now, { dateStyle: "full" })}</p>
            <h1 className="mt-2 text-5xl sm:text-6xl">{moon.phaseName} em {moon.signName}</h1>
            <p className="mt-3 text-lg text-zinc-300">{moonMood(moon.phaseName)}. {moon.illumination}% iluminada.</p>
          </div>
          <MoonPhaseArt phaseAngle={moon.phaseAngle} size={168} className="shrink-0" />
        </header>
        <section>
          <hr className="horizon-rule mb-8" />
          <h2 className="mb-4 text-3xl">Próximas fases</h2>
          <ul className="divide-y divide-white/[0.08] border-y border-white/[0.08]">
            {next.map((p) => (
              <li key={p.date.toISOString()} className="flex items-center justify-between gap-4 py-3">
                <span className="flex items-center gap-4 font-display text-xl text-zinc-50"><MoonPhaseArt phaseAngle={PHASE_ANGLE[p.name] ?? 0} size={36} />{p.name}</span>
                <time dateTime={p.date.toISOString()} className="text-zinc-400">{formatDateBR(p.date, { dateStyle: "long", timeStyle: "short" })}</time>
              </li>
            ))}
          </ul>
        </section>
        <section className="mt-14 max-w-2xl">
          <h2 className="mb-3 text-3xl">A Lua e os sonhos</h2>
          <p className="text-lg leading-relaxed text-zinc-300">Muita gente conta que sonha de forma mais vívida perto da Lua Cheia, e mais para dentro na Lua Nova. Anotar a fase junto com cada sonho ajuda a ver os seus próprios padrões, e o Oniria faz isso sozinho no seu diário.</p>
          <div className="mt-6"><ButtonLink href="/cadastro">Começar meu diário de sonhos</ButtonLink></div>
        </section>
      </PageContainer>
    </SiteShell>
  );
}
