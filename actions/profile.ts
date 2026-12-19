"use server";

import * as z from "zod";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import bcrypt from "bcrypt";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { deleteSession } from "@/lib/session";
import type { FormState } from "@/lib/definitions";
import { computeNatalChart } from "@/lib/mystic/astro";
import { signFromDate } from "@/lib/mystic/signs";
import { getStripe, billingEnabled } from "@/lib/stripe";
import { logger } from "@/lib/logger";
import { BirthFieldsSchema, normalizeBirthData } from "@/lib/birth";

const ProfileSchema = BirthFieldsSchema.extend({
  name: z.string().trim().min(2, "Informe seu nome.").max(80),
  dailyEmail: z.string().optional(),
});

export async function updateProfile(_: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = ProfileSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { errors: parsed.error.flatten().fieldErrors };
  const d = parsed.data;

  const birth = normalizeBirthData(d);
  if ("errors" in birth) return { errors: birth.errors };

  let sunSign: string | null = user.sunSign;
  if (d.birthDate) {
    try {
      sunSign = computeNatalChart({ date: d.birthDate, time: d.birthTime || null, timeZone: d.birthTz || "America/Sao_Paulo" }).planets.find((p) => p.key === "sun")!.sign;
    } catch {
      const [, m, day] = d.birthDate.split("-").map(Number);
      sunSign = signFromDate(m, day).slug;
    }
  } else {
    sunSign = null;
  }

  await prisma.user.update({
    where: { id: user.id },
    data: {
      name: d.name,
      ...birth.data,
      sunSign,
      dailyEmail: d.dailyEmail === "on",
    },
  });
  revalidatePath("/app", "layout");
  return { success: true, message: "Perfil atualizado ✨" };
}

/** LGPD: exportação dos dados do titular (JSON). */
export async function exportMyData() {
  const user = await requireUser();
  const [dreams, readings, usage, purchases, credits, partners] = await Promise.all([
    prisma.dream.findMany({ where: { userId: user.id }, orderBy: { createdAt: "asc" } }),
    prisma.reading.findMany({ where: { userId: user.id }, orderBy: { createdAt: "asc" } }),
    prisma.usageEvent.findMany({ where: { userId: user.id }, orderBy: { createdAt: "asc" } }),
    prisma.purchase.findMany({ where: { userId: user.id }, orderBy: { createdAt: "asc" } }),
    prisma.creditBalance.findMany({ where: { userId: user.id } }),
    prisma.partner.findMany({ where: { userId: user.id }, orderBy: { createdAt: "asc" } }),
  ]);
  const { password: _pw, tokenVersion: _tv, ...profile } = user;
  void _pw;
  void _tv;
  return JSON.stringify({ exportedAt: new Date().toISOString(), profile, dreams, readings, usage, purchases, credits, partners }, null, 2);
}

/** LGPD: exclusão definitiva da conta (cancela assinatura Stripe, apaga dados em cascata). */
export async function deleteMyAccount(_: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const password = String(formData.get("password") ?? "");
  if (!(await bcrypt.compare(password, user.password))) return { errors: { password: ["Senha incorreta."] } };

  if (billingEnabled() && user.stripeSubscriptionId) {
    try {
      await getStripe().subscriptions.cancel(user.stripeSubscriptionId);
    } catch (error) {
      logger.error("Falha ao cancelar assinatura na exclusão de conta", error, { userId: user.id });
      return { message: "Não foi possível cancelar sua assinatura agora. Cancele pelo portal de assinatura e tente novamente." };
    }
  }
  await prisma.user.delete({ where: { id: user.id } });
  await deleteSession();
  logger.info("Conta excluída", { userId: user.id });
  redirect("/?conta-excluida=1");
}
