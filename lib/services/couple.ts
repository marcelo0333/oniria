import "server-only";
import { randomBytes } from "crypto";
import { Prisma, type Partner, type Reading } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { CurrentUser } from "@/lib/auth";
import { generateJSON, userData } from "@/lib/ai";
import { CoupleAISchema, coupleSystem, CoupleImagesAISchema, coupleImagesSystem, type CoupleAI, type CoupleImagesAI } from "@/lib/prompts";
import { refundUsage, reserveUsage } from "@/lib/usage";
import { rateLimit } from "@/lib/rate-limit";
import { computeNatalChart, type NatalChart } from "@/lib/mystic/astro";
import { synastry, synastryText, type Synastry } from "@/lib/mystic/synastry";
import type { BirthData } from "@/lib/birth";
import { UserFacingError } from "./errors";

/**
 * Mapa do casal em três etapas:
 * 1. a outra pessoa entra no Oniria: ela mesma preenche pelo link de convite, ou quem convidou preenche;
 * 2. a sinastria é calculada e mostrada de graça (pontuação e aspectos);
 * 3. a leitura completa (IA) consome 1 uso de COUPLE_MAP; as duas ilustrações, 1 uso de COUPLE_IMAGES.
 */

export type CoupleImages = CoupleImagesAI;

export type CoupleOutput = {
  /** nomes no momento da leitura (a leitura continua legível mesmo se a outra pessoa for apagada) */
  names: { first: string; second: string };
  synastry: Synastry;
  reading: CoupleAI;
  images: CoupleImages | null;
};

const MAX_PARTNERS = 12;
const json = (value: unknown) => value as Prisma.InputJsonValue;
const firstName = (name: string | null | undefined) => (name ?? "").trim().split(/\s+/)[0] || "a outra pessoa";

// ───────── a outra pessoa ─────────

export const listPartners = (userId: string) => prisma.partner.findMany({ where: { userId }, orderBy: { createdAt: "desc" } });

export const findPartner = (userId: string, partnerId: string) => prisma.partner.findFirst({ where: { id: partnerId, userId } });

export const isFilled = (partner: Partner) => partner.filledAt !== null && partner.birthDate !== null;

async function ensureRoomForPartner(userId: string) {
  const count = await prisma.partner.count({ where: { userId } });
  if (count >= MAX_PARTNERS) throw new UserFacingError("Você chegou ao limite de pessoas salvas. Apague alguma para adicionar outra.");
}

/** Cria a pessoa “vazia” e devolve o token do link de convite. */
export async function createPartnerInvite(user: CurrentUser): Promise<Partner> {
  const rl = await rateLimit(`couple-invite:${user.id}`, 10, 3600);
  if (!rl.ok) throw new UserFacingError("Muitos convites em pouco tempo. Tente de novo mais tarde.");
  await ensureRoomForPartner(user.id);
  return prisma.partner.create({ data: { userId: user.id, inviteToken: randomBytes(18).toString("base64url") } });
}

/** Quem convidou preenche os dados da outra pessoa (sem convite). */
export async function savePartnerByOwner(user: CurrentUser, name: string, birth: BirthData): Promise<Partner> {
  await ensureRoomForPartner(user.id);
  return prisma.partner.create({
    data: { userId: user.id, inviteToken: randomBytes(18).toString("base64url"), name, ...birth, filledBy: "owner", filledAt: new Date() },
  });
}

/** Convite ainda aberto (a pessoa não preencheu). */
export async function openInvite(token: string) {
  if (!/^[A-Za-z0-9_-]{20,40}$/.test(token)) return null;
  const partner = await prisma.partner.findUnique({ where: { inviteToken: token }, include: { user: { select: { name: true } } } });
  if (!partner || partner.filledAt) return null;
  return partner;
}

/** A própria pessoa preenche pelo link. Só vale uma vez. */
export async function fillPartnerFromInvite(token: string, name: string, birth: BirthData): Promise<void> {
  const invite = await openInvite(token);
  if (!invite) throw new UserFacingError("Este convite já foi usado ou não existe mais.");
  const { count } = await prisma.partner.updateMany({
    where: { id: invite.id, filledAt: null },
    data: { name, ...birth, filledBy: "partner", filledAt: new Date() },
  });
  if (count === 0) throw new UserFacingError("Este convite já foi usado.");
}

export async function deletePartner(user: CurrentUser, partnerId: string) {
  await prisma.partner.deleteMany({ where: { id: partnerId, userId: user.id } });
}

// ───────── sinastria ─────────

function chartOf(birth: Pick<BirthData, "birthDate" | "birthTime" | "birthLat" | "birthLon" | "birthTz">): NatalChart {
  return computeNatalChart({ date: birth.birthDate!, time: birth.birthTime, latitude: birth.birthLat, longitude: birth.birthLon, timeZone: birth.birthTz });
}

