import type { Metadata } from "next";
import { Lock } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { usageSummary } from "@/lib/usage";
import { isPaid } from "@/lib/plans";
import { FormComponent } from "@/components/ui/FormComponent";
import UsageMeter from "@/components/app/UsageMeter";
import { moonInfo } from "@/lib/mystic/astro";
import { moonMood } from "@/components/mystic/moon-mood";

export const metadata: Metadata = { title: "Novo sonho" };

export default async function Page() {
  const user = await requireUser();
  const dream = (await usageSummary(user)).find((u) => u.kind === "DREAM")!;
  const moon = moonInfo(new Date());
  return (
    <div className="max-w-2xl space-y-8">
      <header>
        <h1 className="text-5xl">Conte o seu sonho</h1>
        <p className="mt-3 text-lg text-zinc-300">Escreva do jeito que lembrar, mesmo em pedaços. Quanto mais detalhes, mais rica a leitura.</p>
        <p className="mt-2 text-zinc-400">Hoje: {moon.phaseName} em {moon.signName}. {moonMood(moon.phaseName)}.</p>
      </header>
      {isPaid(user) ? (
        <UsageMeter label={dream.label} used={dream.used} limit={dream.limit} credits={dream.credits} period={dream.period} />
      ) : dream.available > 0 ? (
        <p className="text-zinc-200">{dream.credits > 0 ? `Você tem ${dream.available} interpretação(ões) disponível(is).` : "A sua primeira interpretação é por nossa conta."}</p>
      ) : (
        <p className="flex items-start gap-2 text-zinc-300">
          <Lock className="mt-1 h-4 w-4 shrink-0 text-apricot" aria-hidden />
          <span>Conte o sonho normalmente: ele fica salvo no seu diário, e a interpretação é liberada com o plano Místico ou como consulta avulsa.</span>
        </p>
      )}
      <FormComponent />
    </div>
  );
}
