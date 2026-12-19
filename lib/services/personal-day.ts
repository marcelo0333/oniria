import "server-only";
import type { Prisma, Reading } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { CurrentUser } from "@/lib/auth";
import { generateJSON } from "@/lib/ai";
import { aboutYouLines } from "@/lib/about-you";
import { PersonalDayAISchema, personalDaySystem, type PersonalDayAI } from "@/lib/prompts";
import { rateLimit } from "@/lib/rate-limit";
import { effectivePlan, PLANS } from "@/lib/plans";
import { todayBR } from "@/lib/dates";
import { daySky, daySkyText, type DaySky } from "@/lib/mystic/daily-transits";
import { userChart } from "./readings";
import { UserFacingError } from "./errors";

/**
 * "Seu dia": o horóscopo de hoje escrito a partir dos trânsitos sobre o mapa da pessoa.
 * Faz parte da assinatura (sem cota): uma leitura por dia, guardada para não gerar de novo.
 * No plano grátis a pessoa vê só os trânsitos calculados (`daySky`), sem custo de IA.
 */
export type PersonalDayInput = { date: string };
export type PersonalDayOutput = { sky: DaySky; reading: PersonalDayAI };

export const findPersonalDay = (userId: string, date: string) =>
  prisma.reading.findFirst({ where: { userId, kind: "PERSONAL_DAY", input: { path: ["date"], equals: date } } });

export async function generatePersonalDay(user: CurrentUser): Promise<Reading> {
  const date = todayBR();
  const existing = await findPersonalDay(user.id, date);
  if (existing) return existing;

  if (!PLANS[effectivePlan(user)].limits.personalDay) throw new UserFacingError("O Seu dia lido no seu mapa faz parte do plano Místico.");
  const chart = userChart(user);
  if (!chart) throw new UserFacingError("Informe sua data de nascimento no perfil para ler o seu dia.");

  const rl = await rateLimit(`personal-day:${user.id}`, 3, 60);
  if (!rl.ok) throw new UserFacingError("Muitas requisições. Aguarde um instante e tente novamente.");

  const sky = daySky(chart, date);
  const reading = await generateJSON({
    track: { feature: "personal_day", userId: user.id },
    system: personalDaySystem,
    schema: PersonalDayAISchema,
    retries: 1,
    prompt: [`Nome: ${user.name.split(" ")[0]}`, ...aboutYouLines(user, ["focos", "amor"]), `Data: ${date}`, daySkyText(sky)].join("\n"),
  });

  // dois cliques ao mesmo tempo: se outra requisição já gravou o dia, fica a que chegou primeiro
  const again = await findPersonalDay(user.id, date);
  if (again) return again;
  return prisma.reading.create({
    data: {
      userId: user.id,
      kind: "PERSONAL_DAY",
      input: { date } satisfies PersonalDayInput,
      output: { sky, reading } satisfies PersonalDayOutput as unknown as Prisma.InputJsonValue,
    },
  });
}
