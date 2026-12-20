import * as z from "zod";
import type { Prisma } from "@prisma/client";
import { BirthFieldsSchema, normalizeBirthData, sunSignOf } from "./birth";
import { computeNatalChart, type NatalChart } from "./mystic/astro";
import { getSign, type Sign } from "./mystic/signs";
import { DREAM_RECALL, LIFE_FOCUS, LOVE_STATUSES, MAX_FOCUS, TREATMENTS, valuesOf } from "./about-you";

/**
 * O questionário de /descobrir: a pessoa responde antes de ter conta, vê o próprio
 * Sol, Lua e ascendente no meio do caminho e, ao criar a conta, as respostas vão junto.
 */

/** As respostas como o navegador guarda e manda no cadastro (campo escondido "quiz", em JSON). */
export const QuizAnswersSchema = BirthFieldsSchema.extend({
  treatment: z.enum(valuesOf(TREATMENTS)).optional(),
  loveStatus: z.enum(valuesOf(LOVE_STATUSES)).optional(),
  lifeFocus: z.array(z.enum(valuesOf(LIFE_FOCUS))).max(MAX_FOCUS).optional(),
  dreamRecall: z.enum(valuesOf(DREAM_RECALL)).optional(),
});

export type QuizAnswers = z.infer<typeof QuizAnswersSchema>;

export type BigThree = { sun: Sign; moon: Sign; ascendant: Sign | null };

type BirthForChart = { birthDate: string; birthTime?: string | null; birthLat?: number | null; birthLon?: number | null; birthTz?: string | null };

export function natalChartOf(birth: BirthForChart): NatalChart {
  return computeNatalChart({ date: birth.birthDate, time: birth.birthTime, latitude: birth.birthLat, longitude: birth.birthLon, timeZone: birth.birthTz || "America/Sao_Paulo" });
}

/** Sol, Lua e ascendente de um mapa já calculado (o ascendente só existe com hora e cidade). */
export function signsOf(chart: NatalChart): BigThree {
  const signOf = (key: string) => getSign(chart.planets.find((p) => p.key === key)!.sign)!;
  return { sun: signOf("sun"), moon: signOf("moon"), ascendant: chart.ascendant ? getSign(chart.ascendant.sign)! : null };
}

export const bigThreeOf = (birth: BirthForChart): BigThree => signsOf(natalChartOf(birth));

/**
 * O que gravar na conta nova a partir das respostas do questionário.
 * Respostas inválidas são ignoradas (a pessoa completa depois, no perfil): o cadastro nunca falha por causa delas.
 */
export function quizToUserData(json: unknown): Partial<Prisma.UserCreateInput> {
  if (typeof json !== "string" || !json) return {};
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    return {};
  }
  const parsed = QuizAnswersSchema.safeParse(raw);
  if (!parsed.success) return {};

  const { treatment, loveStatus, lifeFocus, dreamRecall, ...birthFields } = parsed.data;
  const birth = normalizeBirthData(birthFields);
  const birthData = "data" in birth && birth.data.birthDate ? { ...birth.data, sunSign: sunSignOf(birth.data) } : {};

  return {
    ...birthData,
    treatment,
    loveStatus,
    lifeFocus: lifeFocus ?? [],
    dreamRecall,
    // quem fez o questionário já passou pela trilha: o painel não pede de novo
    onboardedAt: new Date(),
  };
}
