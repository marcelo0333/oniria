import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { effectivePlan, PLANS } from "@/lib/plans";
import { usageSummary } from "@/lib/usage";
import { formatDateBR } from "@/lib/dates";
import { billingEnabled } from "@/lib/stripe";
import Card, { Badge, SectionTitle } from "@/components/ui/Card";
import Button, { ButtonLink } from "@/components/ui/Button";
import UsageMeter from "@/components/app/UsageMeter";
import { openPortal } from "@/actions/billing";
import { guaranteeEligible, refundDeadline } from "@/lib/refunds";
import RefundButton from "@/components/app/RefundButton";
import AutoRefresh from "@/components/app/AutoRefresh";

export const metadata: Metadata = { title: "Assinatura" };

export default async function Page({ searchParams }: { searchParams: Promise<{ status?: string; reembolso?: string }> }) {
  const user = await requireUser();
  const { status, reembolso } = await searchParams;
  const plan = effectivePlan(user);
  const usage = await usageSummary(user);
  const paid = plan !== "FREE";

  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="text-5xl">Assinatura</h1>
      {reembolso && (
        <p role="status" className="rounded-xl border border-emerald-300/25 bg-emerald-400/10 px-4 py-3 text-emerald-100">
          {reembolso === "guarantee" ? "Assinatura cancelada e reembolso integral solicitado." : "Reembolso solicitado."} O valor volta pelo mesmo meio de pagamento (Pix: em instantes; cartão: em até 2 faturas).
        </p>
      )}
      {status === "success" && (paid ? (
        <p role="status" className="rounded-xl border border-emerald-300/25 bg-emerald-400/10 px-4 py-3 text-emerald-100">
          {user.subscriptionStatus === "trialing" ? "Teste grátis ativado! Aproveite o plano Místico completo" : "Plano Místico ativado! Obrigado pela assinatura"}
        </p>
      ) : (
        <p role="status" className="rounded-xl border border-emerald-300/25 bg-emerald-400/10 px-4 py-3 text-emerald-100">
          Pagamento recebido! Ativando seu plano… <AutoRefresh />
        </p>
      ))}
      {status === "erro" && <p role="alert" className="rounded-xl border border-rose-300/30 bg-rose-500/10 px-4 py-3 text-rose-100">Não foi possível abrir o portal agora. Tente novamente.</p>}
      <Card>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-zinc-500">Plano atual</p>
            <p className="font-display text-3xl">{PLANS[plan].name} {paid && <Badge tone={user.subscriptionStatus === "past_due" ? "amber" : "green"}>{user.subscriptionStatus === "past_due" ? "pagamento pendente" : user.subscriptionStatus === "trialing" ? "teste grátis" : "ativo"}</Badge>}</p>
            {paid && user.currentPeriodEnd && (
              <p className="mt-1 text-sm text-zinc-400">
                {user.cancelAtPeriodEnd ? "Cancelamento agendado, com acesso até " : user.subscriptionStatus === "trialing" ? "Fim do teste e 1ª cobrança: " : "Próxima renovação: "}
                {formatDateBR(user.currentPeriodEnd, { dateStyle: "long" })}
              </p>
            )}
          </div>
          {paid && billingEnabled() ? (
            <form action={openPortal}><Button type="submit" variant="outline">Gerenciar assinatura</Button></form>
          ) : (
            <ButtonLink href="/precos">Conhecer o plano Místico</ButtonLink>
          )}
        </div>
        {user.subscriptionStatus === "past_due" && <p className="mt-3 text-sm text-amber-300">Não conseguimos cobrar seu cartão. Atualize o pagamento em “Gerenciar assinatura” para não perder o acesso.</p>}
      </Card>
      {guaranteeEligible(user) && user.subscriptionPaidAt && (
        <Card className="flex flex-wrap items-center justify-between gap-3 border-emerald-400/20">
          <div>
            <p className="font-display text-xl">Garantia de 7 dias</p>
            <p className="text-sm text-zinc-400">Não gostou? Até {formatDateBR(refundDeadline(user.subscriptionPaidAt), { dateStyle: "long" })} você cancela e recebe 100% da 1ª cobrança de volta.</p>
          </div>
          <RefundButton kind="guarantee" label="Cancelar e receber reembolso" confirmText="Cancelar a assinatura agora e receber o reembolso integral da 1ª cobrança? O acesso ao plano Místico termina imediatamente." />
        </Card>
      )}
      <Card className="flex flex-wrap items-center justify-between gap-3">
        <div><p className="font-display text-xl">Consultas avulsas</p><p className="text-sm text-zinc-400">Revolução Solar, mapa, sonhos e mais, com pagamento único no Pix ou no cartão.</p></div>
        <ButtonLink href="/app/consultas" variant="outline" size="sm">Ver minhas consultas</ButtonLink>
      </Card>
      <Card>
        <SectionTitle sub={paid ? "Os limites renovam no primeiro dia de cada mês; créditos avulsos não expiram" : "Benefícios de boas-vindas do plano Grátis (não renovam); créditos avulsos não expiram"}>{paid ? "Uso neste mês" : "Seu uso"}</SectionTitle>
        <div className="space-y-3">{usage.map((u) => <UsageMeter key={u.kind} label={u.label} used={u.used} limit={u.limit} credits={u.credits} period={u.period} />)}</div>
      </Card>
      <p className="text-sm text-zinc-400">Cancele quando quiser: o acesso segue até o fim do período pago. <Link href="/contato" className="underline">Dúvidas</Link>.</p>
    </div>
  );
}
