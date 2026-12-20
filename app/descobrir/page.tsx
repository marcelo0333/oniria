import type { Metadata } from "next";
import { redirect } from "next/navigation";
import SiteShell, { PageContainer } from "@/components/layout/SiteShell";
import DiscoverQuiz from "@/components/discover/DiscoverQuiz";
import { getCurrentUser } from "@/lib/auth";
import { todayBR } from "@/lib/dates";
import { PLANS } from "@/lib/plans";

export const metadata: Metadata = {
  title: "Descubra seu Sol, Lua e ascendente grátis",
  description: "Responda seis perguntas e veja o seu Sol, a sua Lua e o seu ascendente, calculados com o céu do dia em que você nasceu. Grátis e sem cartão.",
  alternates: { canonical: "/descobrir" },
};

export default async function Page() {
  if (await getCurrentUser()) redirect("/app/boas-vindas");
  return (
    <SiteShell>
      <PageContainer>
        <DiscoverQuiz today={todayBR()} freeFeatures={PLANS.FREE.features.filter((f) => !f.startsWith("Seus Sol"))} />
      </PageContainer>
    </SiteShell>
  );
}
