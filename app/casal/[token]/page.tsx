import type { Metadata } from "next";
import { notFound } from "next/navigation";
import SiteShell, { PageContainer } from "@/components/layout/SiteShell";
import PartnerForm from "@/components/couple/PartnerForm";
import { openInvite } from "@/lib/services/couple";
import { fillInviteAction, searchPlacesForInvite } from "@/actions/couple";
import { todayBR } from "@/lib/dates";
import { ButtonLink } from "@/components/ui/Button";

export const metadata: Metadata = {
  title: "Convite para o mapa do casal",
  robots: { index: false, follow: false },
};

/** Página do convite: a outra pessoa preenche os próprios dados de nascimento, sem criar conta. */
export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const invite = await openInvite(token);
  if (!invite) notFound();
  const inviter = invite.user.name.trim().split(/\s+/)[0];

  return (
    <SiteShell>
      <PageContainer>
        <header className="max-w-2xl">
          <h1 className="text-5xl sm:text-6xl">{inviter} quer ver o mapa de vocês dois</h1>
          <p className="mt-5 text-lg leading-relaxed text-zinc-300">
            O Oniria cruza o mapa astral de {inviter} com o seu para mostrar a atração, as emoções e a conversa entre vocês. Para isso, precisamos da sua data, hora e cidade de nascimento.
          </p>
        </header>
        <div className="mt-12">
          <InviteForm token={token} inviter={inviter} />
        </div>
      </PageContainer>
    </SiteShell>
  );
}

function InviteForm({ token, inviter }: { token: string; inviter: string }) {
  return (
    <PartnerForm
      action={fillInviteAction.bind(null, token)}
      search={searchPlacesForInvite.bind(null, token)}
      askConsent
      nameLabel="Seu nome"
      submitLabel={`Enviar para ${inviter}`}
      today={todayBR()}
      sentMessage={<Sent inviter={inviter} />}
    />
  );
}

function Sent({ inviter }: { inviter: string }) {
  return (
    <div className="max-w-xl">
      <h2 className="text-4xl">Pronto, {inviter} já pode ver o mapa de vocês</h2>
      <p className="mt-4 text-lg leading-relaxed text-zinc-300">
        Quer ver o seu lado também? Com uma conta grátis você vê o seu mapa astral, tira a carta do dia e interpreta o seu primeiro sonho.
      </p>
      <div className="mt-7"><ButtonLink href="/cadastro" size="lg">Criar minha conta grátis</ButtonLink></div>
    </div>
  );
}
