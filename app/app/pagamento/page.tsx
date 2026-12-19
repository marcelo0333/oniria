import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isPaid } from "@/lib/plans";
import { grantsOf } from "@/lib/products";
import { confirmReturnedSession } from "@/lib/purchases";
import { billingEnabled } from "@/lib/stripe";
import { safeNext } from "@/lib/safe-next";
import { SUBSCRIPTION, withPaidFlag } from "@/lib/paid-flag";
import AutoRefresh from "@/components/app/AutoRefresh";
import { ButtonLink } from "@/components/ui/Button";

export const metadata: Metadata = { title: "Pagamento" };

/**
 * Volta do checkout. Confirma o pagamento e devolve a pessoa para a consulta onde ela estava
 * (`next`), com `?pago=` para a página mostrar o aviso e abrir a consulta paga.
 * Enquanto o pagamento não confirma (Pix compensando, assinatura ativando), espera aqui.
 */
export default async function Page({ searchParams }: { searchParams: Promise<{ session_id?: string; tipo?: string; next?: string }> }) {
  const user = await requireUser();
  const { session_id: sessionId, tipo, next } = await searchParams;
  const subscription = tipo === SUBSCRIPTION;
  const back = safeNext(next) ?? (subscription ? "/app" : "/app/consultas");

  if (subscription) {
    // o plano é ativado pelo webhook do Stripe, que costuma chegar antes da pessoa
    if (isPaid(user)) redirect(withPaidFlag(back, [SUBSCRIPTION]));
  } else if (sessionId && billingEnabled()) {
    const result = await confirmReturnedSession(user, sessionId);
    if (result === "invalid") redirect(back);
    if (result === "granted" || result === "already") {
      const purchase = await prisma.purchase.findFirst({ where: { stripeSessionId: sessionId, userId: user.id } });
      const kinds = purchase ? grantsOf(purchase).map((g) => g.kind) : [];
      redirect(withPaidFlag(back, kinds));
    }
  } else {
    redirect(back);
  }

  return (
    <div className="mx-auto max-w-xl pt-8 text-center">
      <h1 className="text-4xl leading-tight sm:text-5xl">{subscription ? "Ativando o seu plano…" : "Confirmando o pagamento…"}</h1>
      <p className="mt-4 text-zinc-300 sm:text-lg">
        {subscription
          ? "Recebemos a sua assinatura. Em alguns segundos você volta para onde estava."
          : "Se pagou com Pix, a confirmação chega em instantes. Assim que chegar, você volta para a sua consulta."}
      </p>
      <AutoRefresh everyMs={3000} times={20} />
      <ButtonLink href={back} variant="outline" className="mt-8">Voltar para onde eu estava</ButtonLink>
    </div>
  );
}
