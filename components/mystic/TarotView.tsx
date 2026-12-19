import type { TarotOutput } from "@/lib/services/readings";
import TarotCard from "./TarotCard";
import { AfterReveal, RevealSpread } from "./Reveal";

const waiting = (text: string) => <p className="text-zinc-400">{text}</p>;

/**
 * Uma carta ou uma tiragem de tarô. Com `revealId` (o id da leitura), as cartas chegam de costas
 * e cada texto só aparece depois que a pessoa revela a carta.
 */
export default function TarotView({ output, lockedNote, revealId }: { output: TarotOutput; lockedNote?: React.ReactNode; revealId?: string }) {
  const { cards, reading } = output;
  const msg = (i: number) => {
    const { card, reversed } = cards[i];
    return reading?.cards.find((c) => c.name === card.name)?.message ?? (reversed ? card.reversed : card.upright);
  };

  const view = cards.length === 1 ? (
    <div className="grid items-center gap-8 sm:grid-cols-[auto_1fr] sm:gap-12">
      <TarotCard id={cards[0].card.id} name={cards[0].card.name} reversed={cards[0].reversed} size="lg" className="mx-auto" revealIndex={0} />
      <div className="max-w-xl">
        <AfterReveal index={0} fallback={waiting("Revele a carta para ler a mensagem dela.")}>
          <h3 className="text-3xl sm:text-4xl">{cards[0].card.name}{cards[0].reversed && <span className="text-zinc-400">, invertida</span>}</h3>
          <p className="mt-1 italic text-zinc-400">{cards[0].card.keywords.join(", ")}</p>
          <p className="mt-5 text-lg leading-relaxed text-zinc-100">{msg(0)}</p>
          {reading && <p className="mt-4 leading-relaxed text-zinc-300">{reading.overview}</p>}
          {reading && <p className="mt-4 leading-relaxed text-zinc-300"><span className="font-display text-apricot">Conselho:</span> {reading.advice}</p>}
          {!reading && lockedNote && <div className="mt-6">{lockedNote}</div>}
        </AfterReveal>
      </div>
    </div>
  ) : (
    <div className="space-y-10">
      <ol className="grid gap-10 sm:grid-cols-3 sm:gap-6">
        {cards.map(({ card, reversed, position }, i) => (
          <li key={card.id} className="flex flex-col items-center text-center">
            {position && <p className="mb-3 font-display text-lg text-zinc-400">{position}</p>}
            <TarotCard id={card.id} name={card.name} reversed={reversed} delay={200 + i * 350} revealIndex={i} />
            <AfterReveal index={i}>
              <h3 className="mt-5 text-2xl">{card.name}</h3>
              <p className="text-sm italic text-zinc-400">{reversed ? "invertida: " : ""}{card.keywords.join(", ")}</p>
              <p className="mt-3 max-w-xs leading-relaxed text-zinc-300">{msg(i)}</p>
            </AfterReveal>
          </li>
        ))}
      </ol>
      <AfterReveal fallback={waiting("Revele as três cartas para ler a tiragem.")}>
        {!reading && lockedNote}
        {reading && (
          <div className="max-w-2xl">
            <hr className="horizon-rule mb-8" />
            <p className="text-xl leading-relaxed text-zinc-50">{reading.overview}</p>
            <p className="mt-5 leading-relaxed text-zinc-300"><span className="font-display text-apricot">Conselho:</span> {reading.advice}</p>
          </div>
        )}
      </AfterReveal>
    </div>
  );

  return revealId ? <RevealSpread id={revealId} count={cards.length}>{view}</RevealSpread> : view;
}
