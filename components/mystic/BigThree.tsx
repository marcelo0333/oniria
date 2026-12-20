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

/**
 * Só os três signos, sem os textos (a revelação no meio do questionário e o topo do mapa astral).
 * Quem decide o formato é a largura do espaço, não a da tela (@container): estreito, um signo por linha;
 * largo, três colunas, com a letra do tamanho em que "Capricórnio", o nome mais comprido, ainda cabe.
 */
export function BigThreeRow({ sun, moon, ascendant, className = "" }: Omit<Props, "lock"> & { className?: string }) {
  const rows = [
    { label: "Sol", hint: "quem você é", sign: sun },
    { label: "Lua", hint: "o que sente", sign: moon },
    { label: "Ascendente", hint: "como te veem", sign: ascendant },
  ];
  return (
    <div className="@container">
      <dl className={`divide-y divide-white/[0.08] border-y border-white/[0.08] @lg:grid @lg:grid-cols-3 @lg:divide-x @lg:divide-y-0 ${className}`}>
        {rows.map((r) => (
          <div key={r.label} className="flex items-center justify-between gap-4 py-2 @lg:block @lg:px-5 @lg:py-5 @lg:first:pl-0">
            <dt className="text-zinc-300">
              {r.label}
              <span className="hidden text-sm text-zinc-400 @lg:block">{r.hint}</span>
            </dt>
            <dd className="flex items-center gap-3 font-display text-xl @xs:text-2xl @lg:mt-3 @lg:flex-col @lg:items-start @lg:gap-1 @2xl:text-3xl">
              {r.sign ? (
                <>
                  <span className="order-last leading-none text-apricot @lg:order-none @lg:text-3xl" aria-hidden>{T(r.sign.glyph)}</span>
                  <span className="text-zinc-50">{r.sign.name}</span>
                </>
              ) : (
                <span className="font-sans text-base text-zinc-400">sem a hora de nascimento</span>
              )}
            </dd>
          </div>
        ))}
      </dl>
    </div>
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
