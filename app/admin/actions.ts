"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { todayBR } from "@/lib/dates";
import { SETTING_DEFS, saveSettings, type SettingKey } from "@/lib/admin/settings";

const CATEGORIES = ["infraestrutura", "ferramentas", "marketing", "impostos", "outros"];
const isDay = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);
/** "1.234,56" ou "1234.56" → centavos */
function cents(raw: FormDataEntryValue | null) {
  const s = String(raw ?? "").trim().replace(/[^\d,.-]/g, "");
  const n = Number(s.includes(",") ? s.replace(/\./g, "").replace(",", ".") : s);
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) : null;
}

export type FormState = { ok?: string; error?: string };

export async function addExpense(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const name = String(form.get("name") ?? "").trim().slice(0, 80);
  const category = String(form.get("category") ?? "outros");
  const amount = cents(form.get("amount"));
  const recurring = form.get("recurring") === "mensal";
  const startsOn = String(form.get("startsOn") ?? "") || todayBR();
  if (!name) return { error: "Dê um nome ao custo." };
  if (!amount) return { error: "Informe um valor maior que zero." };
  if (!isDay(startsOn)) return { error: "Data inválida." };
  await prisma.expense.create({ data: { name, category: CATEGORIES.includes(category) ? category : "outros", amount, recurring, startsOn } });
  revalidatePath("/admin", "layout");
  return { ok: `${name} lançado.` };
}

export async function endExpense(form: FormData) {
  await requireAdmin();
  const id = String(form.get("id") ?? "");
  await prisma.expense.updateMany({ where: { id, recurring: true, endsOn: null }, data: { endsOn: todayBR() } });
  revalidatePath("/admin", "layout");
}

export async function deleteExpense(form: FormData) {
  await requireAdmin();
  await prisma.expense.deleteMany({ where: { id: String(form.get("id") ?? "") } });
  revalidatePath("/admin", "layout");
}

export async function updateSettings(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const values: Partial<Record<SettingKey, number>> = {};
  for (const key of Object.keys(SETTING_DEFS) as SettingKey[]) {
    const raw = String(form.get(key) ?? "").trim().replace(",", ".");
    if (raw === "") continue;
    const n = Number(raw);
    if (!Number.isFinite(n) || n < 0) return { error: `Valor inválido em "${SETTING_DEFS[key].label}".` };
    if (key.endsWith("Pct") && n > 100) return { error: `"${SETTING_DEFS[key].label}" precisa ficar entre 0 e 100.` };
    values[key] = n;
  }
  await saveSettings(values);
  revalidatePath("/admin", "layout");
  return { ok: "Premissas salvas. As contas do painel já usam os novos valores; o custo de IA já registrado não muda." };
}
