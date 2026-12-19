import type { NatalChart } from "./astro";

/**
 * Sinastria: os aspectos entre os planetas de uma pessoa e os da outra.
 * Calculada sem IA; a IA só interpreta o resultado.
 */

/** Pontos de cada mapa que entram na comparação. */
const POINTS = ["sun", "moon", "mercury", "venus", "mars", "jupiter", "saturn"] as const;

const ASPECTS = [
  { type: "conjunção", angle: 0, orb: 7 },
  { type: "sextil", angle: 60, orb: 4 },
  { type: "quadratura", angle: 90, orb: 6 },
  { type: "trígono", angle: 120, orb: 6 },
  { type: "oposição", angle: 180, orb: 7 },
] as const;

type AspectType = (typeof ASPECTS)[number]["type"];

export type SynastryAspect = {
  /** planeta da primeira pessoa (quem pediu a leitura) */
  a: string;
  /** planeta da segunda pessoa */
  b: string;
  type: AspectType;
  orb: number;
  /** fluido (trígono, sextil), tenso (quadratura, oposição) ou intenso (conjunção) */
  tone: "fluido" | "tenso" | "intenso";
};

export type SynastryArea = "atracao" | "emocoes" | "conversa" | "futuro";

export const AREA_LABEL: Record<SynastryArea, string> = {
  atracao: "Atração",
  emocoes: "Emoções",
  conversa: "Conversa",
  futuro: "Longo prazo",
};

/**
 * Quais pares de planetas falam de cada área. A ordem não importa (Vênus de um com Marte do outro,
 * ou Marte de um com Vênus do outro, contam igual).
 */
const AREA_PAIRS: Record<SynastryArea, [string, string][]> = {
  atracao: [["venus", "mars"], ["mars", "mars"], ["venus", "venus"], ["sun", "venus"], ["moon", "mars"]],
  emocoes: [["moon", "moon"], ["sun", "moon"], ["moon", "venus"], ["moon", "saturn"]],
  conversa: [["mercury", "mercury"], ["sun", "mercury"], ["moon", "mercury"], ["mercury", "venus"]],
  futuro: [["sun", "saturn"], ["venus", "saturn"], ["sun", "jupiter"], ["venus", "jupiter"], ["sun", "sun"]],
};

export type Synastry = {
  aspects: SynastryAspect[];
  /** 0 a 100 por área */
  scores: Record<SynastryArea, number>;
  /** média das áreas */
  overall: number;
};

const separation = (a: number, b: number) => {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
};

const toneOf = (type: AspectType): SynastryAspect["tone"] => {
  if (type === "conjunção") return "intenso";
  if (type === "trígono" || type === "sextil") return "fluido";
  return "tenso";
};

/**
 * Pontuação de uma área: começa em 55 e cada aspecto relevante soma ou subtrai, pesando mais quanto mais exato.
 * Saturno em conjunção é compromisso, não paixão: conta como tenso para as emoções e como positivo para o longo prazo.
 */
function scoreArea(area: SynastryArea, aspects: SynastryAspect[], keyOf: (name: string) => string): number {
  const pairs = AREA_PAIRS[area];
  let score = 55;
  for (const aspect of aspects) {
    const a = keyOf(aspect.a);
    const b = keyOf(aspect.b);
    const matches = pairs.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
    if (!matches) continue;

    const exactness = 1 - aspect.orb / 8; // 1 = exato, perto de 0 = no limite da orbe
    const involvesSaturn = a === "saturn" || b === "saturn";
    let weight: number;
    if (aspect.tone === "fluido") weight = 12;
    else if (aspect.tone === "intenso") weight = involvesSaturn && area !== "futuro" ? -6 : 14;
    else weight = area === "atracao" ? 4 : -9; // tensão também acende a atração
    score += weight * exactness;
  }
  return Math.round(Math.min(97, Math.max(18, score)));
}

export function synastry(first: NatalChart, second: NatalChart): Synastry {
  const nameToKey = new Map(first.planets.map((p) => [p.name, p.key]));
  const keyOf = (name: string) => nameToKey.get(name) ?? name;

  const pick = (chart: NatalChart) => chart.planets.filter((p) => (POINTS as readonly string[]).includes(p.key));
  const aspects: SynastryAspect[] = [];

  for (const p of pick(first)) {
    for (const q of pick(second)) {
      // sem hora de nascimento a Lua pode estar até ~6° fora; ainda assim entra, com a orbe normal
      const distance = separation(p.longitude, q.longitude);
      for (const aspect of ASPECTS) {
        const orb = Math.abs(distance - aspect.angle);
        if (orb <= aspect.orb) {
          aspects.push({ a: p.name, b: q.name, type: aspect.type, orb: Math.round(orb * 10) / 10, tone: toneOf(aspect.type) });
          break;
        }
      }
    }
  }
  aspects.sort((x, y) => x.orb - y.orb);

  const scores = {
    atracao: scoreArea("atracao", aspects, keyOf),
    emocoes: scoreArea("emocoes", aspects, keyOf),
    conversa: scoreArea("conversa", aspects, keyOf),
    futuro: scoreArea("futuro", aspects, keyOf),
  };
  const values = Object.values(scores);
  const overall = Math.round(values.reduce((sum, v) => sum + v, 0) / values.length);

  return { aspects, scores, overall };
}

/** Texto compacto para o prompt da IA. */
export function synastryText(s: Synastry, firstName: string, secondName: string): string {
  const lines = s.aspects.slice(0, 16).map((a) => `- ${a.a} de ${firstName} em ${a.type} com ${a.b} de ${secondName} (orbe ${a.orb}°)`);
  const scores = (Object.keys(s.scores) as SynastryArea[]).map((k) => `${AREA_LABEL[k]} ${s.scores[k]}/100`).join(", ");
  return [`Aspectos entre os mapas (mais exatos primeiro):`, ...lines, `Pontuação calculada: ${scores}. Geral ${s.overall}/100.`].join("\n");
}
