import type { Metadata } from "next";
import SiteShell, { PageContainer } from "@/components/layout/SiteShell";
import { ButtonLink } from "@/components/ui/Button";
import { getCurrentUser } from "@/lib/auth";
import { FORECAST_YEAR } from "@/lib/mystic/year";
import { PRODUCT_BY_ID, formatCents, priceFor } from "@/lib/products";

const Y = FORECAST_YEAR;

export const metadata: Metadata = {
  title: `Previsões ${Y} para o seu mapa astral, mês a mês`,
  description: `O céu de ${Y} cruzado com o seu mapa: trânsitos de Júpiter e Saturno, eclipses, melhores meses para amor e carreira e a sua palavra do ano. Pix ou cartão.`,
  alternates: { canonical: "/seu-ano" },
};

const STEPS = [
  ["Grátis", `Calculamos o seu céu de ${Y}: os trânsitos dos planetas lentos sobre os seus planetas, os eclipses e o seu ano pessoal.`],
  ["A leitura", "O tema e a palavra do ano, os 12 meses interpretados, amor, carreira, dinheiro e energia."],
  ["Para guardar", "Os melhores meses para o amor e para a carreira, os meses de ir com calma e o conselho do ano."],
];

export default async function Page() {
  const user = await getCurrentUser();
  const product = PRODUCT_BY_ID["seu-ano"];
  const href = user ? "/app/seu-ano" : `/cadastro?next=${encodeURIComponent("/app/seu-ano")}`;
  return (
    <SiteShell>
      <PageContainer>
        <header className="max-w-2xl">
          <p className="text-zinc-400">Previsões personalizadas</p>
          <h1 className="mt-1 text-5xl sm:text-7xl">Seu {Y}</h1>
          <p className="mt-5 text-xl leading-relaxed text-zinc-200">Não é o horóscopo do seu signo: é o céu de {Y} calculado sobre o seu mapa, com a sua data, hora e cidade de nascimento.</p>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <ButtonLink href={href} size="lg">Ver o meu céu de {Y}</ButtonLink>
            <span className="text-zinc-400">A prévia é grátis. Leitura completa: {formatCents(priceFor(product, user))}, no Pix.</span>
          </div>
        </header>
        <ol className="mt-20 grid max-w-5xl gap-10 sm:grid-cols-3">
          {STEPS.map(([t, d], i) => (
            <li key={t} className="border-t border-white/10 pt-4">
              <p className="font-display text-lg text-apricot">{i + 1}. {t}</p>
              <p className="mt-2 leading-relaxed text-zinc-300">{d}</p>
            </li>
          ))}
        </ol>
      </PageContainer>
    </SiteShell>
  );
}
