import type { DaySky } from "@/lib/mystic/daily-transits";
import type { PersonalDayOutput } from "@/lib/services/personal-day";

/** Onde a Lua passa hoje, numa frase: "A Lua está em Câncer, na sua casa 4." */
export const moonLine = (sky: DaySky) => `A Lua está em ${sky.moon.signName}${sky.moon.house ? `, na sua casa ${sky.moon.house}` : ""}.`;

/** Os trânsitos de hoje sobre o mapa, cada um com a frase calculada (sem IA). */
export function DaySkyList({ sky, limit = 3 }: { sky: DaySky; limit?: number }) {
  if (sky.transits.length === 0) return <p className="text-zinc-300">Nenhum planeta rápido toca o seu mapa hoje: um dia de céu calmo para você.</p>;
  return (
    <ul className="max-w-2xl divide-y divide-white/[0.08] border-y border-white/[0.08]">
      {sky.transits.slice(0, limit).map((t) => (
        <li key={`${t.planet}-${t.point}`} className="grid gap-1 py-3 sm:grid-cols-[14rem_1fr] sm:gap-4">
          <span className="font-display text-zinc-100">{t.planet} em {t.aspect} com {t.pointLabel}</span>
          <span className="leading-relaxed text-zinc-300">{t.hint}</span>
        </li>
      ))}
    </ul>
  );
}

/** A leitura do dia escrita para o mapa da pessoa. */
export function PersonalDayView({ output }: { output: PersonalDayOutput }) {
  const { sky, reading } = output;
  const facets = [
    ["Amor", reading.love],
    ["Trabalho", reading.work],
    ["Conselho", reading.advice],
  ] as const;
  return (
    <article>
      <h3 className="max-w-2xl text-2xl text-apricot sm:text-3xl">{reading.headline}</h3>
      <p className="mt-2 text-sm text-zinc-400">Lido no seu mapa. {moonLine(sky)}</p>
      <p className="mt-5 max-w-2xl text-xl leading-relaxed text-zinc-50">{reading.overview}</p>
      <dl className="mt-6 max-w-2xl divide-y divide-white/[0.08] border-y border-white/[0.08]">
        {facets.map(([label, text]) => (
          <div key={label} className="grid gap-1 py-3 sm:grid-cols-[7rem_1fr] sm:gap-4">
            <dt className="font-display text-zinc-100">{label}</dt>
            <dd className="leading-relaxed text-zinc-300">{text}</dd>
          </div>
        ))}
      </dl>
      {sky.transits.length > 0 && (
        <p className="mt-4 max-w-2xl text-sm text-zinc-400">
          O céu de hoje no seu mapa: {sky.transits.slice(0, 3).map((t) => `${t.planet} em ${t.aspect} com ${t.pointLabel}`).join("; ")}.
        </p>
      )}
    </article>
  );
}
