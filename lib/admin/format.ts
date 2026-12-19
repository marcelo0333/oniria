export type Fmt = "brl" | "int" | "pct" | "dec";

/** Formata valores do painel: centavos em reais, inteiros e proporções (0–1) em %. */
export function fmtValue(v: number, f: Fmt, compact = false): string {
  if (Math.abs(v) < 1e-9 || Object.is(v, -0)) v = 0; // nunca "-0%" nem "-R$ 0,00"
  if (f === "pct" && Math.abs(v) < 0.0005) v = 0;
  if (f === "brl" && Math.abs(v) < 0.5) v = 0;
  if (f === "pct") return `${(v * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`;
  if (f === "dec") return v.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  if (f === "brl") {
    const r = v / 100;
    if (compact && Math.abs(r) >= 1000) return `R$ ${(r / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mil`;
    // eixo com valores pequenos (centavos) mantém as casas decimais
    const digits = compact ? (Math.abs(r) < 10 && r % 1 !== 0 ? 2 : 0) : 2;
    return r.toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: digits, maximumFractionDigits: digits });
  }
  if (compact && Math.abs(v) >= 10000) return `${(v / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mil`;
  return Math.round(v).toLocaleString("pt-BR");
}

/** Paleta categórica validada (modo escuro, fundo #1d2347): ordem fixa, nunca reciclada. */
export const SERIES = ["#338ced", "#e76624", "#00a888", "#d28e05", "#e24d8b", "#0aac23", "#9887ef"];
/** Série única: o damasco da marca. */
export const ACCENT = "#f0b48a";

/** Situação da assinatura em linguagem simples. */
export function statusLabel(u: { plan: string; subscriptionStatus: string | null; cancelAtPeriodEnd: boolean; canceledAt: Date | null }) {
  if (u.plan === "MISTICO") {
    if (u.subscriptionStatus === "trialing") return "Místico, em teste";
    if (u.subscriptionStatus === "past_due") return "Místico, pagamento pendente";
    return u.cancelAtPeriodEnd ? "Místico, cancela no fim do período" : "Místico";
  }
  return u.canceledAt ? "Grátis, ex-assinante" : "Grátis";
}

/** Reais com mais casas para valores de frações de centavo (custo por chamada de IA). */
export const brlFine = (cents: number) => (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 2, maximumFractionDigits: Math.abs(cents) < 10 ? 4 : 2 });
