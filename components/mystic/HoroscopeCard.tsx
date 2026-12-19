import type { HoroscopeAI } from "@/lib/prompts";
import type { Sign } from "@/lib/mystic/signs";

/** Horóscopo do dia: texto direto no céu, sem caixas; cada aspecto é uma linha com o nome em serifa. */
export default function HoroscopeCard({ sign, content, title }: { sign: Sign; content: HoroscopeAI; title?: string }) {
  const facets = [
    ["Amor", content.love],
    ["Trabalho", content.work],
    ["Energia", content.energy],
  ] as const;
  return (
    <article>
      <header className="mb-4 flex items-baseline gap-3">
        <span className="font-display text-4xl text-apricot" aria-hidden>{sign.glyph}{"︎"}</span>
        <div>
          <h2 className="text-3xl">{title ?? `Horóscopo de ${sign.name}`}</h2>
          <p className="text-sm text-zinc-400">Signo de {sign.element.toLowerCase()}, regido por {sign.ruler}</p>
        </div>
      </header>
      <p className="max-w-2xl text-xl leading-relaxed text-zinc-50">{content.general}</p>
      <dl className="mt-6 max-w-2xl divide-y divide-white/[0.08] border-y border-white/[0.08]">
        {facets.map(([label, text]) => (
          <div key={label} className="grid gap-1 py-3 sm:grid-cols-[7rem_1fr] sm:gap-4">
            <dt className="font-display text-zinc-100">{label}</dt>
            <dd className="leading-relaxed text-zinc-300">{text}</dd>
          </div>
        ))}
      </dl>
      <blockquote className="mt-6 max-w-2xl">
        <p className="font-display text-lg italic text-zinc-100">“{content.mantra}”</p>
        <footer className="mt-1 text-sm text-zinc-400">Mantra do dia{content.luckyColor ? `, com a cor ${content.luckyColor.toLowerCase()}` : ""}</footer>
      </blockquote>
    </article>
  );
}
