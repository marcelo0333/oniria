import { ButtonLink } from "@/components/ui/Button";
import type { CurrentUser } from "@/lib/auth";
import { computeNatalChart } from "@/lib/mystic/astro";
import { eventsByMonth, MONTHS_LONG, yearSky, type MonthEvent } from "@/lib/mystic/transits";
import { FORECAST_YEAR } from "@/lib/mystic/year";
import { PRODUCT_BY_ID, formatCents, priceFor } from "@/lib/products";

/** Mapa de exemplo, só para a vitrine. Os eventos mostrados são calculados de verdade para ele. */
const EXAMPLE_BIRTH = { date: "1992-05-14", time: "08:30", latitude: -23.55, longitude: -46.63, timeZone: "America/Sao_Paulo" };
const EXAMPLE_LABEL = "quem nasceu em 14 de maio de 1992, às 8h30, em São Paulo";

/** Calculado uma vez por processo: o céu do ano não muda entre visitas. */
let exampleMonths: { month: string; events: MonthEvent[] }[] | null = null;

function exampleTimeline() {
  if (exampleMonths) return exampleMonths;
  const months = eventsByMonth(yearSky(computeNatalChart(EXAMPLE_BIRTH), FORECAST_YEAR));

  // Um trânsito longo aparece em vários meses seguidos; para o exemplo, mostramos só o que começa em cada mês.
  const newInMonth = months.map((events, index) => {
    const previous = new Set((months[index - 1] ?? []).map((e) => e.text));
    return events.filter((e) => e.tone !== "retro" && !previous.has(e.text));
  });

  // os três meses com mais novidades, em ordem de calendário
  const chosen = newInMonth
    .map((events, index) => ({ index, count: events.length }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 3)
    .map((m) => m.index)
    .sort((a, b) => a - b);

  exampleMonths = chosen.map((index) => ({ month: MONTHS_LONG[index], events: newInMonth[index].slice(0, 3) }));
  return exampleMonths;
}

export default function YearSpotlight({ user }: { user: CurrentUser | null }) {
  const product = PRODUCT_BY_ID["seu-ano"];
  const timeline = exampleTimeline();

  return (
    <section className="mx-auto grid max-w-6xl gap-14 px-4 lg:grid-cols-[1fr_1fr]" aria-labelledby="seu-ano">
      <div>
        <h2 id="seu-ano" className="text-5xl sm:text-6xl">Seu {FORECAST_YEAR}</h2>
        <p className="mt-5 max-w-lg text-lg leading-relaxed text-zinc-300">
          Não é o horóscopo do seu signo. É o céu de {FORECAST_YEAR} calculado sobre o seu mapa: quando Júpiter abre portas, quando Saturno cobra, onde caem os eclipses.
        </p>
        <p className="mt-4 max-w-lg leading-relaxed text-zinc-400">
          A leitura traz o tema e a palavra do ano, os doze meses interpretados e os melhores meses para o amor e para a carreira.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
          <ButtonLink href={user ? "/app/seu-ano" : "/seu-ano"} size="lg">Ver o meu céu de {FORECAST_YEAR}</ButtonLink>
          <span className="text-zinc-400">Prévia grátis. Leitura completa: {formatCents(priceFor(product, user))}</span>
        </div>
      </div>

      <figure>
        <figcaption className="mb-6 text-zinc-400">Um exemplo: o {FORECAST_YEAR} de {EXAMPLE_LABEL}</figcaption>
        <ol className="ml-1.5 space-y-8 border-l border-apricot/30 pl-6">
          {timeline.map(({ month, events }) => (
            <li key={month} className="relative">
              <span className="absolute top-2.5 -left-[1.95rem] h-3 w-3 rounded-full bg-apricot ring-4 ring-sky" aria-hidden />
              <p className="font-display text-2xl text-zinc-50">{month}</p>
              <ul className="mt-2 space-y-1">
                {events.map((event) => (
                  <li key={event.text} className="text-zinc-300">{event.text}</li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </figure>
    </section>
  );
}
