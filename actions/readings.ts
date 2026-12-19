"use server";

import { requireUser } from "@/lib/auth";
import { runReading, type ReadingResult } from "@/lib/reading-result";
import { generateSolarReturn } from "@/lib/services/solar-return";
import { generateAstralReading, generateFullAstralReading, generateCompatibility, generateNumerology, generateThreeCardTarot, getDailyTarot } from "@/lib/services/readings";
import { generateYearForecast } from "@/lib/services/year-forecast";
import { drawLoveTarot, unlockLoveTarot } from "@/lib/services/love-tarot";
import { drawYesNo, openYesNo } from "@/lib/services/yes-no-tarot";
import { drawGypsy, openGypsy } from "@/lib/services/gypsy-deck";
import { generatePersonalDay } from "@/lib/services/personal-day";
import { generateDreamReport } from "@/lib/services/dream-report";
import { FORECAST_YEAR } from "@/lib/mystic/year";

export async function astralAction(): Promise<ReadingResult> {
  const user = await requireUser();
  return runReading("astral", () => generateAstralReading(user), "/app/mapa-astral");
}

export async function fullAstralAction(): Promise<ReadingResult> {
  const user = await requireUser();
  return runReading("astral-completo", () => generateFullAstralReading(user), "/app/mapa-astral");
}

export async function dailyTarotAction(): Promise<ReadingResult> {
  const user = await requireUser();
  return runReading("tarot-diario", () => getDailyTarot(user), "/app/tarot");
}

export async function threeCardTarotAction(question: string): Promise<ReadingResult> {
  const user = await requireUser();
  return runReading("tarot-3", () => generateThreeCardTarot(user, question.trim().slice(0, 300) || undefined), "/app/tarot");
}

export async function compatibilityAction(a: string, b: string): Promise<ReadingResult> {
  const user = await requireUser();
  return runReading("compat", () => generateCompatibility(user, a, b), "/app/compatibilidade");
}

export async function numerologyAction(fullName: string, birthDate: string): Promise<ReadingResult> {
  const user = await requireUser();
  return runReading("numerologia", () => generateNumerology(user, fullName, birthDate), "/app/numerologia");
}

export async function solarReturnAction(): Promise<ReadingResult> {
  const user = await requireUser();
  return runReading("revolucao-solar", () => generateSolarReturn(user), "/app/revolucao-solar");
}

export async function yearForecastAction(): Promise<ReadingResult> {
  const user = await requireUser();
  return runReading("seu-ano", () => generateYearForecast(user, FORECAST_YEAR), "/app/seu-ano");
}

export async function drawLoveTarotAction(spread: string, name: string): Promise<ReadingResult> {
  const user = await requireUser();
  return runReading("tarot-amor-tirar", () => drawLoveTarot(user, spread, name), "/app/tarot-do-amor");
}

export async function unlockLoveTarotAction(id: string): Promise<ReadingResult> {
  const user = await requireUser();
  return runReading("tarot-amor-abrir", () => unlockLoveTarot(user, id), "/app/tarot-do-amor");
}

export async function drawYesNoAction(question: string): Promise<ReadingResult> {
  const user = await requireUser();
  return runReading("sim-ou-nao-tirar", () => drawYesNo(user, question), "/app/tarot");
}

export async function openYesNoAction(id: string): Promise<ReadingResult> {
  const user = await requireUser();
  return runReading("sim-ou-nao-abrir", () => openYesNo(user, id), "/app/tarot");
}

export async function drawGypsyAction(question: string): Promise<ReadingResult> {
  const user = await requireUser();
  return runReading("cigano-tirar", () => drawGypsy(user, question), "/app/baralho-cigano");
}

export async function openGypsyAction(id: string): Promise<ReadingResult> {
  const user = await requireUser();
  return runReading("cigano-abrir", () => openGypsy(user, id), "/app/baralho-cigano");
}

export async function personalDayAction(): Promise<ReadingResult> {
  const user = await requireUser();
  return runReading("seu-dia", () => generatePersonalDay(user), "/app");
}

export async function dreamReportAction(month: string): Promise<ReadingResult> {
  const user = await requireUser();
  return runReading("relatorio-sonhos", () => generateDreamReport(user, month), "/app/sonhos/relatorio");
}
