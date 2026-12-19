import "server-only";
import type { Prisma, Reading } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { CurrentUser } from "@/lib/auth";
import { generateJSON, userData } from "@/lib/ai";
import { aboutYouLines } from "@/lib/about-you";
import { DreamReportAISchema, dreamReportSystem, type DreamReportAI } from "@/lib/prompts";
import { rateLimit } from "@/lib/rate-limit";
import { effectivePlan, PLANS } from "@/lib/plans";
import { todayBR } from "@/lib/dates";
import { emotionLabel, typeLabel } from "@/lib/constants";
import { DREAM_SYMBOLS } from "@/lib/mystic/symbols";
import { UserFacingError } from "./errors";

/**
 * Relatório mensal dos sonhos (assinantes): os números do mês são calculados sem IA
 * (quantos sonhos, emoções, fases da Lua, símbolos que voltam); a IA lê os sonhos juntos.
 * Num mês ainda em andamento, o relatório pode ser refeito quando chegam sonhos novos.
 */

/** Mínimo de sonhos no mês para o relatório fazer sentido. */
export const MIN_DREAMS_FOR_REPORT = 3;

export type DreamReportInput = { month: string };
export type DreamReportOutput = { stats: DreamMonthStats; reading: DreamReportAI };

type Count = { label: string; count: number };

export type DreamMonthStats = {
  month: string; // YYYY-MM
  count: number;
  emotions: Count[];
  types: Count[];
  moonPhases: Count[];
  symbols: (Count & { slug: string })[];
};

// ───────── Meses ─────────

const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;
export const isMonth = (value: string | undefined): value is string => !!value && MONTH_PATTERN.test(value);

export const currentMonth = () => todayBR().slice(0, 7);

/** Início e fim do mês no horário de Brasília (meia-noite em Brasília = 03:00 UTC). */
function monthRange(month: string) {
  const [year, m] = month.split("-").map(Number);
  return { start: new Date(Date.UTC(year, m - 1, 1, 3)), end: new Date(Date.UTC(year, m, 1, 3)) };
}

/** "dezembro de 2026" */
export function monthLabel(month: string): string {
  const [year, m] = month.split("-").map(Number);
  return new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(year, m - 1, 15)));
}

/** Os meses (dos últimos 12) em que a pessoa contou algum sonho, do mais recente para o mais antigo. */
export async function monthsWithDreams(userId: string): Promise<{ month: string; count: number }[]> {
  const since = new Date(Date.now() - 366 * 86400e3);
  const dreams = await prisma.dream.findMany({ where: { userId, createdAt: { gte: since } }, select: { createdAt: true } });
  const counts = new Map<string, number>();
  for (const { createdAt } of dreams) {
    const month = todayBR(createdAt).slice(0, 7);
    counts.set(month, (counts.get(month) ?? 0) + 1);
  }
  return [...counts.entries()].sort(([a], [b]) => b.localeCompare(a)).map(([month, count]) => ({ month, count }));
}

// ───────── Números do mês (sem IA) ─────────

const dreamsOfMonth = (userId: string, month: string) => {
  const { start, end } = monthRange(month);
  return prisma.dream.findMany({
    where: { userId, createdAt: { gte: start, lt: end } },
    orderBy: { createdAt: "asc" },
    select: { title: true, description: true, emotion: true, type: true, moonPhase: true, createdAt: true },
  });
};

type MonthDream = Awaited<ReturnType<typeof dreamsOfMonth>>[number];

function topCounts(values: string[], take = 3): Count[] {
  const counts = new Map<string, number>();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, take).map(([label, count]) => ({ label, count }));
}

const withoutAccents = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** Símbolos do dicionário que aparecem no título ou na descrição dos sonhos (conta uma vez por sonho). */
function recurringSymbols(dreams: MonthDream[]) {
  const texts = dreams.map((d) => withoutAccents(`${d.title} ${d.description}`));
  return DREAM_SYMBOLS
    .map((symbol) => {
      const words = [withoutAccents(symbol.name), symbol.slug];
      const count = texts.filter((text) => words.some((word) => new RegExp(`\\b${word}`).test(text))).length;
      return { label: symbol.name, slug: symbol.slug, count };
    })
    .filter((s) => s.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);
}

function statsOf(month: string, dreams: MonthDream[]): DreamMonthStats {
  return {
    month,
    count: dreams.length,
    emotions: topCounts(dreams.map((d) => emotionLabel(d.emotion))),
    types: topCounts(dreams.map((d) => typeLabel(d.type))),
    // "Lua Cheia em Escorpião" → "Lua Cheia"
    moonPhases: topCounts(dreams.filter((d) => d.moonPhase).map((d) => d.moonPhase!.split(" em ")[0])),
    symbols: recurringSymbols(dreams),
  };
}

export async function monthStats(userId: string, month: string): Promise<DreamMonthStats> {
  return statsOf(month, await dreamsOfMonth(userId, month));
}

// ───────── Relatório (IA) ─────────

/** O relatório mais recente do mês, se já existe. */
export const findDreamReport = (userId: string, month: string) =>
  prisma.reading.findFirst({ where: { userId, kind: "DREAM_REPORT", input: { path: ["month"], equals: month } }, orderBy: { createdAt: "desc" } });

export async function generateDreamReport(user: CurrentUser, month: string): Promise<Reading> {
  if (!isMonth(month) || month > currentMonth()) throw new UserFacingError("Escolha um mês válido.");
  if (!PLANS[effectivePlan(user)].limits.dreamReport) throw new UserFacingError("O relatório do mês faz parte do plano Místico.");

  const dreams = await dreamsOfMonth(user.id, month);
  if (dreams.length < MIN_DREAMS_FOR_REPORT) throw new UserFacingError(`O relatório precisa de pelo menos ${MIN_DREAMS_FOR_REPORT} sonhos no mês.`);

  // já existe um relatório com todos os sonhos do mês: não gera de novo
  const existing = await findDreamReport(user.id, month);
  if (existing && (existing.output as unknown as DreamReportOutput).stats.count === dreams.length) return existing;

  const rl = await rateLimit(`dream-report:${user.id}`, 3, 60);
  if (!rl.ok) throw new UserFacingError("Muitas requisições. Aguarde um instante e tente novamente.");

  const stats = statsOf(month, dreams);
  const reading = await generateJSON({
    track: { feature: "dream_report", userId: user.id },
    system: dreamReportSystem,
    schema: DreamReportAISchema,
    retries: 1,
    prompt: [
      `Mês: ${monthLabel(month)}. ${stats.count} sonhos.`,
      ...aboutYouLines(user, ["sonhos"]),
      `Emoções mais frequentes: ${stats.emotions.map((e) => `${e.label} (${e.count})`).join(", ")}.`,
      stats.symbols.length ? `Símbolos que voltam: ${stats.symbols.map((s) => `${s.label} (${s.count})`).join(", ")}.` : "",
      "Sonhos, em ordem:",
      ...dreams.slice(-40).map((d, i) => `${i + 1}. ${userData("Sonho", `${d.title.slice(0, 80)}: ${d.description}`, 480)} Emoção: ${emotionLabel(d.emotion)}.`),
    ].filter(Boolean).join("\n"),
  });

  return prisma.reading.create({
    data: {
      userId: user.id,
      kind: "DREAM_REPORT",
      input: { month } satisfies DreamReportInput,
      output: { stats, reading } satisfies DreamReportOutput as unknown as Prisma.InputJsonValue,
    },
  });
}
