import * as A from "astronomy-engine";
import { eclipticLongitude, wholeSignHouse, type NatalChart } from "./astro";
import { signFromLongitude } from "./signs";

/** Trânsitos de um ano inteiro sobre um mapa natal: o “céu do ano” da pessoa, calculado (sem IA). */

export const MONTHS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"] as const;
export const MONTHS_LONG = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"] as const;

const SLOW = [
  { key: "jupiter", name: "Júpiter", body: A.Body.Jupiter, orb: 2 },
  { key: "saturn", name: "Saturno", body: A.Body.Saturn, orb: 2 },
  { key: "uranus", name: "Urano", body: A.Body.Uranus, orb: 1.5 },
  { key: "neptune", name: "Netuno", body: A.Body.Neptune, orb: 1.5 },
  { key: "pluto", name: "Plutão", body: A.Body.Pluto, orb: 1.5 },
] as const;

const RETRO = [
  { key: "mercury", name: "Mercúrio", body: A.Body.Mercury },
  { key: "venus", name: "Vênus", body: A.Body.Venus },
  { key: "mars", name: "Marte", body: A.Body.Mars },
] as const;

const ASPECTS = [
  { type: "conjunção", angle: 0 },
  { type: "sextil", angle: 60 },
  { type: "quadratura", angle: 90 },
  { type: "trígono", angle: 120 },
  { type: "oposição", angle: 180 },
] as const;

export type TransitWindow = {
  planet: string; // trânsito (Júpiter…)
  point: string; // ponto natal (Sol, Vênus, Ascendente…)
  aspect: (typeof ASPECTS)[number]["type"];
  start: string; // YYYY-MM-DD (recortado ao ano)
  end: string;
  peak: string; // dia de menor orbe
  house?: number; // casa natal por onde o planeta passa no pico
  tone: "fluido" | "tenso" | "intenso";
};

export type Ingress = { planet: string; date: string; signName: string; house?: number };
export type Eclipse = { kind: "solar" | "lunar"; date: string; signName: string; degree: number; house?: number; touches: string[] };
export type Retrograde = { planet: string; start: string; end: string; signName: string };

export type YearSky = {
  year: number;
  transits: TransitWindow[];
  ingresses: Ingress[];
  eclipses: Eclipse[];
  retrogrades: Retrograde[];
  /** onde Júpiter e Saturno começam o ano (signo e casa) */
  startPositions: { planet: string; signName: string; house?: number }[];
};

const DAY = 86400e3;
const iso = (d: Date) => d.toISOString().slice(0, 10);
const sep = (a: number, b: number) => { let d = Math.abs(a - b) % 360; if (d > 180) d = 360 - d; return d; };

function natalPoints(chart: NatalChart) {
  const keys = ["sun", "moon", "mercury", "venus", "mars"];
  const pts = chart.planets
    .filter((p) => keys.includes(p.key) && (p.key !== "moon" || chart.hasExactTime)) // sem hora, a Lua pode variar ±6°
    .map((p) => ({ name: p.name, longitude: p.longitude }));
  if (chart.ascendant) pts.push({ name: "Ascendente", longitude: chart.ascendant.longitude });
  if (chart.midheaven) pts.push({ name: "Meio do Céu", longitude: chart.midheaven.longitude });
  return pts;
}

