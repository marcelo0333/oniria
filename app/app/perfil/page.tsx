import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import Card, { SectionTitle } from "@/components/ui/Card";
import ProfileForm from "@/components/app/ProfileForm";
import DeleteAccount from "@/components/app/DeleteAccount";
import { getSign } from "@/lib/mystic/signs";
import { todayBR } from "@/lib/dates";
import Link from "next/link";
import { DREAM_RECALL, DREAM_THEMES, LIFE_FOCUS, LOVE_STATUSES, TREATMENTS, type AboutYou, type Option } from "@/lib/about-you";

export const metadata: Metadata = { title: "Perfil" };

export default async function Page() {
  const user = await requireUser();
  const sign = getSign(user.sunSign);
  return (
    <div className="max-w-2xl space-y-6">
      <header>
        <h1 className="text-5xl">Seu perfil</h1>
        <p className="mt-1 text-zinc-400">{user.email}</p>
        {sign && <p className="mt-2 text-zinc-300">Signo solar: <span className="text-apricot">{sign.glyph}{"\uFE0E"}</span> {sign.name}</p>}
      </header>
      <Card>
        <ProfileForm today={todayBR()} user={{ name: user.name, birthDate: user.birthDate, birthTime: user.birthTime, birthPlace: user.birthPlace, birthLat: user.birthLat, birthLon: user.birthLon, birthTz: user.birthTz, dailyEmail: user.dailyEmail }} />
      </Card>
      <Card>
        <SectionTitle sub="O que você contou na trilha de boas-vindas. As leituras partem daqui.">Sobre você</SectionTitle>
        <AboutYouSummary user={user} />
        <Link href="/app/boas-vindas?passo=voce" className="mt-5 inline-block text-apricot underline underline-offset-4">
          {user.onboardedAt ? "Rever as respostas" : "Responder as perguntas"}
        </Link>
      </Card>
      <Card>
        <SectionTitle sub="Seus direitos pela LGPD">Privacidade e dados</SectionTitle>
        <DeleteAccount />
      </Card>
    </div>
  );
}

/** As respostas da trilha em lista; o que ficou sem resposta aparece como "não respondido". */
function AboutYouSummary({ user }: { user: AboutYou }) {
  const labels = (options: Option[], values: (string | null)[]) => values.map((v) => options.find((o) => o.value === v)?.label).filter(Boolean).join(", ");
  const rows = [
    { label: "Como se identifica", value: labels(TREATMENTS, [user.treatment]) },
    { label: "Nome completo", value: user.fullName ?? "" },
    { label: "Amor", value: labels(LOVE_STATUSES, [user.loveStatus]) },
    { label: "Temas do momento", value: labels(LIFE_FOCUS, user.lifeFocus) },
    { label: "Sonhos", value: labels(DREAM_RECALL, [user.dreamRecall]) },
    { label: "Temas dos sonhos", value: labels(DREAM_THEMES, user.dreamThemes) },
  ];
  return (
    <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-[10rem_1fr]">
      {rows.map((r) => (
        <div key={r.label} className="contents">
          <dt className="text-sm text-zinc-400">{r.label}</dt>
          <dd className={r.value ? "text-zinc-100" : "text-zinc-500"}>{r.value || "não respondido"}</dd>
        </div>
      ))}
    </dl>
  );
}
