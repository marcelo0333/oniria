import type { CSSProperties } from "react";
import type { NatalChart } from "@/lib/mystic/astro";
import { ZODIAC_ORDER } from "@/lib/mystic/signs";

const fmt = (deg: number) => `${Math.floor(deg)}°${String(Math.round((deg % 1) * 60)).padStart(2, "0")}'`;

/** ︎ força o glifo como texto (no Windows ♈, ☉ etc. viram emoji colorido). */
const T = (g: string) => g + "︎";

const PLANET_GLYPH: Record<string, string> = { sun: "☉", moon: "☽", mercury: "☿", venus: "♀", mars: "♂", jupiter: "♃", saturn: "♄", uranus: "♅", neptune: "♆", pluto: "♇" };
const TENSE = new Set(["Quadratura", "Oposição"]);

/** Distância angular mínima (graus) entre duas longitudes. */
const angDist = (a: number, b: number) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };

/**
 * Raio de cada planeta na roda sem sobreposição: percorre por longitude e põe cada um no anel mais externo
 * onde não encosta em nenhum planeta já colocado (~20px de distância entre centros).
 */
function planetRadii(longitudes: number[], rings: number[]): number[] {
  const placed: { lon: number; ring: number }[] = [];
  const out = new Array<number>(longitudes.length);
  const order = longitudes.map((lon, i) => ({ lon, i })).sort((a, b) => a.lon - b.lon);
  for (const { lon, i } of order) {
    const fits = (ring: number) => placed.every((p) => p.ring !== ring || angDist(p.lon, lon) * (Math.PI / 180) * rings[ring] >= 20);
    let ring = rings.findIndex((_, r) => fits(r));
    if (ring < 0) ring = placed.length % rings.length; // muito aglomerado: alterna para ao menos espalhar
    placed.push({ lon, ring });
    out[i] = rings[ring];
  }
  return out;
}

/**
 * Roda do mapa como um astrolábio em traço fino: signos, graus, planetas pela longitude e aspectos no centro.
 * Com `drawn`, a roda se desenha na frente da pessoa: anéis, signos, planetas e por fim os aspectos (CSS em globals.css).
 */
export function ChartWheel({ chart, drawn = false }: { chart: NatalChart; drawn?: boolean }) {
  const size = 320;
  const c = size / 2;
  const R = { outer: 150, signs: 122, inner: 58 };
  const asc = chart.ascendant?.longitude ?? 180; // sem hora: Áries à esquerda como convenção
  const angle = (lon: number) => ((180 - (lon - asc)) * Math.PI) / 180; // ascendente à esquerda
  const pt = (lon: number, r: number) => [+(c + r * Math.cos(angle(lon))).toFixed(2), +(c - r * Math.sin(angle(lon))).toFixed(2)] as const;
  const radii = planetRadii(chart.planets.map((p) => p.longitude), [106, 88, 72]);
  const lonOf = new Map(chart.planets.map((p) => [p.name, p.longitude]));
  const mist = "rgba(236,232,242,";

  return (
    <svg viewBox={`-22 -22 ${size + 44} ${size + 44}`} className={`w-full ${drawn ? "wheel-draw" : ""}`} role="img" aria-label="Roda do mapa astral">
      <circle className="wheel-ring" cx={c} cy={c} r={R.outer} fill="rgba(17,21,45,0.55)" stroke={`${mist}0.45)`} />
      <circle className="wheel-ring" cx={c} cy={c} r={R.signs} fill="none" stroke={`${mist}0.3)`} />
      <circle className="wheel-ring" cx={c} cy={c} r={R.inner} fill="none" stroke={`${mist}0.18)`} />

      {/* marcas de grau: a cada 5°, mais longas a cada 10° */}
      {Array.from({ length: 72 }, (_, i) => {
        const [x1, y1] = pt(i * 5, R.outer);
        const [x2, y2] = pt(i * 5, R.outer - (i % 2 ? 3 : 6));
        return <line key={i} className="wheel-tick" x1={x1} y1={y1} x2={x2} y2={y2} stroke={`${mist}0.3)`} strokeWidth="0.6" />;
      })}

      {Array.from({ length: 12 }, (_, i) => {
        const [x1, y1] = pt(i * 30, R.signs);
        const [x2, y2] = pt(i * 30, R.outer);
        const [gx, gy] = pt(i * 30 + 15, (R.outer + R.signs) / 2 - 1);
        return (
          <g key={i} className="wheel-sign" style={{ "--i": i } as CSSProperties}>
            <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={`${mist}0.35)`} />
            <text x={gx} y={gy} textAnchor="middle" dominantBaseline="central" fontSize="14" fill={`${mist}0.85)`}>{T(ZODIAC_ORDER[i].glyph)}</text>
          </g>
        );
      })}

      {/* aspectos: tensos em damasco, harmônicos em névoa */}
      {chart.aspects.filter((a) => a.type !== "Conjunção").map((a, i) => {
        const la = lonOf.get(a.a), lb = lonOf.get(a.b);
        if (la === undefined || lb === undefined) return null;
        const [x1, y1] = pt(la, R.inner);
        const [x2, y2] = pt(lb, R.inner);
        const tense = TENSE.has(a.type);
        const dotted = a.type === "Sextil";
        return <line key={i} className={dotted ? "wheel-aspect-dotted" : "wheel-aspect"} style={{ "--i": i } as CSSProperties} x1={x1} y1={y1} x2={x2} y2={y2} stroke={tense ? "rgba(240,180,138,0.7)" : `${mist}0.35)`} strokeWidth="0.8" strokeDasharray={dotted ? "2 3" : undefined} />;
      })}

      {/* eixo do horizonte (Ascendente ↔ Descendente) */}
      {chart.ascendant && (() => {
        const [x1, y1] = pt(asc, R.outer + 8);
        const [x2, y2] = pt(asc + 180, R.signs);
        const [tx, ty] = pt(asc, R.outer + 16);
        return (
          <g className="wheel-axis">
            <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="rgba(240,180,138,0.55)" strokeDasharray="3 4" />
            <text x={tx} y={ty} textAnchor="middle" dominantBaseline="central" fontSize="10" fill="#f0b48a" fontFamily="var(--font-serif), Georgia, serif">Asc</text>
          </g>
        );
      })()}

      {chart.planets.map((p, idx) => {
        const [tx1, ty1] = pt(p.longitude, R.signs);
        const [tx2, ty2] = pt(p.longitude, R.signs - 5);
        const [x, y] = pt(p.longitude, radii[idx]);
        return (
          <g key={p.key} className="wheel-planet" style={{ "--i": idx } as CSSProperties}>
            <line x1={tx1} y1={ty1} x2={tx2} y2={ty2} stroke="#f0b48a" strokeWidth="1.2" />
            <circle cx={x} cy={y} r={9} fill="#1a2042" />
            <text x={x} y={y} textAnchor="middle" dominantBaseline="central" fontSize="14" fill="#ece8f2">{T(PLANET_GLYPH[p.key] ?? p.name.slice(0, 2))}</text>
          </g>
        );
      })}
    </svg>
  );
}

