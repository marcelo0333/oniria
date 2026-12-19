import "server-only";

export type Place = { name: string; label: string; latitude: number; longitude: number; timezone: string };

type OpenMeteoResult = { name: string; admin1?: string; country?: string; latitude: number; longitude: number; timezone: string };

/** Busca cidades no Open-Meteo Geocoding (gratuito, sem chave) para obter latitude, longitude e fuso IANA. */
export async function geocodePlaces(query: string): Promise<Place[]> {
  const q = query.trim();
  if (q.length < 3) return [];
  try {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=6&language=pt&format=json`;
    const res = await fetch(url, { signal: AbortSignal.timeout(6000), next: { revalidate: 86400 } });
    if (!res.ok) return [];
    const data = (await res.json()) as { results?: OpenMeteoResult[] };
    return (data.results ?? []).map((r) => ({
      name: r.name,
      label: [r.name, r.admin1, r.country].filter(Boolean).join(", "),
      latitude: r.latitude,
      longitude: r.longitude,
      timezone: r.timezone,
    }));
  } catch {
    return [];
  }
}
