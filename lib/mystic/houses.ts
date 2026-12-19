import { signFromLongitude } from "./signs";
import { wholeSignHouse, type NatalChart } from "./astro";

/**
 * As 12 casas (por signos inteiros, como no resto do app) e os nodos lunares:
 * a parte calculada do mapa astral completo.
 */

/** O assunto de cada casa, pelo número. */
export const HOUSE_THEMES: Record<number, string> = {
  1: "Você e o seu jeito de chegar",
  2: "Dinheiro, valores e segurança",
  3: "Comunicação, estudos e irmãos",
  4: "Lar, família e raízes",
  5: "Prazer, criatividade e romance",
  6: "Rotina, trabalho e saúde",
  7: "Relações e parcerias",
  8: "Intimidade, crises e transformação",
  9: "Viagens, estudos e fé",
  10: "Carreira e reputação",
  11: "Amigos, grupos e projetos",
  12: "Inconsciente, descanso e espiritualidade",
};

export type HouseInfo = { house: number; theme: string; signName: string; planets: string[] };

/** As 12 casas do mapa: o signo de cada uma e os planetas que estão nela. Sem ascendente (sem hora), não há casas. */
export function chartHouses(chart: NatalChart): HouseInfo[] {
  if (!chart.ascendant) return [];
  const firstHouseStart = Math.floor(chart.ascendant.longitude / 30) * 30;
  return Array.from({ length: 12 }, (_, i) => {
    const house = i + 1;
    return {
      house,
      theme: HOUSE_THEMES[house],
      signName: signFromLongitude(firstHouseStart + i * 30 + 15).name,
      planets: chart.planets.filter((p) => p.house === house).map((p) => p.name),
    };
  });
}

export type LunarNodes = {
  north: { longitude: number; signName: string; degree: number; house?: number };
  south: { longitude: number; signName: string; degree: number; house?: number };
};

const norm = (d: number) => ((d % 360) + 360) % 360;

/**
 * Nodo lunar médio (o que a maioria dos sites de astrologia usa), pela fórmula de Meeus.
 * O nodo sul fica sempre do lado oposto do céu.
 */
export function lunarNodes(utc: Date, ascendantLongitude?: number): LunarNodes {
  const centuries = (utc.getTime() / 86400e3 + 2440587.5 - 2451545.0) / 36525; // séculos julianos desde J2000
  const north = norm(125.04452 - 1934.136261 * centuries + 0.0020708 * centuries ** 2 + centuries ** 3 / 450000);
  const south = norm(north + 180);
  const describe = (longitude: number) => ({
    longitude,
    signName: signFromLongitude(longitude).name,
    degree: Math.floor(longitude % 30),
    house: ascendantLongitude != null ? wholeSignHouse(longitude, ascendantLongitude) : undefined,
  });
  return { north: describe(north), south: describe(south) };
}
