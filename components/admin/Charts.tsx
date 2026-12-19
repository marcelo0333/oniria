"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ACCENT, SERIES, fmtValue, type Fmt } from "@/lib/admin/format";

const SURFACE = "#1d2347";
const GRID = "rgba(236,232,242,0.08)";
const AXIS = "rgba(236,232,242,0.22)";
const INK2 = "#a39cb9";

/** Escala "redonda" para o eixo Y: 0 até um teto limpo, 4 divisões. */
function niceScale(min: number, max: number) {
  const lo = Math.min(0, min);
  const hi = Math.max(0, max);
  const raw = Math.max(hi - lo, 1) / 4;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((m) => m * mag).find((x) => x >= raw)!;
  const start = Math.floor(lo / step) * step;
  const ticks: number[] = [start];
  // o último traço sempre cobre o maior valor (nada sai do gráfico)
  while (ticks[ticks.length - 1] < hi || ticks.length < 2) ticks.push(Number((ticks[ticks.length - 1] + step).toFixed(6)));
  return { lo: ticks[0], hi: ticks[ticks.length - 1], ticks };
}

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(640);
  useEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(280, Math.floor(e.contentRect.width))));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

export type Series = { key: string; name: string; color?: string };
export type Row = { k: string; label: string } & Record<string, number | string>;

function Legend({ series, kind }: { series: Series[]; kind: "line" | "rect" }) {
  if (series.length < 2) return null;
  return (
    <ul className="mb-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-zinc-300">
      {series.map((s, i) => (
        <li key={s.key} className="flex items-center gap-2">
          <span aria-hidden className={kind === "line" ? "h-0.5 w-4 rounded-full" : "h-2.5 w-2.5 rounded-sm"} style={{ background: s.color ?? SERIES[i] }} />
          {s.name}
        </li>
      ))}
    </ul>
  );
}

function Tooltip({ x, y, w, title, rows, fmt }: { x: number; y: number; w: number; title: string; rows: { name: string; value: number; color: string }[]; fmt: Fmt }) {
  const left = Math.min(Math.max(x + 14, 0), w - 200);
  return (
    <div role="status" className="pointer-events-none absolute z-10 w-48 rounded-lg border border-white/10 bg-[#11152d]/95 px-3 py-2 text-sm shadow-xl shadow-black/40" style={{ left, top: Math.max(0, y - 10) }}>
      <p className="mb-1 text-xs text-zinc-400">{title}</p>
      {rows.map((r) => (
        <p key={r.name} className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-2 text-zinc-400"><span aria-hidden className="h-0.5 w-3 rounded-full" style={{ background: r.color }} />{r.name}</span>
          <span className="font-medium tabular-nums text-zinc-50">{fmtValue(r.value, fmt)}</span>
        </p>
      ))}
    </div>
  );
}

const PAD = { top: 12, right: 12, bottom: 28, left: 64 };

function Axes({ w, h, scale, fmt, labels, xAt }: { w: number; h: number; scale: ReturnType<typeof niceScale>; fmt: Fmt; labels: string[]; xAt: (i: number) => number }) {
  const y = (v: number) => PAD.top + (h - PAD.top - PAD.bottom) * (1 - (v - scale.lo) / (scale.hi - scale.lo || 1));
  const every = Math.max(1, Math.ceil(labels.length / Math.floor((w - PAD.left) / 70)));
  return (
    <g fontSize="11" fill={INK2} style={{ fontVariantNumeric: "tabular-nums" }}>
      {scale.ticks.map((t) => (
        <g key={t}>
          <line x1={PAD.left} x2={w - PAD.right} y1={y(t)} y2={y(t)} stroke={t === 0 ? AXIS : GRID} />
          <text x={PAD.left - 8} y={y(t)} dy="0.32em" textAnchor="end">{fmtValue(t, fmt, true)}</text>
        </g>
      ))}
      {labels.map((l, i) => (i % every === 0 ? <text key={i} x={xAt(i)} y={h - 8} textAnchor="middle">{l}</text> : null))}
    </g>
  );
}

