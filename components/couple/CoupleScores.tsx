import { AREA_LABEL, type Synastry, type SynastryArea } from "@/lib/mystic/synastry";

const AREAS: SynastryArea[] = ["atracao", "emocoes", "conversa", "futuro"];

const TONE_WORD = { fluido: "flui com", tenso: "desafia", intenso: "se funde com" } as const;

/** Parte grátis do mapa do casal: pontuação geral, as quatro áreas e os aspectos mais exatos. */
export default function CoupleScores({ synastry, first, second }: { synastry: Synastry; first: string; second: string }) {
  return (
    <section className="grid gap-12 md:grid-cols-2">
      <div>
        <p className="text-zinc-400">{first} e {second}</p>
        <p className="mt-1 font-display text-7xl text-zinc-50">{synastry.overall}%</p>
        <div className="mt-8 space-y-5">
          {AREAS.map((area) => (
            <div key={area}>
              <div className="mb-1.5 flex justify-between">
                <span className="text-zinc-200">{AREA_LABEL[area]}</span>
                <span className="font-display text-zinc-50">{synastry.scores[area]}%</span>
              </div>
              <div className="h-1 overflow-hidden rounded-full bg-white/10">
                <div className="h-full rounded-full bg-apricot" style={{ width: `${synastry.scores[area]}%` }} />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div>
        <h3 className="text-2xl">Os encontros mais fortes entre os mapas</h3>
        <ul className="mt-4 divide-y divide-white/[0.08] border-y border-white/[0.08]">
          {synastry.aspects.slice(0, 6).map((aspect) => (
            <li key={`${aspect.a}-${aspect.b}`} className="py-3 text-zinc-300">
              <span className="text-zinc-50">{aspect.a} de {first}</span> {TONE_WORD[aspect.tone]} <span className="text-zinc-50">{aspect.b} de {second}</span>
              <span className="text-zinc-500"> ({aspect.type})</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