export function yearSky(chart: NatalChart, year: number): YearSky {
  const start = Date.UTC(year, 0, 1, 12);
  const days = Math.round((Date.UTC(year + 1, 0, 1, 12) - start) / DAY);
  const dates = Array.from({ length: days }, (_, i) => new Date(start + i * DAY));
  const asc = chart.ascendant?.longitude;
  const house = (lon: number) => (asc != null ? wholeSignHouse(lon, asc) : undefined);
  const points = natalPoints(chart);

  // longitudes diárias dos lentos (uma vez só)
  const slowLon = SLOW.map((p) => dates.map((d) => eclipticLongitude(p.body, d)));

  // ── janelas de trânsito ──
  const transits: TransitWindow[] = [];
  SLOW.forEach((planet, pi) => {
    for (const point of points) {
      for (const asp of ASPECTS) {
        let open: { s: number; e: number; peak: number; best: number } | null = null;
        const flush = () => {
          if (!open) return;
          const lon = slowLon[pi][open.peak];
          transits.push({
            planet: planet.name, point: point.name, aspect: asp.type,
            start: iso(dates[open.s]), end: iso(dates[open.e]), peak: iso(dates[open.peak]),
            house: house(lon),
            tone: asp.type === "conjunção" ? "intenso" : asp.type === "trígono" || asp.type === "sextil" ? "fluido" : "tenso",
          });
          open = null;
        };
        for (let i = 0; i < days; i++) {
          const orb = Math.abs(sep(slowLon[pi][i], point.longitude) - asp.angle);
          if (orb <= planet.orb) {
            if (open && i - open.e <= 25) { open.e = i; if (orb < open.best) { open.best = orb; open.peak = i; } }
            else { flush(); open = { s: i, e: i, peak: i, best: orb }; }
          }
        }
        flush();
      }
    }
  });
  const weight = (t: TransitWindow) => ["Júpiter", "Saturno"].indexOf(t.planet) >= 0 ? 0 : 1;
  transits.sort((a, b) => a.start.localeCompare(b.start) || weight(a) - weight(b));

  // ── troca de signo de Júpiter e Saturno ──
  const ingresses: Ingress[] = [];
  const startPositions: YearSky["startPositions"] = [];
  [0, 1].forEach((pi) => {
    const lons = slowLon[pi];
    startPositions.push({ planet: SLOW[pi].name, signName: signFromLongitude(lons[0]).name, house: house(lons[0]) });
    for (let i = 1; i < days; i++) {
      if (Math.floor(lons[i] / 30) !== Math.floor(lons[i - 1] / 30)) {
        ingresses.push({ planet: SLOW[pi].name, date: iso(dates[i]), signName: signFromLongitude(lons[i]).name, house: house(lons[i]) });
      }
    }
  });
  ingresses.sort((a, b) => a.date.localeCompare(b.date));

  // ── eclipses ──
  const eclipses: Eclipse[] = [];
  const yearStart = new Date(Date.UTC(year, 0, 1));
  const yearEnd = new Date(Date.UTC(year + 1, 0, 1));
  const touches = (lon: number) => points.filter((p) => sep(lon, p.longitude) <= 3 || Math.abs(sep(lon, p.longitude) - 180) <= 3).map((p) => p.name);
  for (let e = A.SearchGlobalSolarEclipse(yearStart); e.peak.date < yearEnd; e = A.NextGlobalSolarEclipse(e.peak)) {
    const lon = eclipticLongitude(A.Body.Sun, e.peak.date);
    eclipses.push({ kind: "solar", date: iso(e.peak.date), signName: signFromLongitude(lon).name, degree: Math.floor(lon % 30), house: house(lon), touches: touches(lon) });
  }
  for (let e = A.SearchLunarEclipse(yearStart); e.peak.date < yearEnd; e = A.NextLunarEclipse(e.peak)) {
    if (e.kind === A.EclipseKind.Penumbral) continue; // penumbrais quase não se veem
    const lon = (eclipticLongitude(A.Body.Sun, e.peak.date) + 180) % 360;
    eclipses.push({ kind: "lunar", date: iso(e.peak.date), signName: signFromLongitude(lon).name, degree: Math.floor(lon % 30), house: house(lon), touches: touches(lon) });
  }
  eclipses.sort((a, b) => a.date.localeCompare(b.date));

  // ── retrogradações de Mercúrio, Vênus e Marte ──
  const retrogrades: Retrograde[] = [];
  for (const p of RETRO) {
    const lons = [new Date(start - DAY), ...dates].map((d) => eclipticLongitude(p.body, d));
    let s: number | null = null;
    for (let i = 1; i < lons.length; i++) {
      let diff = lons[i] - lons[i - 1];
      if (diff > 180) diff -= 360;
      if (diff < -180) diff += 360;
      const retro = diff < 0;
      if (retro && s === null) s = i - 1;
      if ((!retro || i === lons.length - 1) && s !== null) {
        retrogrades.push({ planet: p.name, start: iso(dates[s]), end: iso(dates[i - 1]), signName: signFromLongitude(lons[s + 1]).name });
        s = null;
      }
    }
  }
  retrogrades.sort((a, b) => a.start.localeCompare(b.start));

  return { year, transits, ingresses, eclipses, retrogrades, startPositions };
}

