import type { Metadata } from "next";
import { notFound } from "next/navigation";
import SiteShell, { PageContainer } from "@/components/layout/SiteShell";
import DreamComponent from "@/components/ui/DreamComponent";
import { ButtonLink } from "@/components/ui/Button";
import { prisma } from "@/lib/prisma";
import { signedImageUrl } from "@/lib/image-url";
import { formatDateBR } from "@/lib/dates";

async function getShared(token: string) {
  if (!/^[A-Za-z0-9_-]{8,32}$/.test(token)) return null;
  const d = await prisma.dream.findUnique({ where: { shareToken: token }, select: { title: true, interpretation: true, keySymbolism: true, warnings: true, luckNumbers: true, moonPhase: true, astroContext: true, imagePromptLiteral: true, imagePromptAbstract: true, createdAt: true } });
  return d?.interpretation ? { ...d, interpretation: d.interpretation, keySymbolism: d.keySymbolism ?? "" } : null;
}

export async function generateMetadata({ params }: { params: Promise<{ token: string }> }): Promise<Metadata> {
  const dream = await getShared((await params).token);
  if (!dream) return { robots: { index: false } };
  const description = dream.interpretation.slice(0, 155).trim() + "…";
  return { title: dream.title, description, robots: { index: false, follow: true }, openGraph: { title: `${dream.title} — meu sonho na Oniria`, description, type: "article" } };
}

export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const dream = await getShared((await params).token);
  if (!dream) notFound();
  const images = [
    dream.imagePromptLiteral && { src: signedImageUrl(dream.imagePromptLiteral, "scene"), title: "A cena do sonho" },
    dream.imagePromptAbstract && { src: signedImageUrl(dream.imagePromptAbstract, "emotion"), title: "A emoção do sonho" },
  ].filter((x): x is { src: string; title: string } => !!x);
  return (
    <SiteShell>
      <PageContainer narrow>
        <p className="mb-6 text-zinc-400">Um sonho compartilhado em {formatDateBR(dream.createdAt, { dateStyle: "long" })}</p>
        <DreamComponent dream={{ ...dream, luckNumbers: null, images }} />
        <section className="mt-16">
          <hr className="horizon-rule mb-8" />
          <h2 className="text-3xl">E o seu sonho, o que quis dizer?</h2>
          <p className="mt-2 max-w-md text-zinc-300">Conte o que sonhou e receba uma leitura feita para você, com imagens e a Lua daquela noite. O primeiro é grátis.</p>
          <div className="mt-6"><ButtonLink href="/cadastro">Contar meu sonho</ButtonLink></div>
        </section>
      </PageContainer>
    </SiteShell>
  );
}
