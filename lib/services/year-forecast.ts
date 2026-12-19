import "server-only";
import { Prisma, type Reading } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { CurrentUser } from "@/lib/auth";
import { generateJSON } from "@/lib/ai";
import { aboutYouLines } from "@/lib/about-you";
import { YearForecastAISchema, yearForecastSystem, type YearForecastAI } from "@/lib/prompts";
import { refundUsage, reserveUsage } from "@/lib/usage";
import { rateLimit } from "@/lib/rate-limit";
import { computeNatalChart, type NatalChart } from "@/lib/mystic/astro";
import { yearSky, yearSkyText, type YearSky } from "@/lib/mystic/transits";
import { numerology, NUMBER_MEANING } from "@/lib/mystic/numerology";
import { UserFacingError } from "./errors";

export type YearForecastOutput = { year: number; sky: YearSky; personalYear: number; reading: YearForecastAI };

function natalOf(user: CurrentUser): NatalChart {
  if (!user.birthDate) throw new UserFacingError("Informe sua data de nascimento no perfil para calcular a previsão do ano.");
  return computeNatalChart({ date: user.birthDate, time: user.birthTime, latitude: user.birthLat, longitude: user.birthLon, timeZone: user.birthTz });
}

/** Ano pessoal (numerologia) no ano da previsão. */
export const personalYearOf = (birthDate: string, year: number) => numerology("x", birthDate, new Date(Date.UTC(year, 5, 1))).personalYear;

/** Céu do ano calculado (grátis, sem IA): usado na prévia e no prompt. */
export function yearPreview(user: CurrentUser, year: number) {
  const natal = natalOf(user);
  return { natal, sky: yearSky(natal, year), personalYear: personalYearOf(user.birthDate!, year) };
}

export const findYearForecast = (userId: string, year: number) =>
  prisma.reading.findFirst({ where: { userId, kind: "YEAR_FORECAST", input: { path: ["year"], equals: year } }, orderBy: { createdAt: "desc" } });

export async function generateYearForecast(user: CurrentUser, year: number): Promise<Reading> {
  const existing = await findYearForecast(user.id, year);
  if (existing) return existing; // já pago: não cobra duas vezes o mesmo ano
  const { natal, sky, personalYear } = yearPreview(user, year);
  const rl = await rateLimit(`year:${user.id}`, 3, 60);
  if (!rl.ok) throw new UserFacingError("Muitas requisições. Aguarde um instante e tente novamente.");
  const usageId = await reserveUsage(user, "YEAR_FORECAST");
  try {
    const n = (k: string) => natal.planets.find((p) => p.key === k)!;
    const reading = await generateJSON({
      track: { feature: "year_forecast", userId: user.id },
      system: yearForecastSystem,
      schema: YearForecastAISchema,
      prompt: [
        `Nome: ${user.name.split(" ")[0]}`,
        ...aboutYouLines(user, ["focos", "amor"]),
        `Ano da previsão: ${year}`,
        `Mapa natal: Sol em ${n("sun").signName}, Lua em ${n("moon").signName}${natal.hasExactTime ? "" : " (aproximada)"}, Vênus em ${n("venus").signName}, Marte em ${n("mars").signName}${natal.ascendant ? `, Ascendente em ${natal.ascendant.signName}` : " (sem hora/local de nascimento: sem ascendente e casas)"}`,
        `Ano pessoal na numerologia: ${personalYear} (${NUMBER_MEANING[personalYear] ?? ""})`,
        `Céu de ${year} para esta pessoa:`,
        yearSkyText(sky),
      ].join("\n"),
    });
    const output: YearForecastOutput = { year, sky, personalYear, reading };
    return await prisma.reading.create({
      data: { userId: user.id, kind: "YEAR_FORECAST", input: { year } as Prisma.InputJsonValue, output: output as unknown as Prisma.InputJsonValue },
    });
  } catch (error) {
    await refundUsage(usageId);
    throw error;
  }
}
