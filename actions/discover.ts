"use server";

import { headers } from "next/headers";
import { BirthFieldsSchema, normalizeBirthData } from "@/lib/birth";
import { geocodePlaces, type Place } from "@/lib/geocode";
import { rateLimit } from "@/lib/rate-limit";
import { natalChartOf, signsOf } from "@/lib/quiz";
import type { NatalChart } from "@/lib/mystic/astro";

/** O questionário de /descobrir roda sem conta: os limites são por IP. */
async function visitorKey(prefix: string) {
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  return `${prefix}:${ip}`;
}

/** Busca de cidade para quem ainda não tem conta. */
export async function searchPlacesForVisitor(query: string): Promise<Place[]> {
  const rl = await rateLimit(await visitorKey("geo-visitor"), 20, 60);
  if (!rl.ok) return [];
  return geocodePlaces(query);
}

export type BigThreeResult =
  | { ok: true; sun: string; moon: string; ascendant: string | null; chart: NatalChart }
  | { ok: false; errors: Record<string, string[] | undefined> };

/** Calcula o mapa (para desenhar a roda) e o Sol, a Lua e o ascendente, no meio do questionário. Não grava nada. */
export async function previewBigThree(fields: Record<string, string>): Promise<BigThreeResult> {
  const parsed = BirthFieldsSchema.safeParse(fields);
  if (!parsed.success) return { ok: false, errors: parsed.error.flatten().fieldErrors };
  const birth = normalizeBirthData(parsed.data, { requireDate: true });
  if ("errors" in birth) return { ok: false, errors: birth.errors };

  const chart = natalChartOf({ ...birth.data, birthDate: birth.data.birthDate! });
  const { sun, moon, ascendant } = signsOf(chart);
  return { ok: true, sun: sun.slug, moon: moon.slug, ascendant: ascendant?.slug ?? null, chart };
}
