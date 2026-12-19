import { ButtonLink } from "@/components/ui/Button";

const STEPS = [
  ["Conte o sonho", "Em poucas linhas, o que você viu e o que sentiu."],
  ["O Oniria cruza com o céu", "O relato encontra a Lua daquela noite e o seu mapa."],
  ["Leia e guarde", "Interpretação, símbolos e duas imagens do sonho, salvos no seu diário."],
];

const EXAMPLE_SYMBOLS = [
  ["Casa antiga", "memória e identidade"],
  ["Portas", "escolhas que estão diante de você"],
  ["Mar", "o mundo emocional, vasto e vivo"],
];

/** Sonhos, o coração do Oniria: um exemplo real de leitura e os três passos. */
export default function DreamSpotlight({ loggedIn }: { loggedIn: boolean }) {
  return (
    <section className="mx-auto grid max-w-6xl gap-14 px-4 lg:grid-cols-[1fr_1fr]" aria-labelledby="sonhos">
      <div>
        <h2 id="sonhos" className="text-5xl sm:text-6xl">Sonhou esta noite?</h2>
        <p className="mt-5 max-w-lg text-lg leading-relaxed text-zinc-300">
          Conte enquanto ainda lembra. O Oniria lê o sonho com psicologia, símbolos e a Lua da noite em que você sonhou, e pinta duas imagens dele.
        </p>
        <ol className="mt-8 space-y-5">
          {STEPS.map(([title, text], index) => (
            <li key={title} className="flex gap-4">
              <span className="font-display text-3xl leading-none text-apricot" aria-hidden>{index + 1}</span>
              <div>
                <h3 className="text-xl">{title}</h3>
                <p className="mt-1 text-zinc-400">{text}</p>
              </div>
            </li>
          ))}
        </ol>
        <div className="mt-9">
          <ButtonLink href={loggedIn ? "/app/sonhos/novo" : "/cadastro"} size="lg">Contar meu sonho</ButtonLink>
          <p className="mt-3 text-sm text-zinc-400">O primeiro sonho é grátis e não pede cartão.</p>
        </div>
      </div>

      <figure className="surface rounded-2xl p-7 sm:p-9">
        <figcaption className="mb-5 text-sm text-zinc-400">Um exemplo de leitura</figcaption>
        <blockquote className="font-display text-2xl leading-snug text-zinc-50">
          “Eu estava numa casa antiga que não conhecia. Cada porta que eu abria dava para o mar.”
        </blockquote>
        <hr className="horizon-rule my-6" />
        <p className="leading-relaxed text-zinc-200">
          Casas costumam falar de quem você é por dentro, e cômodos desconhecidos, de partes suas que ainda não visitou. O mar atrás de cada porta sugere emoções perto da superfície: qualquer escolha agora mexe com o que você sente.
        </p>
        <dl className="mt-6 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[auto_1fr]">
          {EXAMPLE_SYMBOLS.map(([symbol, meaning]) => (
            <div key={symbol} className="contents">
              <dt className="font-display text-apricot">{symbol}</dt>
              <dd className="text-zinc-300">{meaning}</dd>
            </div>
          ))}
        </dl>
      </figure>
    </section>
  );
}
