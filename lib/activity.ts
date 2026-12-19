import "server-only";
import { prisma } from "./prisma";
import { todayBR } from "./dates";
import { logger } from "./logger";

/**
 * Marca que a pessoa abriu o app: atualiza `lastSeenAt` (no máximo a cada 10 min) e registra o dia
 * em ActiveDay, base dos usuários ativos por dia, semana e mês no painel admin.
 */
export async function touchActivity(user: { id: string; lastSeenAt: Date | null }) {
  const now = new Date();
  if (user.lastSeenAt && now.getTime() - user.lastSeenAt.getTime() < 10 * 60_000 && todayBR(user.lastSeenAt) === todayBR(now)) return;
  try {
    await prisma.$transaction([
      prisma.user.update({ where: { id: user.id }, data: { lastSeenAt: now } }),
      prisma.activeDay.createMany({ data: [{ userId: user.id, day: todayBR(now) }], skipDuplicates: true }),
    ]);
  } catch (error) {
    logger.warn("Falha ao registrar atividade", { error: error instanceof Error ? error.message : String(error) });
  }
}
