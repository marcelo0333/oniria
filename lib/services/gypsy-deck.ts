import "server-only";
import type { Prisma, Reading } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { CurrentUser } from "@/lib/auth";
import { generateJSON, userData } from "@/lib/ai";
import { aboutYouLines } from "@/lib/about-you";
import { GypsyAISchema, gypsySystem, type GypsyAI } from "@/lib/prompts";
import { refundUsage, reserveUsage } from "@/lib/usage";
import { rateLimit } from "@/lib/rate-limit";
import { drawGypsyCards, GYPSY_BY_NUMBER, type DrawnGypsyCard } from "@/lib/mystic/gypsy";
import { UserFacingError } from "./errors";
import { lockedDrawsToday, saveOpenedReading } from "./locked-reading";

/**
 * Baralho cigano, no mesmo formato do tarot do amor:
 * 1. tirar as três cartas é grátis e mostra a primeira com o significado tradicional;
 * 2. abrir consome 1 uso e a IA lê as três juntas para a pergunta.
 */
export type GypsyInput = { question: string };
export type GypsyOutput = { cards: DrawnGypsyCard[]; reading: GypsyAI | null };

const DRAWS_PER_DAY = 5;

export async function drawGypsy(user: CurrentUser, rawQuestion: string): Promise<Reading> {
  const question = rawQuestion.replace(/\s+/g, " ").trim().slice(0, 200);
  if (question.length < 5) throw new UserFacingError("Escreva a sua pergunta.");

  const rl = await rateLimit(`gypsy-draw:${user.id}`, 6, 60);
  if (!rl.ok) throw new UserFacingError("Muitas tiragens seguidas. Respire e tente de novo em um minuto.");
  if ((await lockedDrawsToday(user.id, "GYPSY_DECK")) >= DRAWS_PER_DAY) {
    throw new UserFacingError("Você já tirou várias vezes hoje. Abra uma das tiragens que já fez ou volte amanhã.");
  }

  const output: GypsyOutput = { cards: drawGypsyCards(`gypsy:${user.id}:${Date.now()}:${Math.random()}`), reading: null };
  return prisma.reading.create({
    data: {
      userId: user.id,
      kind: "GYPSY_DECK",
      input: { question } satisfies GypsyInput,
      output: output as unknown as Prisma.InputJsonValue,
    },
  });
}

export async function openGypsy(user: CurrentUser, readingId: string): Promise<Reading> {
  const r = await prisma.reading.findFirst({ where: { id: readingId, userId: user.id, kind: "GYPSY_DECK" } });
  if (!r) throw new UserFacingError("Tiragem não encontrada.");
  const out = r.output as unknown as GypsyOutput;
  if (out.reading) return r;
  const { question } = r.input as unknown as GypsyInput;

  const rl = await rateLimit(`gypsy-open:${user.id}`, 5, 60);
  if (!rl.ok) throw new UserFacingError("Muitas requisições. Aguarde um instante e tente novamente.");

  const usageId = await reserveUsage(user, "GYPSY_DECK");
  try {
    const cardLines = out.cards.map(({ number, position }) => {
      const card = GYPSY_BY_NUMBER[number];
      return `${position}: ${card.number}. ${card.name} (${card.keywords.join(", ")}). ${card.meaning}`;
    });
    const reading = await generateJSON({
      track: { feature: "gypsy_deck", userId: user.id },
      system: gypsySystem,
      schema: GypsyAISchema,
      retries: 1,
      prompt: [userData("Pergunta", question, 200), ...aboutYouLines(user, ["amor", "focos"]), ...cardLines].join("\n"),
    });
    return await saveOpenedReading(r.id, usageId, { cards: out.cards, reading } satisfies GypsyOutput);
  } catch (error) {
    await refundUsage(usageId);
    throw error;
  }
}
