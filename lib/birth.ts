import * as z from "zod";
import { computeNatalChart } from "./mystic/astro";
import { signFromDate } from "./mystic/signs";

/** Campos de nascimento como chegam de um formulário (BirthPlaceField + data e hora). */
export const BirthFieldsSchema = z.object({
  birthDate: z.union([z.literal(""), z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida.")]).optional(),
  birthTime: z.union([z.literal(""), z.string().regex(/^\d{2}:\d{2}$/, "Hora inválida.")]).optional(),
  birthPlace: z.string().trim().max(120).optional(),
  birthLat: z.string().optional(),
  birthLon: z.string().optional(),
  birthTz: z.string().max(60).optional(),
});

export type BirthData = {
  birthDate: string | null;
  birthTime: string | null;
  birthPlace: string | null;
  birthLat: number | null;
  birthLon: number | null;
  birthTz: string | null;
};

type FieldErrors = Record<string, string[]>;

/**
 * Valida e normaliza os dados de nascimento: strings vazias viram null, coordenadas viram números
 * e a data precisa ser real, no passado e depois de 1900.
 */
export function normalizeBirthData(fields: z.infer<typeof BirthFieldsSchema>, { requireDate = false } = {}): { data: BirthData } | { errors: FieldErrors } {
  const lat = fields.birthLat ? Number(fields.birthLat) : null;
  const lon = fields.birthLon ? Number(fields.birthLon) : null;
  const invalidLat = lat !== null && (Number.isNaN(lat) || Math.abs(lat) > 90);
  const invalidLon = lon !== null && (Number.isNaN(lon) || Math.abs(lon) > 180);
  if (invalidLat || invalidLon) return { errors: { birthPlace: ["Local inválido. Busque a cidade novamente."] } };

  if (!fields.birthDate) {
    if (requireDate) return { errors: { birthDate: ["Informe a data de nascimento."] } };
  } else {
    const date = new Date(`${fields.birthDate}T12:00:00Z`);
    const valid = !Number.isNaN(date.getTime()) && date <= new Date() && date.getUTCFullYear() >= 1900;
    if (!valid) return { errors: { birthDate: ["Data de nascimento inválida."] } };
  }

  return {
    data: {
      birthDate: fields.birthDate || null,
      birthTime: fields.birthTime || null,
      birthPlace: fields.birthPlace || null,
      birthLat: lat,
      birthLon: lon,
      birthTz: fields.birthTz || null,
    },
  };
}

/**
 * Signo solar (slug) de quem nasceu nessa data, pela posição do Sol no mapa
 * (acerta quem nasceu no dia da troca de signo). Se o cálculo falhar, usa a tabela de datas.
 */
export function sunSignOf(birth: Pick<BirthData, "birthDate" | "birthTime" | "birthTz">): string | null {
  if (!birth.birthDate) return null;
  try {
    const chart = computeNatalChart({ date: birth.birthDate, time: birth.birthTime, timeZone: birth.birthTz || "America/Sao_Paulo" });
    return chart.planets.find((p) => p.key === "sun")!.sign;
  } catch {
    const [, month, day] = birth.birthDate.split("-").map(Number);
    return signFromDate(month, day).slug;
  }
}
