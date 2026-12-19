import type { TarotOutput } from "@/lib/services/readings";
import TarotCard from "./TarotCard";

export default function TarotView({ output, lockedNote }: { output: TarotOutput; lockedNote?: React.ReactNode }) {
  const { cards, reading } = output;
  const msg = (i: number) => {
    const { card, reversed } = cards[i];
    return reading?.cards.find((c) => c.name === card.name)?.message ?? (reversed ? card.reversed : card.upright);
  };

  if (cards.length === 1) {
    const { card, reversed } = cards[0];
    return (
      <div className="grid items-center gap-8 sm:grid-cols-[auto_1fr] sm:gap-12">
        <TarotCard id={card.id} name={card.name} reversed={reversed} size="lg" className="mx-auto" />
        <div className="max-w-xl">
          <h3 className="text-3xl sm:text-4xl">{card.name}{reversed && <span className="text-zinc-400">, invertida</span>}</h3>
          <p className="mt-1 italic text-zinc-400">{card.keywords.join(", ")}</p>
          <p className="mt-5 text-lg leading-relaxed text-zinc-100">{msg(0)}</p>
          {reading && <p className="mt-4 leading-relaxed text-zinc-300">{reading.overview}</p>}
          {reading && <p className="mt-4 leading-relaxed text-zinc-300"><span className="font-display text-apricot">Conselho:</span> {reading.advice}</p>}
          {!reading && lockedNote && <div className="mt-6">{lockedNote}</div>}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-10">
      <ol className="grid gap-10 sm:grid-cols-3 sm:gap-6">
        {cards.map(({ card, reversed, position }, i) => (
          <li key={card.id} className="flex flex-col items-center text-center">
            {position && <p className="mb-3 font-display text-lg text-zinc-400">{position}</p>}
            <TarotCard id={card.id} name={card.name} reversed={reversed} delay={200 + i * 350} />
            <h3 className="mt-5 text-2xl">{card.name}</h3>
            <p className="text-sm italic text-zinc-400">{reversed ? "invertida: " : ""}{card.keywords.join(", ")}</p>
            <p className="mt-3 max-w-xs leading-relaxed text-zinc-300">{msg(i)}</p>
          </li>
        ))}
      </ol>
      {!reading && lockedNote}
      {reading && (
        <div className="max-w-2xl">
          <hr className="horizon-rule mb-8" />
          <p className="text-xl leading-relaxed text-zinc-50">{reading.overview}</p>
          <p className="mt-5 leading-relaxed text-zinc-300"><span className="font-display text-apricot">Conselho:</span> {reading.advice}</p>
        </div>
      )}
    </div>
  );
}
