import "server-only";
import type Stripe from "stripe";
import { prisma } from "./prisma";
import { env } from "./env";
import type { CurrentUser } from "./auth";
import { ensureCustomer, getStripe } from "./stripe";
import { PRODUCT_BY_ID, formatCents, grantsOf, priceFor } from "./products";
import { safeNext } from "./safe-next";
import { rewardReferrer } from "./referrals";
import { logger } from "./logger";
import { sendPurchaseEmail } from "./email";

/** Cria a compra (PENDING) e a sessão de Checkout em modo pagamento único (cartão e, se ativo na conta, Pix). */
export async function createOneTimeCheckoutUrl(user: CurrentUser, productId: string, next?: string): Promise<string> {
  const product = PRODUCT_BY_ID[productId];
  if (!product) throw new Error(`Produto inválido: ${productId}`);
  const customer = await ensureCustomer(user);
  const amount = priceFor(product, user); // assinante paga com desconto
  const purchase = await prisma.purchase.create({
    data: { userId: user.id, productId: product.id, kind: product.kind, quantity: product.quantity, amount },
  });
  const back = safeNext(next);
  const metadata = { purchaseId: purchase.id, userId: user.id, productId: product.id };
  const session = await getStripe().checkout.sessions.create({
    mode: "payment",
    customer,
    client_reference_id: user.id,
    locale: "pt-BR",
    line_items: [{ quantity: 1, price_data: { currency: "brl", unit_amount: amount, product_data: { name: `Oniria — ${product.name}`, description: product.short } } }],
    metadata,
    payment_intent_data: { metadata, description: `Oniria — ${product.name}` },
    allow_promotion_codes: true,
    // pagou: /app/pagamento confirma e devolve a pessoa para a consulta; desistiu: volta direto para ela
    success_url: `${env.appUrl}/app/pagamento?session_id={CHECKOUT_SESSION_ID}${back ? `&next=${encodeURIComponent(back)}` : ""}`,
    cancel_url: back ? `${env.appUrl}${back}` : `${env.appUrl}/consultas?status=canceled`,
  });
  await prisma.purchase.update({ where: { id: purchase.id }, data: { stripeSessionId: session.id } });
  if (!session.url) throw new Error("Stripe não retornou URL de checkout");
  return session.url;
}

export type FulfillResult = "granted" | "already" | "pending" | "ignored";

/**
 * Libera os créditos de uma sessão paga. Idempotente: só a transição PENDING/FAILED/EXPIRED → PAID credita.
 * Chamado pelo webhook (checkout.session.completed / async_payment_succeeded) e no retorno do checkout.
 */
export async function fulfillCheckoutSession(session: Stripe.Checkout.Session): Promise<FulfillResult> {
  if (session.mode !== "payment") return "ignored";
  const purchaseId = session.metadata?.purchaseId;
  if (!purchaseId) return "ignored";
  if (session.payment_status !== "paid" && session.payment_status !== "no_payment_required") return "pending";

  const paymentIntentId = typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id ?? null;
  const result = await prisma.$transaction(async (tx) => {
    const { count } = await tx.purchase.updateMany({
      where: { id: purchaseId, status: { in: ["PENDING", "FAILED", "EXPIRED"] } },
      data: { status: "PAID", paidAt: new Date(), stripePaymentIntentId: paymentIntentId },
    });
    if (count === 0) return null;
    const p = await tx.purchase.findUniqueOrThrow({ where: { id: purchaseId } });
    if (!p.userId) return null;
    for (const grant of grantsOf(p)) {
      await tx.creditBalance.upsert({
        where: { userId_kind: { userId: p.userId, kind: grant.kind } },
        create: { userId: p.userId, kind: grant.kind, balance: grant.quantity },
        update: { balance: { increment: grant.quantity } },
      });
    }
    return p;
  });
  if (!result) return "already";
  logger.info("Compra avulsa paga", { purchaseId, productId: result.productId });
  const user = result.userId ? await prisma.user.findUnique({ where: { id: result.userId }, select: { email: true } }) : null;
  const product = PRODUCT_BY_ID[result.productId];
  if (user && product) await sendPurchaseEmail(user.email, product.name, formatCents(result.amount), product.href);
  if (result.userId) await rewardReferrer(result.userId); // 1º pagamento do indicado (no-op se já recompensado)
  return "granted";
}

export async function markSessionStatus(session: Stripe.Checkout.Session, status: "FAILED" | "EXPIRED") {
  const purchaseId = session.metadata?.purchaseId;
  if (!purchaseId) return;
  await prisma.purchase.updateMany({ where: { id: purchaseId, status: "PENDING" }, data: { status } });
}

/** Reembolso total no Stripe: marca REFUNDED e remove os créditos ainda não usados. */
export async function refundByPaymentIntent(paymentIntentId: string) {
  await prisma.$transaction(async (tx) => {
    const p = await tx.purchase.findUnique({ where: { stripePaymentIntentId: paymentIntentId } });
    if (!p || p.status !== "PAID") return;
    await tx.purchase.update({ where: { id: p.id }, data: { status: "REFUNDED", refundedAt: new Date() } });
    if (!p.userId) return;
    for (const grant of grantsOf(p)) {
      const bal = await tx.creditBalance.findUnique({ where: { userId_kind: { userId: p.userId, kind: grant.kind } } });
      const remove = Math.min(bal?.balance ?? 0, grant.quantity);
      if (remove > 0) await tx.creditBalance.update({ where: { userId_kind: { userId: p.userId, kind: grant.kind } }, data: { balance: { decrement: remove } } });
      logger.info("Compra avulsa reembolsada", { purchaseId: p.id, kind: grant.kind, creditsRemoved: remove, alreadyUsed: grant.quantity - remove });
    }
  });
}

/** Confirma no retorno do checkout (não depende do webhook chegar antes do usuário). */
export async function confirmReturnedSession(user: CurrentUser, sessionId: string): Promise<FulfillResult | "invalid"> {
  if (!/^cs_[A-Za-z0-9_]+$/.test(sessionId)) return "invalid";
  try {
    const session = await getStripe().checkout.sessions.retrieve(sessionId);
    if (session.metadata?.userId !== user.id) return "invalid";
    return await fulfillCheckoutSession(session);
  } catch (error) {
    logger.warn("Não foi possível confirmar a sessão no retorno", { error: error instanceof Error ? error.message : String(error) });
    return "pending";
  }
}