/** Linhas (uma ou mais séries na mesma unidade). Cruz vertical acompanha o ponteiro. */
export function LineChart({ data, series, fmt, height = 240, area = false }: { data: Row[]; series: Series[]; fmt: Fmt; height?: number; area?: boolean }) {
  const [ref, w] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const vals = data.flatMap((d) => series.map((s) => Number(d[s.key]) || 0));
  const scale = niceScale(Math.min(0, ...vals), Math.max(0, ...vals));
  const innerW = w - PAD.left - PAD.right;
  const xAt = (i: number) => PAD.left + (data.length <= 1 ? innerW / 2 : (innerW * i) / (data.length - 1));
  const y = (v: number) => PAD.top + (height - PAD.top - PAD.bottom) * (1 - (v - scale.lo) / (scale.hi - scale.lo || 1));
  const move = (e: React.PointerEvent<SVGRectElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const i = Math.round(((e.clientX - r.left) / r.width) * (data.length - 1));
    setHover(Math.max(0, Math.min(data.length - 1, i)));
  };
  return (
    <div ref={ref} className="relative w-full min-w-0 overflow-hidden">
      <Legend series={series} kind="line" />
      <svg width={w} height={height} role="img" aria-label={`Gráfico de linhas: ${series.map((s) => s.name).join(", ")}`}>
        <Axes w={w} h={height} scale={scale} fmt={fmt} labels={data.map((d) => d.label)} xAt={xAt} />
        {series.map((s, si) => {
          const color = s.color ?? (series.length === 1 ? ACCENT : SERIES[si]);
          const pts = data.map((d, i) => `${xAt(i)},${y(Number(d[s.key]) || 0)}`);
          return (
            <g key={s.key}>
              {area && <path d={`M${xAt(0)},${y(0)} L${pts.join(" L")} L${xAt(data.length - 1)},${y(0)} Z`} fill={color} opacity={0.1} />}
              <polyline points={pts.join(" ")} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
            </g>
          );
        })}
        {hover !== null && (
          <g>
            <line x1={xAt(hover)} x2={xAt(hover)} y1={PAD.top} y2={height - PAD.bottom} stroke={AXIS} />
            {series.map((s, si) => (
              <circle key={s.key} cx={xAt(hover)} cy={y(Number(data[hover][s.key]) || 0)} r={4} fill={s.color ?? (series.length === 1 ? ACCENT : SERIES[si])} stroke={SURFACE} strokeWidth={2} />
            ))}
          </g>
        )}
        <rect x={PAD.left} y={PAD.top} width={innerW} height={height - PAD.top - PAD.bottom} fill="transparent" onPointerMove={move} onPointerLeave={() => setHover(null)} />
      </svg>
      {hover !== null && (
        <Tooltip x={xAt(hover)} y={PAD.top} w={w} title={data[hover].label} fmt={fmt} rows={series.map((s, si) => ({ name: s.name, value: Number(data[hover][s.key]) || 0, color: s.color ?? (series.length === 1 ? ACCENT : SERIES[si]) }))} />
      )}
    </div>
  );
}

