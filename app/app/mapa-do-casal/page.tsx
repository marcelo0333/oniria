import type { Metadata } from "next";
import Link from "next/link";
import type { Partner } from "@prisma/client";
import { requireUser, type CurrentUser } from "@/lib/auth";
import { todayBR } from "@/lib/dates";
import { appUrl } from "@/lib/site";
import { usageSummary } from "@/lib/usage";
import { isPaid } from "@/lib/plans";
import { PRODUCT_BY_ID, formatCents, priceFor } from "@/lib/products";
import { coupleCharts, findCoupleReading, isFilled, listPartners, type CoupleOutput } from "@/lib/services/couple";
import { coupleImagesAction, coupleReadingAction, deletePartnerAction, savePartnerAction } from "@/actions/couple";
import { searchPlaces } from "@/actions/geocode";
import { ButtonLink } from "@/components/ui/Button";
import ActionButton from "@/components/app/ActionButton";
import AutoRefresh from "@/components/app/AutoRefresh";
import UsageMeter from "@/components/app/UsageMeter";
import Paywall from "@/components/sections/Paywall";
import CopyLink from "@/components/share/CopyLink";
import PartnerForm from "@/components/couple/PartnerForm";
import InviteButton from "@/components/couple/InviteButton";
import CoupleScores from "@/components/couple/CoupleScores";
import CoupleReadingView from "@/components/couple/CoupleReadingView";
import CoupleImagesView from "@/components/couple/CoupleImagesView";

export const metadata: Metadata = { title: "Mapa do casal" };

const PAGE = "/app/mapa-do-casal";
const firstName = (name: string | null) => (name ?? "").trim().split(/\s+/)[0];

type Quotas = Awaited<ReturnType<typeof usageSummary>>;

export default async function Page({ searchParams }: { searchParams: Promise<{ p?: string; nova?: string }> }) {
  const user = await requireUser();
  const { p, nova } = await searchParams;

  if (!user.birthDate) {
    return (
      <div className="max-w-xl">
        <h1 className="text-5xl">Mapa do casal</h1>
        <p className="mt-4 text-lg leading-relaxed text-zinc-300">Para cruzar o seu mapa com o de outra pessoa, comece pelos seus dados de nascimento.</p>
        <div className="mt-7"><ButtonLink href="/app/perfil" size="lg">Informar meus dados de nascimento</ButtonLink></div>
      </div>
    );
  }

  const [partners, quotas] = await Promise.all([listPartners(user.id), usageSummary(user)]);
  const selected = nova ? undefined : (partners.find((partner) => partner.id === p) ?? partners[0]);

  return (
    <div className="space-y-16">
      <header className="max-w-2xl">
        <h1 className="text-5xl sm:text-6xl">Mapa do casal</h1>
        <p className="mt-3 text-lg text-zinc-300">Os dois mapas inteiros, cruzados: como os planetas de um conversam com os do outro.</p>
      </header>

      {selected ? <PartnerView user={user} partner={selected} quotas={quotas} /> : <AddPartner />}

      {partners.length > 0 && <PartnerList partners={partners} selectedId={selected?.id} />}
    </div>
  );
}

/** Os dois jeitos de trazer a outra pessoa: convite por link ou preenchendo os dados. */
function AddPartner() {
  return (
    <section className="grid gap-14 lg:grid-cols-[1fr_1.2fr]">
      <div>
        <h2 className="text-3xl">Mandar um convite</h2>
        <p className="mt-3 max-w-md leading-relaxed text-zinc-300">
          A outra pessoa abre o link, preenche a data, a hora e a cidade em que nasceu e autoriza o uso. Ela não precisa criar conta.
        </p>
        <div className="mt-6"><InviteButton /></div>
      </div>
      <div>
        <h2 className="text-3xl">Eu sei os dados</h2>
        <p className="mt-3 mb-6 max-w-md leading-relaxed text-zinc-300">Preencha você mesmo, se a pessoa já te contou.</p>
        <PartnerForm action={savePartnerAction} search={searchPlaces} nameLabel="Nome da pessoa" submitLabel="Ver o mapa do casal" redirectBase={`${PAGE}?p=`} today={todayBR()} />
      </div>
    </section>
  );
}

/** Convite enviado, esperando a pessoa preencher. A página se atualiza sozinha por alguns minutos. */
function PendingInvite({ partner }: { partner: Partner }) {
  const link = `${appUrl()}/casal/${partner.inviteToken}`;
  return (
    <section className="max-w-2xl space-y-5">
      <h2 className="text-3xl">Convite esperando resposta</h2>
      <p className="leading-relaxed text-zinc-300">
        Mande este link para a pessoa. Quando ela preencher os dados, a sinastria de vocês aparece aqui.
      </p>
      <CopyLink link={link} text="Vamos ver o nosso mapa do casal? Preenche aqui:" />
      <AutoRefresh everyMs={10_000} times={30} />
    </section>
  );
}

