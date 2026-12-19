import { planetPositions, wholeSignHouse, type NatalChart } from "./astro";
import { signFromLongitude } from "./signs";

/**
 * O céu de um dia sobre o mapa de uma pessoa: os planetas rápidos de hoje (Lua, Sol, Mercúrio, Vênus, Marte)
 * fazendo aspecto com os pontos do mapa natal. Calculado sem IA; é a base do "Seu dia".
 */

/** Planetas que mudam de um dia para o outro, com a orbe usada para cada um. */
const FAST = [
  { key: "moon", name: "Lua", orb: 4, theme: "O humor e as emoções" },
  { key: "sun", name: "Sol", orb: 2, theme: "A sua energia e a sua vontade" },
  { key: "mercury", name: "Mercúrio", orb: 2, theme: "As conversas e as ideias" },
  { key: "venus", name: "Vênus", orb: 2, theme: "O afeto e o prazer" },
  { key: "mars", name: "Marte", orb: 2, theme: "O impulso e a coragem" },
] as const;

/** Pontos do mapa natal que recebem os trânsitos, e o que cada um representa. */
const NATAL_THEME: Record<string, string> = {
  Sol: "quem você é",
  Lua: "o que você sente",
  Mercúrio: "o seu jeito de pensar",
  Vênus: "o seu jeito de amar",
  Marte: "o seu jeito de agir",
  Júpiter: "onde você cresce",
  Saturno: "as suas responsabilidades",
  Ascendente: "o jeito como você se mostra",
  "Meio do Céu": "a sua carreira",
};

/** Pontos natais femininos em português (os outros levam "o seu"). */
const FEMININE = ["Lua", "Vênus"];
const withArticle = (point: string) => (FEMININE.includes(point) ? `a sua ${point}` : `o seu ${point}`);

const ASPECTS = [
  { type: "conjunção", angle: 0, verb: "acendem" },
  { type: "sextil", angle: 60, verb: "favorecem" },
  { type: "quadratura", angle: 90, verb: "testam" },
  { type: "trígono", angle: 120, verb: "favorecem" },
  { type: "oposição", angle: 180, verb: "puxam contra" },
] as const;

export type DailyTransit = {
  planet: string;
  point: string;
  /** o ponto natal com artigo: "o seu Sol", "a sua Vênus" */
  pointLabel: string;
  aspect: (typeof ASPECTS)[number]["type"];
  orb: number;
  tone: "fluido" | "tenso" | "intenso";
  /** frase pronta, sem IA: "As conversas e as ideias favorecem o seu jeito de amar." */
  hint: string;
};

export type DaySky = {
  date: string;
  moon: { signName: string; house?: number };
  transits: DailyTransit[];
};

const separation = (a: number, b: number) => {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
};

const toneOf = (type: DailyTransit["aspect"]): DailyTransit["tone"] =>
  type === "conjunção" ? "intenso" : type === "trígono" || type === "sextil" ? "fluido" : "tenso";

function natalPoints(chart: NatalChart) {
  const keys = ["sun", "moon", "mercury", "venus", "mars", "jupiter", "saturn"];
  const points = chart.planets
    .filter((p) => keys.includes(p.key) && (p.key !== "moon" || chart.hasExactTime)) // sem hora, a Lua natal pode variar ±6°
    .map((p) => ({ name: p.name, longitude: p.longitude }));
  if (chart.ascendant) points.push({ name: "Ascendente", longitude: chart.ascendant.longitude });
  if (chart.midheaven) points.push({ name: "Meio do Céu", longitude: chart.midheaven.longitude });
  return points;
}

/** `date` no formato YYYY-MM-DD; o céu é calculado ao meio-dia de Brasília. */
export function daySky(chart: NatalChart, date: string, limit = 5): DaySky {
  const today = planetPositions(new Date(`${date}T15:00:00Z`));
  const transits: DailyTransit[] = [];

  for (const fast of FAST) {
    const now = today.find((p) => p.key === fast.key)!;
    for (const point of natalPoints(chart)) {
      const distance = separation(now.longitude, point.longitude);
      for (const aspect of ASPECTS) {
        const orb = Math.abs(distance - aspect.angle);
        if (orb > fast.orb) continue;
        transits.push({
          planet: fast.name,
          point: point.name,
          pointLabel: withArticle(point.name),
          aspect: aspect.type,
          orb: Math.round(orb * 10) / 10,
          tone: toneOf(aspect.type),
          hint: `${fast.theme} ${aspect.verb} ${NATAL_THEME[point.name]}.`,
        });
        break;
      }
    }
  }
  // os mais exatos primeiro (a orbe é comparada em proporção à orbe máxima de cada planeta)
  const maxOrb = (planet: string) => FAST.find((f) => f.name === planet)!.orb;
  transits.sort((a, b) => a.orb / maxOrb(a.planet) - b.orb / maxOrb(b.planet));

  const moon = today.find((p) => p.key === "moon")!;
  return {
    date,
    moon: {
      signName: signFromLongitude(moon.longitude).name,
      house: chart.ascendant ? wholeSignHouse(moon.longitude, chart.ascendant.longitude) : undefined,
    },
    transits: transits.slice(0, limit),
  };
}

/** Texto compacto para o prompt da IA. */
export function daySkyText(sky: DaySky): string {
  const moonLine = `Lua de hoje em ${sky.moon.signName}${sky.moon.house ? `, passando pela casa ${sky.moon.house} do mapa` : ""}.`;
  if (sky.transits.length === 0) return `${moonLine}\nNenhum trânsito exato hoje: um dia de céu calmo para esta pessoa.`;
  const lines = sky.transits.map((t) => `- ${t.planet} de hoje em ${t.aspect} com ${t.point} natal (orbe ${t.orb}°)`);
  return [moonLine, "Trânsitos do dia sobre o mapa (mais exatos primeiro):", ...lines].join("\n");
}