/** “mar/2027” ou “mar–jun/2027”. */
export function monthSpan(start: string, end: string) {
  const [ys, ms] = start.split("-").map(Number);
  const [ye, me] = end.split("-").map(Number);
  if (ys === ye && ms === me) return `${MONTHS[ms - 1]}/${ys}`;
  return ys === ye ? `${MONTHS[ms - 1]}–${MONTHS[me - 1]}/${ys}` : `${MONTHS[ms - 1]}/${ys}–${MONTHS[me - 1]}/${ye}`;
}

export const dayMonth = (d: string) => { const [, m, day] = d.split("-").map(Number); return `${day} ${MONTHS[m - 1]}`; };

/** Texto compacto do céu do ano para o prompt. */
export function yearSkyText(sky: YearSky): string {
  const h = (n?: number) => (n ? `, casa ${n}` : "");
  return [
    `Início do ano: ${sky.startPositions.map((p) => `${p.planet} em ${p.signName}${h(p.house)}`).join("; ")}`,
    sky.ingresses.length ? `Mudanças de signo: ${sky.ingresses.map((i) => `${i.planet} entra em ${i.signName}${h(i.house)} em ${dayMonth(i.date)}`).join("; ")}` : "",
    "Trânsitos sobre o mapa natal (período, planeta, aspecto, ponto natal, pico):",
    ...sky.transits.map((t) => `- ${monthSpan(t.start, t.end)}: ${t.planet} em ${t.aspect} com ${t.point} natal${h(t.house)} (pico ${dayMonth(t.peak)})`),
    `Eclipses: ${sky.eclipses.map((e) => `${e.kind} em ${dayMonth(e.date)}, ${e.signName} ${e.degree}°${h(e.house)}${e.touches.length ? `, toca ${e.touches.join(" e ")} natal` : ""}`).join("; ") || "nenhum relevante"}`,
    `Retrogradações: ${sky.retrogrades.map((r) => `${r.planet} ${dayMonth(r.start)}–${dayMonth(r.end)} em ${r.signName}`).join("; ")}`,
  ].filter(Boolean).join("\n");
}

const POINT_REF: Record<string, string> = { Sol: "o seu Sol", Lua: "a sua Lua", Mercúrio: "o seu Mercúrio", Vênus: "a sua Vênus", Marte: "o seu Marte", Ascendente: "o seu Ascendente", "Meio do Céu": "o seu Meio do Céu" };
const VERB: Record<TransitWindow["tone"], string> = { fluido: "favorece", tenso: "desafia", intenso: "ativa" };

export type MonthEvent = { text: string; tone: TransitWindow["tone"] | "eclipse" | "ingresso" | "retro" };

/** Eventos de cada mês (índice 0 = janeiro), em linguagem simples, para a linha do tempo. */
export function eventsByMonth(sky: YearSky): MonthEvent[][] {
  const months: MonthEvent[][] = Array.from({ length: 12 }, () => []);
  const m = (d: string) => Number(d.slice(5, 7)) - 1;
  for (const t of sky.transits) {
    for (let i = m(t.start); i <= m(t.end); i++) months[i].push({ text: `${t.planet} ${VERB[t.tone]} ${POINT_REF[t.point] ?? t.point}`, tone: t.tone });
  }
  for (const e of sky.eclipses) months[m(e.date)].push({ text: `Eclipse ${e.kind} em ${e.signName} (${dayMonth(e.date)})${e.touches.length ? `, sobre ${e.touches.map((p) => POINT_REF[p] ?? p).join(" e ")}` : ""}`, tone: "eclipse" });
  for (const g of sky.ingresses) months[m(g.date)].push({ text: `${g.planet} entra em ${g.signName} (${dayMonth(g.date)})`, tone: "ingresso" });
  for (const r of sky.retrogrades) months[m(r.start)].push({ text: `${r.planet} retrógrado até ${dayMonth(r.end)}`, tone: "retro" });
  // sem duplicatas (janelas de retrogradação repetem o mesmo trânsito)
  return months.map((list) => list.filter((e, i) => list.findIndex((x) => x.text === e.text) === i));
}
