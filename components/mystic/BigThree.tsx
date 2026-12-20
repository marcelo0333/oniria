import type { ReactNode } from "react";
import type { Sign } from "@/lib/mystic/signs";

const T = (glyph: string) => glyph + "︎"; // força o glifo de texto (sem emoji colorido)

type Props = {
  sun: Sign;
  moon: Sign;
  ascendant: Sign | null;
  /**
   * Quando vem, a Lua e o ascendente aparecem desfocados, com isto por cima
   * (no questionário: o convite para criar a conta e ler o resto).
   */
  lock?: ReactNode;
};

/** Sol, Lua e ascendente, com o que cada um diz. Os textos vêm do catálogo de signos, sem IA. */
export default function BigThree({ sun, moon, ascendant, lock }: Props) {
  const hidden = (
    <>
      <Reading title={`Lua em ${moon.name}`} source="Como você sente">
        Por dentro, você funciona no ritmo de {moon.name}: {moon.keywords.join(", ")}. {moon.love}
      </Reading>
      {ascendant ? (
        <Reading title={`Ascendente em ${ascendant.name}`} source="Como você chega">
          É a primeira impressão que você deixa, antes de as pessoas te conhecerem. {ascendant.description}
        </Reading>
      ) : (
        <Reading title="Ascendente" source="Como você chega">
          Com a hora e a cidade de nascimento, o seu ascendente entra aqui: o jeito como você chega e como as pessoas te veem de primeira.
        </Reading>
      )}
    </>
  );

  return (
    <div>
      <BigThreeRow sun={sun} moon={moon} ascendant={ascendant} />

      <div className="mt-10 space-y-8">
        <Reading title={`Sol em ${sun.name}`} source="Sua essência">
          {sun.description} No melhor dia: {sun.strengths.join(", ").toLowerCase()}.
        </Reading>

        {lock ? (
          <div className="relative">
            <div className="pointer-events-none space-y-8 blur-[6px] select-none" aria-hidden>{hidden}</div>
            <div className="absolute inset-0 flex items-center justify-center">{lock}</div>
          </div>
        ) : (
          hidden
        )}
      </div>
    </div>
  );
}

/** Só a linha com os três signos, para quando os textos não cabem (a revelação no meio do questionário). */
export function BigThreeRow({ sun, moon, ascendant, className = "" }: Omit<Props, "lock"> & { className?: string }) {
  const rows = [
    { label: "Sol", hint: "quem você é", sign: sun },
    { label: "Lua", hint: "o que sente", sign: moon },
    { label: "Ascendente", hint: "como te veem", sign: ascendant },
  ];
  return (
    <dl className={`grid grid-cols-3 divide-x divide-white/[0.08] border-y border-white/[0.08] ${className}`}>
      {rows.map((r) => (
        <div key={r.label} className="px-3 py-5 first:pl-0 sm:px-6">
          <dt className="text-sm text-zinc-400 sm:text-base">
            {r.label}
            <span className="hidden sm:inline">, {r.hint}</span>
          </dt>
          <dd className="mt-1 flex flex-col">
            {r.sign ? (
              <>
                <span className="font-display text-2xl leading-none text-apricot sm:text-3xl" aria-hidden>{T(r.sign.glyph)}</span>
                <span className="mt-1 font-display text-2xl text-zinc-50 sm:text-4xl">{r.sign.name}</span>
              </>
            ) : (
              <span className="text-zinc-400">sem a hora</span>
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function Reading({ title, source, children }: { title: string; source: string; children: ReactNode }) {
  return (
    <section className="max-w-2xl">
      <p className="text-sm text-apricot">{source}</p>
      <h3 className="mt-1 text-2xl sm:text-3xl">{title}</h3>
      <p className="mt-2 leading-relaxed text-zinc-300">{children}</p>
    </section>
  );
}
