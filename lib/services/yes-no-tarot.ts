import "server-only";
import type { Prisma, Reading } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { CurrentUser } from "@/lib/auth";
import { generateJSON, userData } from "@/lib/ai";
import { YesNoAISchema, yesNoSystem, type YesNoAI } from "@/lib/prompts";
import { refundUsage, reserveUsage } from "@/lib/usage";
import { rateLimit } from "@/lib/rate-limit";
import { drawCards, type DrawnCard } from "@/lib/mystic/tarot";
import { ANSWER_LABEL, YES_NO_DRAWS_PER_DAY, yesNoAnswer, type YesNoAnswer } from "@/lib/mystic/yes-no";
import { UserFacingError } from "./errors";
import { lockedDrawsToday, saveOpenedReading } from "./locked-reading";

/**
 * Tarot sim ou não:
 * 1. a pessoa escreve a pergunta e tira uma carta: a carta e a resposta tradicional saem de graça (sem IA);
 * 2. abrir a leitura consome 1 uso e a IA explica o porquê para aquela pergunta.
 */
export type YesNoInput = { question: string };
export type YesNoOutput = { card: DrawnCard; answer: YesNoAnswer; reading: YesNoAI | null };

export async function drawYesNo(user: CurrentUser, rawQuestion: string): Promise<Reading> {
  const question = rawQuestion.replace(/\s+/g, " ").trim().slice(0, 200);
  if (question.length < 5) throw new UserFacingError("Escreva a sua pergunta.");

  const rl = await rateLimit(`yes-no-draw:${user.id}`, 6, 60);
  if (!rl.ok) throw new UserFacingError("Muitas perguntas seguidas. Respire e tente de novo em um minuto.");
  if ((await lockedDrawsToday(user.id, "YES_NO_TAROT")) >= YES_NO_DRAWS_PER_DAY) {
    throw new UserFacingError("Você já fez muitas perguntas hoje. Perguntar de novo não muda a resposta: volte amanhã.");
  }

  const [card] = drawCards(`yes-no:${user.id}:${Date.now()}:${Math.random()}`, 1);
  const output: YesNoOutput = { card, answer: yesNoAnswer(card.card.id, card.reversed), reading: null };
  return prisma.reading.create({
    data: {
      userId: user.id,
      kind: "YES_NO_TAROT",
      input: { question } satisfies YesNoInput,
      output: output as unknown as Prisma.InputJsonValue,
    },
  });
}

export async function openYesNo(user: CurrentUser, readingId: string): Promise<Reading> {
  const r = await prisma.reading.findFirst({ where: { id: readingId, userId: user.id, kind: "YES_NO_TAROT" } });
  if (!r) throw new UserFacingError("Pergunta não encontrada.");
  const out = r.output as unknown as YesNoOutput;
  if (out.reading) return r;
  const { question } = r.input as unknown as YesNoInput;

  const rl = await rateLimit(`yes-no-open:${user.id}`, 5, 60);
  if (!rl.ok) throw new UserFacingError("Muitas requisições. Aguarde um instante e tente novamente.");

  const usageId = await reserveUsage(user, "YES_NO_TAROT");
  try {
    const { card, reversed } = out.card;
    const reading = await generateJSON({
      track: { feature: "yes_no_tarot", userId: user.id },
      system: yesNoSystem,
      schema: YesNoAISchema,
      retries: 1,
      prompt: [
        userData("Pergunta", question, 200),
        `Carta: ${card.name}${reversed ? " (invertida)" : ""}. Palavras-chave: ${card.keywords.join(", ")}.`,
        `Significado tradicional: ${reversed ? card.reversed : card.upright}`,
        `Resposta da carta: ${ANSWER_LABEL[out.answer]}`,
      ].join("\n"),
    });
    return await saveOpenedReading(r.id, usageId, { ...out, reading } satisfies YesNoOutput);
  } catch (error) {
    await refundUsage(usageId);
    throw error;
  }
}
