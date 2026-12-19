import Link from "next/link";
import { ButtonLink } from "@/components/ui/Button";

/** Abertura do site: a promessa à esquerda e, à direita, um exemplo real do que o Oniria devolve. */
export default function Hero({ loggedIn, moonLabel }: { loggedIn: boolean; moonLabel: string }) {
  return (
    <section className="mx-auto grid max-w-6xl items-center gap-14 px-4 pb-20 pt-16 sm:pt-24 lg:grid-cols-[1.05fr_1fr]">
      <div>
        <h1 className="text-5xl leading-[1.05] sm:text-7xl">Todo sonho é um recado. Conte o seu.</h1>
        <p className="mt-6 max-w-lg text-lg leading-relaxed text-zinc-300">
          O Oniria lê o seu sonho com psicologia, símbolos e a Lua da noite em que você sonhou, e pinta duas imagens dele. O primeiro é por nossa conta.
        </p>
        <div className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-4">
          <ButtonLink href={loggedIn ? "/app/sonhos/novo" : "/cadastro"} size="lg">Contar meu sonho</ButtonLink>
          <Link href="/precos" className="text-zinc-200 underline decoration-zinc-500 underline-offset-4 hover:decoration-apricot">Ver planos</Link>
        </div>
        <p className="mt-5 text-sm text-zinc-400">Grátis e sem cartão. Esta noite: <Link href="/lua" className="text-zinc-200 underline underline-offset-4">{moonLabel}</Link>.</p>
      </div>

      <figure className="surface relative rounded-2xl p-7 sm:p-9">
        <figcaption className="mb-5 text-sm text-zinc-400">Um exemplo de leitura</figcaption>
        <blockquote className="font-display text-2xl leading-snug text-zinc-50">
          “Eu estava numa casa antiga que não conhecia. Cada porta que eu abria dava para o mar.”
        </blockquote>
        <hr className="horizon-rule my-6" />
        <p className="leading-relaxed text-zinc-200">
          Casas costumam falar de quem você é por dentro, e cômodos desconhecidos, de partes suas que ainda não visitou. O mar atrás de cada porta sugere emoções perto da superfície: qualquer escolha agora mexe com o que você sente.
        </p>
        <dl className="mt-6 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[auto_1fr]">
          <dt className="font-display text-apricot">Casa antiga</dt><dd className="text-zinc-300">memória e identidade</dd>
          <dt className="font-display text-apricot">Portas</dt><dd className="text-zinc-300">escolhas que estão diante de você</dd>
          <dt className="font-display text-apricot">Mar</dt><dd className="text-zinc-300">o mundo emocional, vasto e vivo</dd>
        </dl>
      </figure>
    </section>
  );
}
