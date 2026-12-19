import Link from "next/link";
import type { ReactNode } from "react";
import { PERIODS, type Period } from "@/lib/admin/period";
import { fmtValue, type Fmt } from "@/lib/admin/format";

export function PageHead({ title, sub, period, path, children }: { title: string; sub?: string; period?: Period; path?: string; children?: ReactNode }) {
  return (
    <header className="mb-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl">{title}</h1>
          {sub && <p className="mt-1 text-zinc-400">{sub}</p>}
        </div>
        {children}
      </div>
      {period && path && <PeriodFilter period={period} path={path} />}
    </header>
  );
}

/** Um filtro de período, numa linha acima de tudo o que ele afeta. */
export function PeriodFilter({ period, path }: { period: Period; path: string }) {
  return (
    <nav aria-label="Período" className="mt-6 flex flex-wrap gap-1.5">
      {PERIODS.map((p) => (
        <Link key={p.key} href={`${path}?p=${p.key}`} aria-current={p.key === period.key ? "page" : undefined}
          className={`rounded-full border px-3.5 py-1.5 text-sm transition ${p.key === period.key ? "border-zinc-100 bg-zinc-100 text-[#1a2042]" : "border-white/15 text-zinc-300 hover:border-white/40"}`}>
          {p.label}
        </Link>
      ))}
    </nav>
  );
}

export function Panel({ title, sub, children, className = "", action }: { title?: string; sub?: string; children: ReactNode; className?: string; action?: ReactNode }) {
  return (
    <section className={`min-w-0 rounded-2xl border border-white/10 bg-[#1d2347] p-5 ${className}`}>
      {(title || action) && (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
          <div>{title && <h2 className="font-sans text-base font-semibold text-zinc-100" style={{ fontFamily: "var(--font-body)" }}>{title}</h2>}{sub && <p className="text-sm text-zinc-400">{sub}</p>}</div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

/** Variação contra o período anterior; `goodWhenUp` decide se subir é bom. */
export function Delta({ now, before, goodWhenUp = true }: { now: number; before: number; goodWhenUp?: boolean }) {
  if (!before && !now) return null;
  if (!before) return <span className="text-xs text-zinc-400">novo no período</span>;
  const d = (now - before) / Math.abs(before);
  if (Math.abs(d) < 0.005) return <span className="text-xs text-zinc-400">igual ao período anterior</span>;
  const good = d > 0 === goodWhenUp;
  return (
    <span className={`text-xs ${good ? "text-[#53c556]" : "text-[#f18a59]"}`}>
      <span aria-hidden>{d > 0 ? "▲" : "▼"}</span> {d > 9.99 ? `${Math.round(d + 1)}× o valor` : `${Math.abs(d * 100).toLocaleString("pt-BR", { maximumFractionDigits: 0 })}%`} <span className="text-zinc-400">vs. período anterior</span>
    </span>
  );
}

export function Stat({ label, value, fmt = "int", hint, delta }: { label: string; value: number; fmt?: Fmt; hint?: ReactNode; delta?: ReactNode }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-[#1d2347] p-5">
      <p className="text-sm text-zinc-400">{label}</p>
      <p className="mt-1 text-2xl font-semibold text-zinc-50">{fmtValue(value, fmt)}</p>
      {delta && <p className="mt-1">{delta}</p>}
      {hint && <p className="mt-1 text-xs text-zinc-500">{hint}</p>}
    </div>
  );
}

export const brl = (cents: number) => fmtValue(cents, "brl");
export const int = (n: number) => fmtValue(n, "int");
export const pct = (r: number) => fmtValue(r, "pct");
