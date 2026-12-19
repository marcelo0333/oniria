import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import Card, { SectionTitle } from "@/components/ui/Card";
import ProfileForm from "@/components/app/ProfileForm";
import DeleteAccount from "@/components/app/DeleteAccount";
import { getSign } from "@/lib/mystic/signs";
import { todayBR } from "@/lib/dates";

export const metadata: Metadata = { title: "Perfil" };

export default async function Page({ searchParams }: { searchParams: Promise<{ welcome?: string }> }) {
  const user = await requireUser();
  const { welcome } = await searchParams;
  const sign = getSign(user.sunSign);
  return (
    <div className="max-w-2xl space-y-6">
      <header>
        <h1 className="text-5xl">{welcome ? "Bem-vindo(a) à Oniria" : "Seu perfil"}</h1>
        <p className="mt-1 text-zinc-400">{welcome ? "Complete seus dados de nascimento para destravar o mapa astral e o horóscopo personalizado — ou pule e registre seu primeiro sonho." : user.email}</p>
        {sign && <p className="mt-2 text-zinc-300">Signo solar: <span className="text-apricot">{sign.glyph}{"\uFE0E"}</span> {sign.name}</p>}
      </header>
      <Card>
        <ProfileForm today={todayBR()} user={{ name: user.name, birthDate: user.birthDate, birthTime: user.birthTime, birthPlace: user.birthPlace, birthLat: user.birthLat, birthLon: user.birthLon, birthTz: user.birthTz, dailyEmail: user.dailyEmail }} />
      </Card>
      <Card>
        <SectionTitle sub="Seus direitos pela LGPD">Privacidade e dados</SectionTitle>
        <DeleteAccount />
      </Card>
    </div>
  );
}