/** Colunas, empilhadas quando há mais de uma série. Cada segmento tem a própria dica. */
export function ColumnChart({ data, series, fmt, height = 240 }: { data: Row[]; series: Series[]; fmt: Fmt; height?: number }) {
  const [ref, w] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<{ i: number; key: string } | null>(null);
  const totals = data.map((d) => series.reduce((a, s) => a + Math.max(0, Number(d[s.key]) || 0), 0));
  const scale = niceScale(0, Math.max(0, ...totals));
  const innerW = w - PAD.left - PAD.right;
  const band = innerW / Math.max(1, data.length);
  const bw = Math.min(24, Math.max(3, band * 0.6));
  const xAt = (i: number) => PAD.left + band * i + band / 2;
  const y = (v: number) => PAD.top + (height - PAD.top - PAD.bottom) * (1 - (v - scale.lo) / (scale.hi - scale.lo || 1));
  const color = (si: number) => series[si].color ?? (series.length === 1 ? ACCENT : SERIES[si]);
  return (
    <div ref={ref} className="relative w-full min-w-0 overflow-hidden">
      <Legend series={series} kind="rect" />
      <svg width={w} height={height} role="img" aria-label={`Gráfico de colunas: ${series.map((s) => s.name).join(", ")}`}>
        <Axes w={w} h={height} scale={scale} fmt={fmt} labels={data.map((d) => d.label)} xAt={xAt} />
        {data.map((d, i) => {
          let acc = 0;
          const segs = series.map((s, si) => ({ s, si, v: Math.max(0, Number(d[s.key]) || 0) })).filter((x) => x.v > 0);
          return segs.map(({ s, si, v }, j) => {
            const y0 = y(acc);
            acc += v;
            const y1 = y(acc);
            const top = j === segs.length - 1;
            const hgt = Math.max(0, y0 - y1 - (j > 0 ? 2 : 0)); // 2px de respiro entre segmentos
            const r = top ? Math.min(4, hgt, bw / 2) : 0;
            const x = xAt(i) - bw / 2;
            const yy = y1;
            const path = `M${x},${yy + hgt} L${x},${yy + r} Q${x},${yy} ${x + r},${yy} L${x + bw - r},${yy} Q${x + bw},${yy} ${x + bw},${yy + r} L${x + bw},${yy + hgt} Z`;
            const active = hover?.i === i && hover.key === s.key;
            return (
              <path key={s.key} d={path} fill={color(si)} opacity={hover && !active ? 0.55 : 1} tabIndex={0} aria-label={`${d.label}, ${s.name}: ${fmtValue(v, fmt)}`}
                onPointerEnter={() => setHover({ i, key: s.key })} onPointerLeave={() => setHover(null)} onFocus={() => setHover({ i, key: s.key })} onBlur={() => setHover(null)} />
            );
          });
        })}
        {/* série única: a faixa inteira da coluna é a área de toque (maior que a marca) */}
        {series.length === 1 && data.map((d, i) => (
          <rect key={d.k} x={xAt(i) - band / 2} y={PAD.top} width={band} height={height - PAD.top - PAD.bottom} fill="transparent" onPointerEnter={() => setHover({ i, key: series[0].key })} onPointerLeave={() => setHover(null)} />
        ))}
      </svg>
      {hover && (
        <Tooltip x={xAt(hover.i)} y={PAD.top} w={w} title={data[hover.i].label} fmt={fmt}
          rows={series.map((s, si) => ({ name: s.name, value: Number(data[hover.i][s.key]) || 0, color: color(si) })).filter((r) => series.length === 1 || r.value > 0)} />
      )}
    </div>
  );
}

/** Barras horizontais com o valor na ponta (ranking de uma única medida). */
export function HBars({ rows, fmt, note }: { rows: { label: string; value: number; sub?: string }[]; fmt: Fmt; note?: ReactNode }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  if (!rows.length) return <p className="text-sm text-zinc-400">Nada registrado no período.</p>;
  return (
    <div>
      <ul className="space-y-3">
        {rows.map((r) => (
          <li key={r.label} className="grid grid-cols-[minmax(8rem,12rem)_1fr] items-center gap-4 text-sm">
            <span className="text-zinc-300">{r.label}{r.sub && <span className="block text-xs text-zinc-500">{r.sub}</span>}</span>
            <span className="flex items-center gap-3">
              <span className="h-3 rounded-r" style={{ width: `${(r.value / max) * 85}%`, minWidth: r.value > 0 ? 3 : 0, background: ACCENT }} />
              <span className="whitespace-nowrap tabular-nums text-zinc-100">{fmtValue(r.value, fmt)}</span>
            </span>
          </li>
        ))}
      </ul>
      {note && <p className="mt-3 text-xs text-zinc-500">{note}</p>}
    </div>
  );
}

/** Tabela com os mesmos números do gráfico (nada fica só na dica). */
export function TableView({ data, series, fmt, caption = "Ver os números" }: { data: Row[]; series: Series[]; fmt: Fmt; caption?: string }) {
  return (
    <details className="mt-3 text-sm">
      <summary className="cursor-pointer text-zinc-400 hover:text-zinc-200">{caption}</summary>
      <div className="mt-2 max-h-72 overflow-auto rounded-lg border border-white/10">
        <table className="w-full tabular-nums">
          <thead className="sticky top-0 bg-[#1a2042] text-left text-xs text-zinc-400">
            <tr><th className="px-3 py-2 font-normal">Período</th>{series.map((s) => <th key={s.key} className="px-3 py-2 text-right font-normal">{s.name}</th>)}</tr>
          </thead>
          <tbody>
            {data.map((d) => (
              <tr key={d.k} className="border-t border-white/5">
                <td className="px-3 py-1.5 text-zinc-300">{d.label}</td>
                {series.map((s) => <td key={s.key} className="px-3 py-1.5 text-right text-zinc-100">{fmtValue(Number(d[s.key]) || 0, fmt)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
