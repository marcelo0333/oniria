"use server";

import { requireUser } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import { geocodePlaces, type Place } from "@/lib/geocode";

/** Busca de cidade para quem está logado (perfil, dados do par). */
export async function searchPlaces(query: string): Promise<Place[]> {
  const user = await requireUser();
  const rl = await rateLimit(`geo:${user.id}`, 30, 60);
  if (!rl.ok) return [];
  return geocodePlaces(query);
}