/** Mapas dos dois e a sinastria (grátis, sem IA). */
export function coupleCharts(user: CurrentUser, partner: Partner) {
  if (!user.birthDate) throw new UserFacingError("Informe a sua data de nascimento no perfil para fazer o mapa do casal.");
  if (!isFilled(partner)) throw new UserFacingError("Ainda faltam os dados de nascimento da outra pessoa.");
  const mine = chartOf(user);
  const theirs = chartOf(partner);
  return { mine, theirs, synastry: synastry(mine, theirs) };
}

const big3 = (chart: NatalChart) => {
  const sign = (key: string) => chart.planets.find((p) => p.key === key)!.signName;
  const ascendant = chart.ascendant ? `, Ascendente em ${chart.ascendant.signName}` : "";
  return `Sol em ${sign("sun")}, Lua em ${sign("moon")}${ascendant}, Vênus em ${sign("venus")}, Marte em ${sign("mars")}`;
};

export const findCoupleReading = (userId: string, partnerId: string) =>
  prisma.reading.findFirst({ where: { userId, kind: "COUPLE_MAP", input: { path: ["partnerId"], equals: partnerId } }, orderBy: { createdAt: "desc" } });

export async function generateCoupleReading(user: CurrentUser, partnerId: string): Promise<Reading> {
  const partner = await findPartner(user.id, partnerId);
  if (!partner) throw new UserFacingError("Pessoa não encontrada.");
  const existing = await findCoupleReading(user.id, partner.id);
  if (existing) return existing; // já feita: não cobra de novo

  const { mine, theirs, synastry: result } = coupleCharts(user, partner);
  const rl = await rateLimit(`couple:${user.id}`, 3, 60);
  if (!rl.ok) throw new UserFacingError("Muitas requisições. Aguarde um instante e tente novamente.");

  const names = { first: firstName(user.name), second: firstName(partner.name) };
  const usageId = await reserveUsage(user, "COUPLE_MAP");
  try {
    const reading = await generateJSON({
      track: { feature: "couple_map", userId: user.id },
      system: coupleSystem,
      schema: CoupleAISchema,
      prompt: [
        `Primeira pessoa: ${names.first}. ${big3(mine)}.`,
        userData("Segunda pessoa (nome)", names.second, 40) + `. ${big3(theirs)}.`,
        synastryText(result, names.first, names.second),
      ].join("\n"),
    });
    const output: CoupleOutput = { names, synastry: result, reading, images: null };
    return await prisma.reading.create({ data: { userId: user.id, kind: "COUPLE_MAP", input: json({ partnerId: partner.id }), output: json(output) } });
  } catch (error) {
    await refundUsage(usageId);
    throw error;
  }
}

// ───────── imagens do casal ─────────

export async function generateCoupleImages(user: CurrentUser, readingId: string): Promise<Reading> {
  const reading = await prisma.reading.findFirst({ where: { id: readingId, userId: user.id, kind: "COUPLE_MAP" } });
  if (!reading) throw new UserFacingError("Faça o mapa do casal antes de criar as imagens.");
  const output = reading.output as unknown as CoupleOutput;
  if (output.images) return reading;

  const rl = await rateLimit(`couple-images:${user.id}`, 3, 60);
  if (!rl.ok) throw new UserFacingError("Muitas requisições. Aguarde um instante e tente novamente.");

  const usageId = await reserveUsage(user, "COUPLE_IMAGES");
  try {
    const images = await generateJSON({
      track: { feature: "couple_images", userId: user.id },
      system: coupleImagesSystem,
      schema: CoupleImagesAISchema,
      prompt: [
        `Título da relação: ${output.reading.title}`,
        `Resumo: ${output.reading.overview.slice(0, 600)}`,
        `Pontuação: atração ${output.synastry.scores.atracao}, emoções ${output.synastry.scores.emocoes}, conversa ${output.synastry.scores.conversa}, longo prazo ${output.synastry.scores.futuro}.`,
        `Aspectos principais: ${output.synastry.aspects.slice(0, 6).map((a) => `${a.a} ${a.type} ${a.b}`).join("; ")}`,
      ].join("\n"),
    });
    const updated: CoupleOutput = { ...output, images };
    // duas abas ao mesmo tempo: só a primeira grava; a outra devolve o uso
    const { count } = await prisma.reading.updateMany({
      where: { id: reading.id, output: { path: ["images"], equals: Prisma.JsonNull } },
      data: { output: json(updated) },
    });
    if (count === 0) await refundUsage(usageId);
    return (await prisma.reading.findUnique({ where: { id: reading.id } }))!;
  } catch (error) {
    await refundUsage(usageId);
    throw error;
  }
}
