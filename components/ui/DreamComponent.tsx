import { Lock } from "lucide-react";
import DreamImage from "@/components/dream/DreamImage";

export type DreamView = {
  title: string;
  interpretation: string;
  keySymbolism: string;
  warnings?: string | null;
  luckNumbers?: string | null;
  moonPhase?: string | null;
  astroContext?: string | null;
  images: { src: string; title: string }[];
  /** imagem existente mas não incluída no plano (vira gatilho de upgrade) */
  lockedImage?: string;
  /** linha de contexto acima do título, ex.: "8 de dezembro de 2026. Sonho comum, com sensação de calma." */
  when?: string;
};

const split = (text: string) => text.split(/\n+/).map((p) => p.trim()).filter(Boolean);

/** "Farol: orientação. Mar escuro: o inconsciente." → [{term, meaning}] (null se o texto não tiver esse formato) */
function parseSymbols(text: string): { term: string; meaning: string }[] | null {
  let parts = split(text);
  if (parts.length === 1) parts = parts[0].split(/(?<=[.;])\s+(?=[A-ZÀ-Ú][^:.;]{1,40}:)/);
  const items = parts.map((p) => p.replace(/^[-•*\d.)\s]+/, "").match(/^([^:]{2,40}):\s*(.+)$/)).filter((m): m is RegExpMatchArray => !!m);
  if (items.length < 2 || items.length !== parts.length) return null;
  return items.map((m) => ({ term: m[1].replace(/\*+/g, "").trim(), meaning: m[2].trim() }));
}

export default function DreamComponent({ dream }: { dream: DreamView }) {
  const paragraphs = split(dream.interpretation);
  const symbols = parseSymbols(dream.keySymbolism);
  const numbers = dream.luckNumbers?.split(/[^\d]+/).filter(Boolean) ?? [];

  return (
    <article className="flex flex-col gap-12">
      <header>
        {dream.when && <p className="text-zinc-400">{dream.when}</p>}
        <h1 className="mt-2 text-5xl leading-[1.05] sm:text-6xl">{dream.title}</h1>
        {dream.moonPhase && <p className="mt-4 text-lg text-zinc-300">Sonhado sob a {dream.moonPhase}.</p>}
      </header>

      {dream.images.length > 0 && (
        <div className={`grid gap-6 ${dream.images.length > 1 || dream.lockedImage ? "sm:grid-cols-2" : "max-w-md"}`}>
          {dream.images.map((img) => <DreamImage key={img.title} {...img} />)}
          {dream.lockedImage && (
            <a href="/precos" className="group flex flex-col">
              <span className="relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-[radial-gradient(circle_at_50%_90%,rgba(240,180,138,0.25),transparent_60%),linear-gradient(180deg,#1a2042,#3a3358)]">
                <span className="flex max-w-[16rem] flex-col items-center text-center text-zinc-200"><Lock className="mb-3 h-5 w-5 text-apricot" aria-hidden />A imagem da emoção do seu sonho faz parte do plano Místico.<span className="mt-3 text-apricot underline underline-offset-4">Desbloquear</span></span>
              </span>
              <span className="mt-3 text-sm text-zinc-400">{dream.lockedImage}</span>
            </a>
          )}
        </div>
      )}

      <section className="max-w-2xl">
        {paragraphs.map((p, i) => (
          <p key={i} className={i === 0 ? "drop-cap mb-6 text-xl leading-relaxed text-zinc-50 sm:text-[1.375rem]" : "mb-5 text-lg leading-[1.75] text-zinc-200 last:mb-0"}>{p}</p>
        ))}
      </section>

      <section className="max-w-2xl">
        <hr className="horizon-rule mb-8" />
        <h2 className="mb-5 text-3xl">O que cada símbolo diz</h2>
        {symbols ? (
          <dl className="divide-y divide-white/[0.08]">
            {symbols.map((s) => (
              <div key={s.term} className="grid gap-1 py-4 sm:grid-cols-[10rem_1fr] sm:gap-6">
                <dt className="font-display text-xl text-apricot">{s.term}</dt>
                <dd className="leading-relaxed text-zinc-300 first-letter:uppercase">{s.meaning}</dd>
              </div>
            ))}
          </dl>
        ) : (
          split(dream.keySymbolism).map((p, i) => <p key={i} className="mb-3 leading-relaxed text-zinc-300 last:mb-0">{p}</p>)
        )}
      </section>

      {(dream.astroContext || dream.warnings) && (
        <section className="grid max-w-3xl gap-10 sm:grid-cols-2">
          {dream.astroContext && (
            <div>
              <h2 className="mb-3 text-2xl">A Lua desta noite</h2>
              {split(dream.astroContext).map((p, i) => <p key={i} className="mb-2 leading-relaxed text-zinc-300">{p}</p>)}
            </div>
          )}
          {dream.warnings && (
            <div>
              <h2 className="mb-3 text-2xl">Com carinho, atenção a</h2>
              {split(dream.warnings).map((p, i) => <p key={i} className="mb-2 leading-relaxed text-zinc-300">{p}</p>)}
            </div>
          )}
        </section>
      )}

      {numbers.length > 0 && (
        <section className="max-w-2xl">
          <p className="font-display text-xl text-zinc-100">Números do sonho: <span className="text-apricot">{numbers.join(", ")}</span></p>
          <p className="mt-1 text-sm text-zinc-400">Calculados a partir do seu relato, só por diversão. Não são previsão nem palpite para apostas.</p>
        </section>
      )}
    </article>
  );
}
