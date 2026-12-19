"use server";

import * as z from "zod";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser, type CurrentUser } from "@/lib/auth";
import type { FormState } from "@/lib/definitions";
import { BirthFieldsSchema, normalizeBirthData, sunSignOf } from "@/lib/birth";
import { DREAM_RECALL, DREAM_THEMES, hasSomeone, LIFE_FOCUS, LOVE_STATUSES, MAX_FOCUS, STEPS, TREATMENTS, valuesOf, type StepSlug } from "@/lib/about-you";
import { listPartners, savePartnerByOwner } from "@/lib/services/couple";
import { UserFacingError } from "@/lib/services/errors";

type Errors = Record<string, string[] | undefined>;

/** Campos que chegam como várias caixas marcadas com o mesmo nome. */
const many = (formData: FormData, name: string) => formData.getAll(name).map(String);

const YouSchema = z.object({
  name: z.string().trim().min(2, "Informe seu nome.").max(80),
  treatment: z.enum(valuesOf(TREATMENTS), "Escolha como prefere ser tratado(a)."),
  fullName: z.string().trim().max(120).optional(),
});

const LoveSchema = z.object({
  loveStatus: z.enum(valuesOf(LOVE_STATUSES), "Escolha uma opção."),
  partnerName: z.string().trim().max(40).optional(),
  partnerBirthDate: BirthFieldsSchema.shape.birthDate,
});

const FocusSchema = z.array(z.enum(valuesOf(LIFE_FOCUS))).min(1, "Escolha pelo menos um tema.").max(MAX_FOCUS, `Escolha até ${MAX_FOCUS} temas.`);

const DreamsSchema = z.object({
  dreamRecall: z.enum(valuesOf(DREAM_RECALL), "Escolha com que frequência lembra dos sonhos."),
  recurringDreams: z.enum(["sim", "nao"]).optional(),
  dreamThemes: z.array(z.enum(valuesOf(DREAM_THEMES))),
});

/** Salva as respostas de um passo. Devolve os erros, se houver. */
async function saveStep(user: CurrentUser, step: StepSlug, formData: FormData): Promise<Errors | undefined> {
  const fields = Object.fromEntries(formData);

  switch (step) {
    case "voce": {
      const parsed = YouSchema.safeParse(fields);
      if (!parsed.success) return parsed.error.flatten().fieldErrors;
      const { name, treatment, fullName } = parsed.data;
      await prisma.user.update({ where: { id: user.id }, data: { name, treatment, fullName: fullName || null } });
      return;
    }

    case "nascimento": {
      const parsed = BirthFieldsSchema.safeParse(fields);
      if (!parsed.success) return parsed.error.flatten().fieldErrors;
      const birth = normalizeBirthData(parsed.data, { requireDate: true });
      if ("errors" in birth) return birth.errors;
      await prisma.user.update({ where: { id: user.id }, data: { ...birth.data, sunSign: sunSignOf(birth.data) } });
      return;
    }

    case "amor": {
      const parsed = LoveSchema.safeParse(fields);
      if (!parsed.success) return parsed.error.flatten().fieldErrors;
      const { loveStatus, partnerName, partnerBirthDate } = parsed.data;

      // a outra pessoa é opcional; mas, se veio o nome, precisa da data para o mapa do casal funcionar
      if (hasSomeone(loveStatus) && partnerName) {
        const birth = normalizeBirthData({ birthDate: partnerBirthDate }, { requireDate: true });
        if ("errors" in birth) return { partnerBirthDate: birth.errors.birthDate };
        const alreadySaved = (await listPartners(user.id)).length > 0;
        if (!alreadySaved) await savePartnerByOwner(user, partnerName, birth.data);
      }
      await prisma.user.update({ where: { id: user.id }, data: { loveStatus } });
      return;
    }

    case "focos": {
      const parsed = FocusSchema.safeParse(many(formData, "lifeFocus"));
      if (!parsed.success) return { lifeFocus: [parsed.error.issues[0].message] };
      await prisma.user.update({ where: { id: user.id }, data: { lifeFocus: parsed.data } });
      return;
    }

    case "sonhos": {
      const parsed = DreamsSchema.safeParse({ ...fields, dreamThemes: many(formData, "dreamThemes") });
      if (!parsed.success) return parsed.error.flatten().fieldErrors;
      const { dreamRecall, recurringDreams, dreamThemes } = parsed.data;
      await prisma.user.update({
        where: { id: user.id },
        data: { dreamRecall, dreamThemes, recurringDreams: recurringDreams ? recurringDreams === "sim" : null },
      });
      return;
    }
  }
}

/**
 * Um passo da trilha de boas-vindas. O botão "Continuar" salva e avança;
 * o "Pular" (name="skip") só avança. O último passo marca a trilha como concluída.
 */
export async function saveOnboardingStep(_: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const index = STEPS.findIndex((s) => s.slug === formData.get("step"));
  if (index < 0) return { message: "Passo inválido. Recarregue a página." };

  if (!formData.get("skip")) {
    try {
      const errors = await saveStep(user, STEPS[index].slug, formData);
      if (errors) return { errors };
    } catch (error) {
      if (error instanceof UserFacingError) return { message: error.message };
      throw error;
    }
  }

  const next = STEPS[index + 1];
  if (!next) await prisma.user.update({ where: { id: user.id }, data: { onboardedAt: user.onboardedAt ?? new Date() } });
  revalidatePath("/app", "layout");
  redirect(`/app/boas-vindas?passo=${next ? next.slug : "pronto"}`);
}
