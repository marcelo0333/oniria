import "server-only";
import { Prisma, type Reading } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { CurrentUser } from "@/lib/auth";
import { generateJSON, userData } from "@/lib/ai";
import { aboutYouLines } from "@/lib/about-you";
import { LoveTarotAISchema, loveTarotSystem, type LoveTarotAI } from "@/lib/prompts";
import { refundUsage, reserveUsage } from "@/lib/usage";
import { rateLimit } from "@/lib/rate-limit";
import { drawCards, type DrawnCard } from "@/lib/mystic/tarot";
import { LOVE_SPREAD_BY_SLUG, loveMeaning } from "@/lib/mystic/love-tarot";
import { skyOfTheMoment } from "@/lib/mystic/astro";
import { UserFacingError } from "./errors";
import { lockedDrawsToday, saveOpenedReading } from "./locked-reading";

/**
 * Tarot do amor em duas etapas:
 * 1. tirar as cartas é grátis (sem IA, custo zero) e revela a primeira carta com o significado amoroso tradicional;
 * 2. desbloquear consome 1 uso (cota do plano ou crédito avulso) e gera a leitura completa por IA.
 */
export type LoveTarotOutput = { cards: DrawnCard[]; reading: LoveTarotAI | null };
export type LoveTarotInput = { spread: string; name: string | null };

const json = (v: unknown) => v as Prisma.InputJsonValue;

export async function drawLoveTarot(user: CurrentUser, spreadSlug: string, name?: string): Promise<Reading> {
  const spread = LOVE_SPREAD_BY_SLUG[spreadSlug];
  if (!spread) throw new UserFacingError("Escolha uma das perguntas.");
  const rl = await rateLimit(`love-draw:${user.id}`, 6, 60);
  if (!rl.ok) throw new UserFacingError("Muitas tiragens seguidas. Respire e tente de novo em um minuto.");
  // evita “re-tirar até sair o que quer”: no máximo 5 tiragens fechadas por dia
  if ((await lockedDrawsToday(user.id, "LOVE_TAROT")) >= 5) throw new UserFacingError("Você já tirou várias cartas hoje. As cartas pedem calma: abra uma das tiragens que já fez ou volte amanhã.");
  const cards = drawCards(`love:${user.id}:${Date.now()}:${Math.random()}`, 3, spread.positions);
  const clean = name?.replace(/[^\p{L}\p{M} '-]/gu, "").trim().slice(0, 40) || null;
  return prisma.reading.create({
    data: { userId: user.id, kind: "LOVE_TAROT", input: json({ spread: spread.slug, name: clean } satisfies LoveTarotInput), output: json({ cards, reading: null } satisfies LoveTarotOutput) },
  });
}

export async function unlockLoveTarot(user: CurrentUser, readingId: string): Promise<Reading> {
  const r = await prisma.reading.findFirst({ where: { id: readingId, userId: user.id, kind: "LOVE_TAROT" } });
  if (!r) throw new UserFacingError("Tiragem não encontrada.");
  const out = r.output as unknown as LoveTarotOutput;
  if (out.reading) return r;
  const input = r.input as unknown as LoveTarotInput;
  const spread = LOVE_SPREAD_BY_SLUG[input.spread];
  const rl = await rateLimit(`love-unlock:${user.id}`, 5, 60);
  if (!rl.ok) throw new UserFacingError("Muitas requisições. Aguarde um instante e tente novamente.");
  const usageId = await reserveUsage(user, "LOVE_TAROT");
  try {
    const reading = await generateJSON({
      track: { feature: "love_tarot", userId: user.id },
      system: loveTarotSystem,
      schema: LoveTarotAISchema,
      retries: 1,
      prompt: [
        `Pergunta: ${spread.question}`,
        input.name ? userData("Nome da outra pessoa", input.name, 40) : "Sem nome informado.",
        ...aboutYouLines(user, ["amor"]),
        `Clima astral: ${skyOfTheMoment(new Date()).text}`,
        ...out.cards.map((d) => `${d.position}: ${d.card.name}${d.reversed ? " (invertida)" : ""} — no amor: ${loveMeaning(d.card.id, d.reversed)}`),
      ].join("\n"),
    });
    return await saveOpenedReading(r.id, usageId, { cards: out.cards, reading } satisfies LoveTarotOutput);
  } catch (error) {
    await refundUsage(usageId);
    throw error;
  }
}