async function PartnerView({ user, partner, quotas }: { user: CurrentUser; partner: Partner; quotas: Quotas }) {
  if (!isFilled(partner)) return <PendingInvite partner={partner} />;

  const { synastry } = coupleCharts(user, partner);
  const reading = await findCoupleReading(user.id, partner.id);
  const output = reading?.output as unknown as CoupleOutput | undefined;
  const me = firstName(user.name);
  const them = firstName(partner.name);

  return (
    <div className="space-y-16">
      <CoupleScores synastry={synastry} first={me} second={them} />

      <div>
        <hr className="horizon-rule mb-12" />
        {reading && output ? (
          <CoupleReadingView output={output} />
        ) : (
          <UnlockReading user={user} partnerId={partner.id} quota={quotas.find((q) => q.kind === "COUPLE_MAP")!} names={[me, them]} />
        )}
      </div>

      {reading && output && (
        <section>
          <hr className="horizon-rule mb-12" />
          <h2 className="text-3xl">Como a IA imagina vocês</h2>
          <p className="mt-2 mb-8 max-w-2xl text-zinc-400">
            Duas ilustrações criadas a partir do mapa do casal: o futuro de vocês juntos e o filho que o céu de vocês imagina. Simbólicas, sem usar fotos de ninguém.
          </p>
          {output.images ? (
            <CoupleImagesView images={output.images} />
          ) : (
            <UnlockImages user={user} partnerId={partner.id} readingId={reading.id} quota={quotas.find((q) => q.kind === "COUPLE_IMAGES")!} />
          )}
        </section>
      )}
    </div>
  );
}

function UnlockReading({ user, partnerId, quota, names }: { user: CurrentUser; partnerId: string; quota: Quotas[number]; names: [string, string] }) {
  const product = PRODUCT_BY_ID["mapa-do-casal"];
  if (quota.available > 0) {
    return (
      <section className="max-w-xl space-y-5">
        <h2 className="text-3xl">A leitura de {names[0]} e {names[1]}</h2>
        <p className="text-lg leading-relaxed text-zinc-300">O que cada encontro entre os mapas significa: atração, emoções, conversa, o que sustenta a relação e onde ela pede cuidado.</p>
        {isPaid(user) && <UsageMeter label={quota.label} used={quota.used} limit={quota.limit} credits={quota.credits} period={quota.period} />}
        <ActionButton action={coupleReadingAction.bind(null, partnerId)} runAfterPayment="COUPLE_MAP" pendingText="Cruzando os dois mapas, leva até 40 segundos…" size="lg">
          Ler o mapa do casal
        </ActionButton>
      </section>
    );
  }
  return (
    <div className="max-w-2xl">
      <Paywall
        user={user}
        kind="COUPLE_MAP"
        next={`${PAGE}?p=${partnerId}`}
        title={`A leitura de ${names[0]} e ${names[1]}`}
        subtitle={`Atração, emoções, conversa, o que sustenta a relação e onde ela pede cuidado. Só esta leitura: ${formatCents(priceFor(product, user))}.`}
      />
    </div>
  );
}

function UnlockImages({ user, partnerId, readingId, quota }: { user: CurrentUser; partnerId: string; readingId: string; quota: Quotas[number] }) {
  const product = PRODUCT_BY_ID["imagens-do-casal"];
  if (quota.available > 0) {
    return (
      <ActionButton action={coupleImagesAction.bind(null, readingId)} runAfterPayment="COUPLE_IMAGES" pendingText="Imaginando vocês…" size="lg">
        Criar as duas ilustrações
      </ActionButton>
    );
  }
  return (
    <div className="max-w-2xl">
      <Paywall
        user={user}
        kind="COUPLE_IMAGES"
        next={`${PAGE}?p=${partnerId}`}
        title="Veja como a IA imagina vocês"
        subtitle={`As duas ilustrações por ${formatCents(priceFor(product, user))}, pagamento único.`}
      />
    </div>
  );
}

function PartnerList({ partners, selectedId }: { partners: Partner[]; selectedId?: string }) {
  return (
    <section>
      <hr className="horizon-rule mb-8" />
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-4">
        <h2 className="text-2xl">Pessoas</h2>
        <Link href={`${PAGE}?nova=1`} className="text-apricot underline underline-offset-4">Adicionar outra pessoa</Link>
      </div>
      <ul className="divide-y divide-white/[0.08] border-y border-white/[0.08]">
        {partners.map((partner) => (
          <li key={partner.id} className="flex items-center justify-between gap-4 py-3">
            <Link href={`${PAGE}?p=${partner.id}`} aria-current={partner.id === selectedId ? "page" : undefined} className={partner.id === selectedId ? "text-zinc-50" : "text-zinc-300 hover:text-zinc-50"}>
              {isFilled(partner) ? partner.name : "Convite esperando resposta"}
            </Link>
            <form action={deletePartnerAction.bind(null, partner.id)}>
              <button type="submit" className="text-sm text-zinc-400 hover:text-red-300">Apagar</button>
            </form>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-sm text-zinc-500">Apagar remove os dados de nascimento da pessoa. Leituras já feitas continuam com você.</p>
    </section>
  );
}