export default function ChartView({ chart }: { chart: NatalChart }) {
  const big3 = [
    { label: "Sol", hint: "quem você é", sign: chart.planets.find((p) => p.key === "sun")!.signName },
    { label: "Lua", hint: "o que sente", sign: chart.planets.find((p) => p.key === "moon")!.signName },
    { label: "Ascendente", hint: "como te veem", sign: chart.ascendant?.signName ?? "sem hora de nascimento" },
  ];
  return (
    <div className="space-y-12">
      <dl className="grid divide-y divide-white/[0.08] border-y border-white/[0.08] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        {big3.map((b) => (
          <div key={b.label} className="py-5 sm:px-6 sm:first:pl-0">
            <dt className="text-zinc-400">{b.label}, {b.hint}</dt>
            <dd className={`mt-1 font-display ${b.sign.length > 12 ? "text-xl text-zinc-400" : "text-4xl text-zinc-50"}`}>{b.sign}</dd>
          </div>
        ))}
      </dl>

      <div className="grid items-start gap-10 lg:grid-cols-[1.1fr_1fr]">
        <figure>
          <ChartWheel chart={chart} />
          <figcaption className="mt-2 text-sm text-zinc-400">Linhas em damasco são aspectos de tensão (quadraturas e oposições); em névoa, de harmonia.</figcaption>
        </figure>
        <div>
          <h2 className="text-2xl">Posições</h2>
          <p className="mb-4 text-sm text-zinc-400">{chart.hasExactTime ? "Casas por signos inteiros." : "Sem a hora de nascimento, ascendente e casas ficam de fora."}</p>
          <table className="w-full">
            <tbody className="divide-y divide-white/[0.08]">
              {chart.planets.map((p) => (
                <tr key={p.key}>
                  <td className="py-2 pr-3 font-display text-lg text-apricot" aria-hidden>{T(PLANET_GLYPH[p.key] ?? "")}</td>
                  <td className="py-2 text-zinc-300">{p.name}</td>
                  <td className="py-2 text-zinc-50">{p.signName} <span className="text-zinc-400">{fmt(p.degree)}</span>{p.retrograde ? <span className="ml-1 text-sm text-apricot" title="retrógrado">℞</span> : null}</td>
                  <td className="py-2 text-right text-sm text-zinc-400">{p.house ? `casa ${p.house}` : ""}</td>
                </tr>
              ))}
              {chart.ascendant && <tr><td /><td className="py-2 text-zinc-300">Ascendente</td><td className="py-2 text-zinc-50">{chart.ascendant.signName} <span className="text-zinc-400">{fmt(chart.ascendant.degree)}</span></td><td /></tr>}
              {chart.midheaven && <tr><td /><td className="py-2 text-zinc-300">Meio do Céu</td><td className="py-2 text-zinc-50">{chart.midheaven.signName} <span className="text-zinc-400">{fmt(chart.midheaven.degree)}</span></td><td /></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {chart.aspects.length > 0 && (
        <section>
          <h2 className="mb-4 text-2xl">Principais aspectos</h2>
          <ul className="grid gap-x-10 gap-y-2 text-zinc-300 sm:grid-cols-2 lg:grid-cols-3">
            {chart.aspects.slice(0, 12).map((a, i) => (
              <li key={i}>{a.a} <span className={TENSE.has(a.type) ? "text-apricot" : "text-zinc-50"}>{a.type.toLowerCase()}</span> {a.b} <span className="text-sm text-zinc-500">({a.orb}°)</span></li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
