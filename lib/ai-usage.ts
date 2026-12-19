import "server-only";
import { prisma } from "./prisma";
import { getSettings } from "./admin/settings";
import { logger } from "./logger";

export type AiFeature = "dream" | "astral" | "astral_full" | "tarot_daily" | "tarot_three" | "compatibility" | "numerology" | "solar_return" | "year_forecast" | "love_tarot" | "couple_map" | "couple_images" | "yes_no_tarot" | "gypsy_deck" | "personal_day" | "dream_report" | "horoscope" | "image";
export type AiTrack = { feature: AiFeature; userId?: string | null };

/** Registra uma chamada de IA com o custo estimado pelas premissas atuais. Nunca derruba a requisição. */
export async function recordAiCall(track: AiTrack | undefined, call: { provider: string; model: string; inputTokens?: number; outputTokens?: number; images?: number; durationMs: number; ok: boolean }) {
  if (!track) return;
  try {
    const s = await getSettings();
    const inputTokens = call.inputTokens ?? 0;
    const outputTokens = call.outputTokens ?? 0;
    const costUsd = (inputTokens * s.aiInputUsdPerM + outputTokens * s.aiOutputUsdPerM) / 1e6 + (call.images ?? 0) * s.imageUsd;
    await prisma.aiCall.create({
      data: { feature: track.feature, userId: track.userId ?? null, provider: call.provider, model: call.model, inputTokens, outputTokens, costUsd, durationMs: Math.round(call.durationMs), ok: call.ok },
    });
  } catch (error) {
    logger.warn("Falha ao registrar uso de IA", { error: error instanceof Error ? error.message : String(error) });
  }
}
