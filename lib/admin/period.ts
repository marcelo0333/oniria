import { todayBR } from "../dates";

export type PeriodKey = "7d" | "30d" | "90d" | "mes" | "mes-passado" | "12m" | "tudo";
export type Bucket = "day" | "month";
export type Period = { key: PeriodKey; label: string; from: Date; to: Date; bucket: Bucket; days: number };

export const PERIODS: { key: PeriodKey; label: string }[] = [
  { key: "7d", label: "7 dias" },
  { key: "30d", label: "30 dias" },
  { key: "90d", label: "90 dias" },
  { key: "mes", label: "Este mês" },
  { key: "mes-passado", label: "Mês passado" },
  { key: "12m", label: "12 meses" },
  { key: "tudo", label: "Tudo" },
];

/** Meia-noite em Brasília (UTC−3, sem horário de verão desde 2019) de um dia "YYYY-MM-DD". */
export const brMidnight = (day: string) => new Date(`${day}T00:00:00-03:00`);
export const addDays = (d: Date, n: number) => new Date(d.getTime() + n * 86400e3);
export const dayKey = (d: Date) => todayBR(d);
export const monthKey = (d: Date) => todayBR(d).slice(0, 7);

export function parsePeriod(raw: string | undefined, firstDay?: Date): Period {
  const key = (PERIODS.some((p) => p.key === raw) ? raw : "30d") as PeriodKey;
  const today = todayBR();
  const tomorrow = addDays(brMidnight(today), 1);
  const label = PERIODS.find((p) => p.key === key)!.label;
  let from: Date;
  let to = tomorrow;
  switch (key) {
    case "7d": from = addDays(tomorrow, -7); break;
    case "30d": from = addDays(tomorrow, -30); break;
    case "90d": from = addDays(tomorrow, -90); break;
    case "mes": from = brMidnight(`${today.slice(0, 7)}-01`); break;
    case "mes-passado": {
      const [y, m] = today.split("-").map(Number);
      const prev = m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, "0")}`;
      from = brMidnight(`${prev}-01`);
      to = brMidnight(`${today.slice(0, 7)}-01`);
      break;
    }
    case "12m": from = brMidnight(`${Number(today.slice(0, 4)) - 1}-${today.slice(5, 7)}-01`); break;
    case "tudo": from = firstDay ? brMidnight(dayKey(firstDay)) : addDays(tomorrow, -365); break;
  }
  const days = Math.max(1, Math.round((to.getTime() - from.getTime()) / 86400e3));
  return { key, label, from, to, bucket: days > 92 ? "month" : "day", days };
}

/** O período anterior de mesma duração (para comparar). */
export function previousPeriod(p: Period): Period {
  const to = p.from;
  const from = new Date(to.getTime() - (p.to.getTime() - p.from.getTime()));
  return { ...p, from, to };
}

/** Rótulos de cada intervalo do período, em ordem: "YYYY-MM-DD" (dia) ou "YYYY-MM" (mês). */
export function bucketKeys(p: Period): string[] {
  const keys: string[] = [];
  if (p.bucket === "day") {
    for (let d = p.from; d < p.to; d = addDays(d, 1)) keys.push(dayKey(d));
  } else {
    let [y, m] = monthKey(p.from).split("-").map(Number);
    const end = monthKey(addDays(p.to, -1));
    for (;;) {
      const k = `${y}-${String(m).padStart(2, "0")}`;
      keys.push(k);
      if (k >= end) break;
      m += 1;
      if (m > 12) { m = 1; y += 1; }
    }
  }
  return keys;
}

export const bucketOf = (d: Date, b: Bucket) => (b === "day" ? dayKey(d) : monthKey(d));

const MONTHS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
export function bucketLabel(k: string): string {
  const [y, m, d] = k.split("-");
  return d ? `${Number(d)} ${MONTHS[Number(m) - 1]}` : `${MONTHS[Number(m) - 1]} ${y.slice(2)}`;
}
