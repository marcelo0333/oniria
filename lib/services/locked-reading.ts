import "server-only";
import { Prisma, type Reading, type ReadingKind } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { refundUsage } from "@/lib/usage";

/**
 * Leituras em duas etapas (tarot do amor, sim ou não, baralho cigano):
 * 1. tirar as cartas é grátis e grava a leitura com `reading: null`;
 * 2. abrir consome um uso e grava a parte escrita pela IA.
 */

/** Quantas tiragens ainda fechadas a pessoa fez nas últimas 24 horas (para não tirar até sair o que quer). */
export function lockedDrawsToday(userId: string, kind: ReadingKind): Promise<number> {
  const since = new Date(Date.now() - 86400e3);
  return prisma.reading.count({ where: { userId, kind, createdAt: { gte: since }, output: { path: ["reading"], equals: Prisma.JsonNull } } });
}

/**
 * Grava a leitura aberta, mas só se ela ainda estiver fechada.
 * Se duas abas abrirem a mesma tiragem ao mesmo tempo, só a primeira grava e a outra devolve o uso.
 */
export async function saveOpenedReading(readingId: string, usageId: string, output: object): Promise<Reading> {
  const { count } = await prisma.reading.updateMany({
    where: { id: readingId, output: { path: ["reading"], equals: Prisma.JsonNull } },
    data: { output: output as Prisma.InputJsonValue },
  });
  if (count === 0) await refundUsage(usageId);
  return (await prisma.reading.findUnique({ where: { id: readingId } }))!;
}
