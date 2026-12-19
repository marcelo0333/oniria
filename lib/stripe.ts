import "server-only";
import Stripe from "stripe";
import type { Plan } from "@prisma/client";
import { prisma } from "./prisma";
import { env } from "./env";
import type { CurrentUser } from "./auth";
import { PLANS } from "./plans";
import { sendSubscriptionEmail } from "./email";
import { logger } from "./logger";
import { rewardReferrer } from "./referrals";
import { safeNext } from "./safe-next";

let stripe: Stripe | null = null;

export function getStripe(): Stripe {
  const key = env.stripeSecretKey();
  if (!key) throw new Error("Pagamentos não configurados (STRIPE_SECRET_KEY).");
  if (stripe) return stripe;
  // STRIPE_API_BASE só é usado em testes automatizados (servidor Stripe falso); em produção fica vazio.
  const base = process.env.STRIPE_API_BASE ? new URL(process.env.STRIPE_API_BASE) : null;
  stripe = base
    ? new Stripe(key, { host: base.hostname, port: base.port, protocol: base.protocol.replace(":", "") as "http" | "https", maxNetworkRetries: 0 })
    : new Stripe(key);
  return stripe;
}

export const billingEnabled = () => !!env.stripeSecretKey();

export type PaidPlan = Exclude<Plan, "FREE">;
export type Interval = "month" | "year";

/** Descobre o plano a partir do price ID configurado nas variáveis de ambiente. */
export function planFromPriceId(priceId: string | undefined | null): PaidPlan | null {
  if (!priceId) return null;
  for (const plan of ["MISTICO"] as const) {
    for (const interval of ["month", "year"] as const) {
      if (env.stripePrice(plan, interval) === priceId) return plan;
    }
  }
  return null;
}

export async function ensureCustomer(user: CurrentUser): Promise<string> {
  if (user.stripeCustomerId) return user.stripeCustomerId;
  const customer = await getStripe().customers.create({ email: user.email, name: user.name, metadata: { userId: user.id } });
  await prisma.user.update({ where: { id: user.id }, data: { stripeCustomerId: customer.id } });
  return customer.id;
}

/** Teste grátis: só na primeira assinatura da pessoa. */
export function trialDaysFor(user: { trialUsedAt: Date | null; stripeSubscriptionId: string | null; subscriptionStatus: string | null }): number {
  if (user.trialUsedAt || user.stripeSubscriptionId || user.subscriptionStatus) return 0;
  return env.trialDays();
}

/** `next`: a página onde a pessoa estava; depois de assinar (ou desistir), ela volta para lá. */
export async function createCheckoutUrl(user: CurrentUser, plan: PaidPlan, interval: Interval, next?: string): Promise<string> {
  const price = env.stripePrice(plan, interval);
  if (!price) throw new Error(`Preço não configurado: ${plan}/${interval}`);
  const customer = await ensureCustomer(user);
  const trial = trialDaysFor(user);
  const back = safeNext(next);
  const session = await getStripe().checkout.sessions.create({
    mode: "subscription",
    customer,
    client_reference_id: user.id,
    line_items: [{ price, quantity: 1 }],
    allow_promotion_codes: true,
    billing_address_collection: "auto",
    locale: "pt-BR",
    subscription_data: {
      metadata: { userId: user.id, plan },
      ...(trial > 0 ? { trial_period_days: trial, trial_settings: { end_behavior: { missing_payment_method: "cancel" } } } : {}),
    },
    payment_method_collection: "always", // cartão exigido mesmo no teste: a cobrança acontece sozinha ao fim dele
    metadata: { userId: user.id, plan },
    success_url: `${env.appUrl}/app/pagamento?tipo=assinatura${back ? `&next=${encodeURIComponent(back)}` : ""}`,
    cancel_url: back ? `${env.appUrl}${back}` : `${env.appUrl}/precos?status=canceled`,
  });
  if (!session.url) throw new Error("Stripe não retornou URL de checkout");
  return session.url;
}

export async function createPortalUrl(user: CurrentUser): Promise<string> {
  if (!user.stripeCustomerId) throw new Error("Você ainda não possui assinatura.");
  const session = await getStripe().billingPortal.sessions.create({ customer: user.stripeCustomerId, return_url: `${env.appUrl}/app/assinatura` });
  return session.url;
}

/** Sincroniza o estado da assinatura Stripe → usuário. Fonte da verdade do plano. */
export async function syncSubscription(sub: Stripe.Subscription) {
  const customerId = typeof sub.customer === "string" ? sub.customer : sub.customer.id;
  const item = sub.items.data[0];
  const plan = planFromPriceId(item?.price.id) ?? ((sub.metadata?.plan as PaidPlan | undefined) ?? null);
  const user =
    (await prisma.user.findUnique({ where: { stripeCustomerId: customerId } })) ??
    (sub.metadata?.userId ? await prisma.user.findUnique({ where: { id: sub.metadata.userId } }) : null);
  if (!user) {
    logger.warn("Stripe: assinatura sem usuário correspondente", { customerId, subscription: sub.id });
    return;
  }
  const ended = sub.status === "canceled" || sub.status === "incomplete_expired" || sub.status === "unpaid";
  const wasPaid = user.plan !== "FREE" && ["active", "trialing"].includes(user.subscriptionStatus ?? "");
  await prisma.user.update({
    where: { id: user.id },
    data: {
      stripeCustomerId: customerId,
      stripeSubscriptionId: ended ? null : sub.id,
      subscriptionStatus: sub.status,
      plan: ended || !plan ? "FREE" : plan,
      currentPeriodEnd: item?.current_period_end ? new Date(item.current_period_end * 1000) : null,
      ...(sub.trial_end && !user.trialUsedAt ? { trialUsedAt: new Date() } : {}),
      // 1ª cobrança paga (início da garantia de 7 dias): assinatura ativa pela primeira vez
      ...(sub.status === "active" && !user.subscriptionPaidAt ? { subscriptionPaidAt: new Date() } : {}),
      cancelAtPeriodEnd: !ended && (sub.cancel_at_period_end || !!sub.cancel_at),
      // churn: data em que a assinatura terminou (zera se a pessoa voltar a assinar)
      ...(ended ? (user.canceledAt && !wasPaid ? {} : { canceledAt: new Date() }) : { canceledAt: null }),
    },
  });
  if (sub.status === "active" && !user.subscriptionPaidAt) await rewardReferrer(user.id); // 1º pagamento da assinatura
  if (!ended && plan && ["active", "trialing"].includes(sub.status) && !wasPaid) {
    await sendSubscriptionEmail(user.email, PLANS[plan].name);
  }
}
