import type { Dream } from "@prisma/client";
import DreamComponent from "./DreamComponent";
import DreamClient from "./DreamClient";
import { signedImageUrl } from "@/lib/image-url";
import { env } from "@/lib/env";
import { formatDateBR } from "@/lib/dates";
import { effectivePlan, isPaid, PLANS } from "@/lib/plans";
import UpgradeBanner from "@/components/sections/UpgradeBanner";
import ShareButton from "@/components/share/ShareButton";
import type { CurrentUser } from "@/lib/auth";
import { emotionLabel, typeLabel } from "@/lib/constants";
import Paywall from "@/components/sections/Paywall";
import { UnlockDreamButton } from "@/components/app/ReadingForms";

/** Página de detalhe de um sonho (diário): resultado + ações. */
const LOCKED_PREVIEW = (
  <div className="space-y-6">
    <div className="mx-auto h-48 w-48 rounded-xl bg-[linear-gradient(180deg,#1a2042,#3a3358)]" />
    <div className="space-y-2">{[1, 2, 3, 4, 5].map((i) => <div key={i} className="h-3 rounded bg-zinc-500/50" style={{ width: `${95 - i * 7}%` }} />)}</div>
    <p className="text-zinc-300">Seu sonho fala de uma travessia interior. Os símbolos indicam que algo que estava guardado está pronto para vir à tona, e a Lua desta noite…</p>
    <div className="space-y-2">{[1, 2, 3].map((i) => <div key={i} className="h-3 rounded bg-zinc-500/50" style={{ width: `${90 - i * 10}%` }} />)}</div>
  </div>
);

/** Sonho salvo sem interpretação: mostra o relato e o paywall (ou o botão de usar a cota/crédito). */
function LockedDream({ dream, user, available }: { dream: Dream; user: CurrentUser; available: boolean }) {
  return (
    <div className="max-w-2xl space-y-8">
      <header>
        <p className="text-zinc-400">{formatDateBR(dream.createdAt, { dateStyle: "long", timeStyle: "short" })}{dream.moonPhase ? `, sob a ${dream.moonPhase}` : ""}</p>
        <h1 className="mt-2 text-5xl">Seu sonho está guardado</h1>
      </header>
      <section><h2 className="mb-2 text-2xl">O que você contou</h2><p className="whitespace-pre-wrap leading-relaxed text-zinc-300">{dream.description}</p></section>
      {available ? (
        <div>
          <p className="mb-4 text-lg text-zinc-200">Você tem interpretações disponíveis. Descubra agora o que este sonho quer dizer.</p>
          <UnlockDreamButton dreamId={dream.id} />
        </div>
      ) : (
        <Paywall user={user} kind="DREAM" next={`/app/sonhos/${dream.id}`} title="A interpretação do seu sonho está pronta para ser revelada" subtitle="Significado, símbolos, a Lua desta noite e 2 imagens geradas a partir do seu sonho." preview={LOCKED_PREVIEW} />
      )}
    </div>
  );
}

export default function DreamPage({ dream, user, available = false }: { dream: Dream; user: CurrentUser; available?: boolean }) {
  if (!dream.interpretation) return <LockedDream dream={dream} user={user} available={available} />;
  const maxImages = PLANS[effectivePlan(user)].limits.imagesPerDream;
  const all = [
    dream.imagePromptLiteral && { src: signedImageUrl(dream.imagePromptLiteral, "scene"), title: "A cena" },
    dream.imagePromptAbstract && { src: signedImageUrl(dream.imagePromptAbstract, "emotion"), title: "A emoção" },
  ].filter((x): x is { src: string; title: string } => !!x);
  const images = all.slice(0, maxImages);
  const lockedImage = all.length > maxImages ? all[maxImages].title : undefined;

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-center gap-2">
          <ShareButton kind="dream" params={{ id: dream.id }} user={user} label="Postar nas redes" variant="primary" />
          <DreamClient dreamId={dream.id} title={dream.title} isFavorite={dream.isFavorite} shareToken={dream.shareToken} appUrl={env.appUrl} />
      </div>
      <DreamComponent dream={{ ...dream, interpretation: dream.interpretation, keySymbolism: dream.keySymbolism ?? "", images, lockedImage, when: `${formatDateBR(dream.createdAt, { dateStyle: "long" })}. Sonho ${typeLabel(dream.type).toLowerCase()}, com sensação de ${emotionLabel(dream.emotion).toLowerCase()}.` }} />
      {!isPaid(user) && <UpgradeBanner user={user} headline="Gostou? Interprete todos os seus sonhos com o plano Místico" />}
      <details className="max-w-2xl border-t border-white/[0.08] pt-4 text-zinc-400">
        <summary className="cursor-pointer text-zinc-200">Ler o que você contou</summary>
        <p className="mt-3 whitespace-pre-wrap leading-relaxed">{dream.description}</p>
      </details>
    </div>
  );
}
