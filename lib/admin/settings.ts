import "server-only";
import { prisma } from "../prisma";

/** Premissas usadas nas contas do painel admin. Editáveis em /admin/premissas. */
export const SETTING_DEFS = {
  usdBrl: { label: "Câmbio do dólar (R$)", default: 5.4, step: 0.01, hint: "Os provedores de IA cobram em dólar." },
  aiInputUsdPerM: { label: "IA: entrada, US$ por 1 milhão de tokens", default: 0.3, step: 0.01, hint: "Gemini 2.5 Flash, texto." },
  aiOutputUsdPerM: { label: "IA: saída, US$ por 1 milhão de tokens", default: 2.5, step: 0.01, hint: "Inclui os tokens de raciocínio do modelo." },
  imageUsd: { label: "Custo por imagem gerada (US$)", default: 0, step: 0.0001, hint: "Pollinations; ajuste ao seu plano. Imagens em cache não contam." },
  cardFeePct: { label: "Stripe, cartão: taxa (%)", default: 3.99, step: 0.01, hint: "Tabela padrão do Stripe no Brasil." },
  cardFeeFixed: { label: "Stripe, cartão: valor fixo por cobrança (R$)", default: 0.39, step: 0.01, hint: "" },
  pixFeePct: { label: "Stripe, Pix: taxa (%)", default: 1.19, step: 0.01, hint: "" },
  pixSharePct: { label: "Consultas avulsas pagas no Pix (%)", default: 40, step: 1, hint: "Assinaturas são sempre no cartão." },
  taxPct: { label: "Imposto sobre a receita (%)", default: 6, step: 0.1, hint: "Ajuste ao seu regime (carnê-leão, MEI, Simples...)." },
} as const;

export type SettingKey = keyof typeof SETTING_DEFS;
export type Settings = Record<SettingKey, number>;

const DEFAULTS = Object.fromEntries(Object.entries(SETTING_DEFS).map(([k, d]) => [k, d.default])) as Settings;

let cache: { at: number; value: Settings } | null = null;

/** Lê as premissas (cache de 60 s: é consultado a cada chamada de IA). */
export async function getSettings(fresh = false): Promise<Settings> {
  if (!fresh && cache && Date.now() - cache.at < 60_000) return cache.value;
  const rows = await prisma.appSetting.findMany();
  const value = { ...DEFAULTS };
  for (const r of rows) {
    if (r.key in SETTING_DEFS) {
      const n = Number(r.value);
      if (Number.isFinite(n) && n >= 0) value[r.key as SettingKey] = n;
    }
  }
  cache = { at: Date.now(), value };
  return value;
}

export async function saveSettings(values: Partial<Settings>) {
  const entries = Object.entries(values).filter(([k, v]) => k in SETTING_DEFS && Number.isFinite(v) && (v as number) >= 0);
  await prisma.$transaction(entries.map(([key, v]) => prisma.appSetting.upsert({ where: { key }, create: { key, value: String(v) }, update: { value: String(v) } })));
  cache = null;
}
