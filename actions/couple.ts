"use server";

import * as z from "zod";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { requireUser } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import { appUrl } from "@/lib/site";
import { BirthFieldsSchema, normalizeBirthData } from "@/lib/birth";
import { geocodePlaces, type Place } from "@/lib/geocode";
import { runReading, type ReadingResult } from "@/lib/reading-result";
import { UserFacingError } from "@/lib/services/errors";
import type { PartnerFormState } from "@/lib/definitions";
import {
  createPartnerInvite, deletePartner, fillPartnerFromInvite, generateCoupleImages, generateCoupleReading, openInvite, savePartnerByOwner,
} from "@/lib/services/couple";

const PAGE = "/app/mapa-do-casal";

const PartnerSchema = BirthFieldsSchema.extend({
  name: z.string().trim().min(2, "Informe o nome.").max(60),
});

/** Devolve o que a pessoa digitou, para repovoar o formulário quando há erro (o React limpa os campos). */
function typedFields(formData: FormData) {
  const pick = (key: string) => String(formData.get(key) ?? "");
  return { name: pick("name"), birthDate: pick("birthDate"), birthTime: pick("birthTime") };
}

// ───────── quem convidou ─────────

export type InviteResult = { ok: true; url: string; partnerId: string } | { ok: false; error: string };

export async function createInviteAction(): Promise<InviteResult> {
  const user = await requireUser();
  try {
    const partner = await createPartnerInvite(user);
    revalidatePath(PAGE);
    return { ok: true, url: `${appUrl()}/casal/${partner.inviteToken}`, partnerId: partner.id };
  } catch (error) {
    if (error instanceof UserFacingError) return { ok: false, error: error.message };
    throw error;
  }
}

/** Quem convidou preenche os dados da outra pessoa. */
export async function savePartnerAction(_: PartnerFormState, formData: FormData): Promise<PartnerFormState> {
  const user = await requireUser();
  const parsed = PartnerSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { errors: parsed.error.flatten().fieldErrors, fields: typedFields(formData) };
  const birth = normalizeBirthData(parsed.data, { requireDate: true });
  if ("errors" in birth) return { errors: birth.errors, fields: typedFields(formData) };
  try {
    const partner = await savePartnerByOwner(user, parsed.data.name, birth.data);
    revalidatePath(PAGE);
    return { success: true, partnerId: partner.id };
  } catch (error) {
    if (error instanceof UserFacingError) return { message: error.message };
    throw error;
  }
}

export async function deletePartnerAction(partnerId: string) {
  const user = await requireUser();
  await deletePartner(user, partnerId);
  revalidatePath(PAGE);
}

export async function coupleReadingAction(partnerId: string): Promise<ReadingResult> {
  const user = await requireUser();
  return runReading("mapa-do-casal", () => generateCoupleReading(user, partnerId), PAGE);
}

export async function coupleImagesAction(readingId: string): Promise<ReadingResult> {
  const user = await requireUser();
  return runReading("imagens-do-casal", () => generateCoupleImages(user, readingId), PAGE);
}

// ───────── a pessoa convidada (sem conta) ─────────

async function clientIp() {
  return (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
}

/** Busca de cidade para quem abriu o convite: vale só enquanto o convite está aberto. */
export async function searchPlacesForInvite(token: string, query: string): Promise<Place[]> {
  if (!(await openInvite(token))) return [];
  const rl = await rateLimit(`geo-invite:${await clientIp()}`, 30, 60);
  if (!rl.ok) return [];
  return geocodePlaces(query);
}

const InviteSchema = PartnerSchema.extend({
  consent: z.literal("on", { message: "Para continuar, autorize o uso dos seus dados de nascimento nesta leitura." }),
});

/** A pessoa convidada envia os próprios dados, com consentimento. */
export async function fillInviteAction(token: string, _: PartnerFormState, formData: FormData): Promise<PartnerFormState> {
  const rl = await rateLimit(`invite-fill:${await clientIp()}`, 10, 600);
  if (!rl.ok) return { message: "Muitas tentativas. Tente de novo em alguns minutos." };
  const parsed = InviteSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { errors: parsed.error.flatten().fieldErrors, fields: typedFields(formData) };
  const birth = normalizeBirthData(parsed.data, { requireDate: true });
  if ("errors" in birth) return { errors: birth.errors, fields: typedFields(formData) };
  try {
    await fillPartnerFromInvite(token, parsed.data.name, birth.data);
    return { success: true };
  } catch (error) {
    if (error instanceof UserFacingError) return { message: error.message };
    throw error;
  }
}
