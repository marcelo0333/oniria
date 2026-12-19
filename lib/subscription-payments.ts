import "server-only";
import type Stripe from "stripe";
import { prisma } from "./prisma";
import { env } from "./env";
import { logger } from "./logger";

type LooseInvoice = Stripe.Invoice & {
  // campos que mudaram de lugar entre versões da API do Stripe: lidos de forma tolerante
  payment_intent?: string | { id: string } | null;
  subscription?: string | { id: string } | null;
  payments?: { data?: { payment?: { payment_intent?: string | { id: string } | null } }[] };
  parent?: { subscription_details?: { subscription?: string | { id: string } | null } | null } | null;
};

const idOf = (v: string | { id: string } | null | undefined) => (typeof v === "string" ? v : v?.id ?? null);

/** Fatura paga da assinatura → registra a receita (faturas de R$ 0, como a do teste grátis, são ignoradas). */
export async function recordInvoicePaid(invoice: Stripe.Invoice) {
  const inv = invoice as LooseInvoice;
  const subscriptionId = idOf(inv.parent?.subscription_details?.subscription) ?? idOf(inv.subscription);
  if (!subscriptionId || !inv.id || !inv.amount_paid || inv.amount_paid <= 0) return;
  const customerId = idOf(inv.customer as string | { id: string } | null);
  const user = customerId ? await prisma.user.findUnique({ where: { stripeCustomerId: customerId }, select: { id: true } }) : null;
  const paymentIntentId = idOf(inv.payments?.data?.[0]?.payment?.payment_intent) ?? idOf(inv.payment_intent);
  const line = inv.lines?.data?.[0] as (Stripe.InvoiceLineItem & { price?: { id?: string; recurring?: { interval?: string } } | null; pricing?: { price_details?: { price?: string } } }) | undefined;
  const priceId = line?.pricing?.price_details?.price ?? line?.price?.id;
  const interval = priceId && priceId === env.stripePrice("MISTICO", "year") ? "year" : line?.price?.recurring?.interval === "year" ? "year" : "month";
  const paidAt = inv.status_transitions?.paid_at ? new Date(inv.status_transitions.paid_at * 1000) : new Date();
  await prisma.subscriptionPayment.upsert({
    where: { id: inv.id },
    create: { id: inv.id, userId: user?.id ?? null, amount: inv.amount_paid, interval, stripePaymentIntentId: paymentIntentId, paidAt },
    update: { amount: inv.amount_paid, stripePaymentIntentId: paymentIntentId ?? undefined },
  });
}

/** Reembolso de cobrança da assinatura (garantia de 7 dias ou feito no painel do Stripe). */
export async function markSubscriptionRefund(paymentIntentId: string, userId?: string) {
  const { count } = await prisma.subscriptionPayment.updateMany({ where: { stripePaymentIntentId: paymentIntentId, refundedAt: null }, data: { refundedAt: new Date() } });
  if (count > 0 || !userId) return;
  // sem o payment intent registrado: marca a cobrança mais recente da pessoa
  const last = await prisma.subscriptionPayment.findFirst({ where: { userId, refundedAt: null }, orderBy: { paidAt: "desc" } });
  if (last) await prisma.subscriptionPayment.update({ where: { id: last.id }, data: { refundedAt: new Date() } });
  else logger.info("Reembolso de assinatura sem cobrança registrada", { paymentIntentId, userId });
}
