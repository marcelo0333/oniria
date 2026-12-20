import { Check, Lock } from "lucide-react";
import { PLANS, formatBRL, effectivePlan, yearlySavingsPct } from "@/lib/plans";
import { openPortal } from "@/actions/billing";
import Button, { ButtonLink } from "@/components/ui/Button";
import type { CurrentUser } from "@/lib/auth";
import { trialDaysFor } from "@/lib/stripe";
import SubscribeButton from "./SubscribeButton";
import { formatCents, standaloneValueOf } from "@/lib/products";

export default function Pricing({ user, yearly = false }: { user: CurrentUser | null; yearly?: boolean }) {
  const current = user ? effectivePlan(user) : null;
  const free = PLANS.FREE;
  const paid = PLANS.MISTICO;
  const trial = trialDaysFor(user ?? { trialUsedAt: null, stripeSubscriptionId: null, subscriptionStatus: null });
  const monthly = yearly ? paid.priceYearly / 12 : paid.priceMonthly;
  const standalone = standaloneValueOf(paid.limits);
  return (
    <div className="grid max-w-4xl gap-6 md:grid-cols-[2fr_3fr]">
      <div className="surface flex flex-col rounded-2xl p-6">
        <h3 className="text-2xl">{free.name}</h3>
        <p className="text-sm text-zinc-400">{free.tagline}</p>
        <p className="mt-4 font-display text-4xl text-zinc-50">R$ 0</p>
        <ul className="my-6 flex-1 space-y-2 text-sm text-zinc-300">
          {free.features.map((f) => <li key={f} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-zinc-400" />{f}</li>)}
          {free.locked?.map((f) => <li key={f} className="flex gap-2 text-zinc-500"><Lock className="mt-0.5 h-4 w-4 shrink-0" />{f}</li>)}
        </ul>
        {current ? <Button variant="outline" disabled>{current === "FREE" ? "Seu plano atual" : "Incluído"}</Button> : <ButtonLink href="/cadastro" variant="outline">Interpretar meu 1º sonho</ButtonLink>}
      </div>

      <div className="relative flex flex-col rounded-2xl border border-apricot/50 bg-[#232a52]/70 p-7">
        {trial > 0 && current !== "MISTICO" && <p className="mb-1 text-sm text-apricot">{trial} dias grátis para testar</p>}
        <h3 className="text-3xl">{paid.name}</h3>
        <p className="text-sm text-zinc-300">{paid.tagline}</p>
        <p className="mt-4">
          <span className="font-display text-5xl text-zinc-50">{formatBRL(monthly)}</span>
          <span className="text-sm text-zinc-400"> /mês</span>
        </p>
        {yearly ? <p className="text-sm text-apricot">{formatBRL(paid.priceYearly)} por ano, economia de {yearlySavingsPct(paid)}%</p> : <p className="text-sm text-zinc-400">ou {formatBRL(paid.priceYearly / 12)}/mês no plano anual</p>}
        <p className="mt-4 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-zinc-300">
          Uma de cada consulta do plano, comprada avulsa, sairia por <span className="text-zinc-50 line-through decoration-zinc-500">{formatCents(standalone)}</span>. No Místico, você repete todo mês.
        </p>
        <ul className="my-6 flex-1 space-y-2 text-sm text-zinc-200">
          {paid.features.map((f) => <li key={f} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-apricot" />{f}</li>)}
        </ul>
        {current === "MISTICO" ? (
          <form action={openPortal}><Button type="submit" variant="outline" className="w-full">Gerenciar minha assinatura</Button></form>
        ) : (
          <SubscribeButton user={user} interval={yearly ? "year" : "month"} className="w-full" size="lg" />
        )}
        <p className="mt-3 text-center text-xs text-zinc-400">
          {trial > 0 && current !== "MISTICO" ? `Sem cobrança nos ${trial} primeiros dias. ` : ""}Cancele em um clique. Garantia de 7 dias.
        </p>
      </div>
    </div>
  );
}
