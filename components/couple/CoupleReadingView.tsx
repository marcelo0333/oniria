import type { CoupleOutput } from "@/lib/services/couple";

const SECTIONS: [keyof CoupleOutput["reading"], string][] = [
  ["attraction", "Atração e desejo"],
  ["emotions", "Emoções"],
  ["communication", "Conversa"],
  ["future", "O que sustenta a relação"],
  ["challenges", "Onde pede cuidado"],
];

/** Leitura completa do casal (paga). */
export default function CoupleReadingView({ output }: { output: CoupleOutput }) {
  const { reading } = output;
  return (
    <article className="space-y-12">
      <section>
        <h2 className="max-w-3xl text-4xl text-apricot sm:text-5xl">{reading.title}</h2>
        <p className="mt-8 max-w-2xl whitespace-pre-line text-xl leading-relaxed text-zinc-50">{reading.overview}</p>
      </section>

      <div className="grid gap-x-12 gap-y-10 md:grid-cols-2">
        {SECTIONS.map(([key, title]) => (
          <section key={key}>
            <h3 className="mb-2 text-2xl">{title}</h3>
            <p className="leading-relaxed text-zinc-300">{reading[key]}</p>
          </section>
        ))}
      </div>

      <section className="max-w-2xl">
        <h3 className="mb-2 text-2xl">Conselho para vocês</h3>
        <p className="font-display text-xl leading-relaxed text-zinc-50">{reading.advice}</p>
      </section>
    </article>
  );
}
