"use client";

import { useActionState, useState } from "react";
import { saveOnboardingStep } from "@/actions/onboarding";
import { searchPlaces } from "@/actions/geocode";
import BirthPlaceField from "@/components/forms/BirthPlaceField";
import ChoiceChips from "@/components/ui/ChoiceChips";
import { FormMessage, Input } from "@/components/ui/Field";
import SubmitButton from "@/components/ui/SubmitButton";
import { DREAM_RECALL, DREAM_THEMES, hasSomeone, LIFE_FOCUS, LOVE_STATUSES, MAX_FOCUS, TREATMENTS, type StepSlug } from "@/lib/about-you";

/** O que a pessoa já respondeu: quem volta à trilha encontra tudo preenchido. */
export type Answers = {
  name: string;
  treatment: string | null;
  fullName: string | null;
  birthDate: string | null;
  birthTime: string | null;
  birthPlace: string | null;
  birthLat: number | null;
  birthLon: number | null;
  birthTz: string | null;
  loveStatus: string | null;
  lifeFocus: string[];
  dreamRecall: string | null;
  recurringDreams: boolean | null;
  dreamThemes: string[];
};

type Props = {
  step: StepSlug;
  answers: Answers;
  /** nome de quem já está salvo no mapa do casal (aí a trilha não pede outra pessoa) */
  partnerName: string | null;
  today: string;
  isLast: boolean;
};

const asList = (value: string | null) => (value ? [value] : []);

export default function OnboardingStep({ step, answers, partnerName, today, isLast }: Props) {
  const [state, action, saving] = useActionState(saveOnboardingStep, undefined);
  const errors = state?.errors ?? {};

  return (
    <form action={action} className={`space-y-8 transition-opacity duration-500 ${saving ? "opacity-40" : ""}`} noValidate>
      <input type="hidden" name="step" value={step} />
      <FormMessage state={state} />

      {step === "voce" && (
        <>
          <Input label="Como podemos te chamar?" name="name" defaultValue={answers.name} autoComplete="given-name" maxLength={80} error={errors.name} />
          <ChoiceChips legend="Como você se identifica?" name="treatment" options={TREATMENTS} defaultValue={asList(answers.treatment)} error={errors.treatment} />
          <Input
            label="Nome completo de nascimento (opcional)"
            name="fullName"
            defaultValue={answers.fullName ?? ""}
            maxLength={120}
            hint="Como está na certidão. A numerologia calcula seus números a partir dele."
            error={errors.fullName}
          />
        </>
      )}

      {step === "nascimento" && (
        <>
          <div className="grid gap-5 sm:grid-cols-2">
            <Input label="Data de nascimento" name="birthDate" type="date" defaultValue={answers.birthDate ?? ""} max={today} error={errors.birthDate} />
            <Input label="Hora (opcional)" name="birthTime" type="time" defaultValue={answers.birthTime ?? ""} hint="Para o ascendente e as casas." error={errors.birthTime} />
          </div>
          <BirthPlaceField
            search={searchPlaces}
            initial={{ label: answers.birthPlace ?? "", lat: answers.birthLat?.toString() ?? "", lon: answers.birthLon?.toString() ?? "", tz: answers.birthTz ?? "" }}
            error={errors.birthPlace}
          />
        </>
      )}

      {step === "amor" && <LoveFields answers={answers} partnerName={partnerName} today={today} errors={errors} />}

      {step === "focos" && (
        <ChoiceChips
          legend={`Escolha até ${MAX_FOCUS}`}
          name="lifeFocus"
          options={LIFE_FOCUS}
          multiple
          max={MAX_FOCUS}
          defaultValue={answers.lifeFocus}
          error={errors.lifeFocus}
        />
      )}

      {step === "sonhos" && (
        <>
          <ChoiceChips legend="Com que frequência você lembra dos sonhos?" name="dreamRecall" options={DREAM_RECALL} defaultValue={asList(answers.dreamRecall)} error={errors.dreamRecall} />
          <ChoiceChips
            legend="Tem algum sonho que se repete?"
            name="recurringDreams"
            options={[{ value: "sim", label: "Sim" }, { value: "nao", label: "Não" }]}
            defaultValue={answers.recurringDreams === null ? [] : [answers.recurringDreams ? "sim" : "nao"]}
          />
          <ChoiceChips legend="O que costuma aparecer neles?" name="dreamThemes" options={DREAM_THEMES} multiple defaultValue={answers.dreamThemes} hint="Marque quantos quiser, ou nenhum." />
        </>
      )}

      <div className="flex items-center justify-between gap-4 border-t border-white/10 pt-6">
        <button type="submit" name="skip" value="1" className="text-zinc-400 underline decoration-zinc-600 underline-offset-4 hover:text-zinc-200">
          Pular
        </button>
        <SubmitButton size="lg" pendingText="Salvando…">{isLast ? "Concluir" : "Continuar"}</SubmitButton>
      </div>
    </form>
  );
}

/** O momento amoroso e, para quem está com alguém, a outra pessoa (opcional) para o mapa do casal. */
function LoveFields({ answers, partnerName, today, errors }: { answers: Answers; partnerName: string | null; today: string; errors: Record<string, string[] | undefined> }) {
  const [status, setStatus] = useState(answers.loveStatus);

  return (
    <>
      <ChoiceChips legend="Escolha o que mais se parece com agora" name="loveStatus" options={LOVE_STATUSES} defaultValue={asList(answers.loveStatus)} onChange={([value]) => setStatus(value)} error={errors.loveStatus} />

      {hasSomeone(status) &&
        (partnerName ? (
          <p className="text-zinc-300">{partnerName} já está no seu mapa do casal.</p>
        ) : (
          <fieldset className="appear space-y-5 rounded-2xl border border-white/10 p-5">
            <legend className="px-2 text-zinc-200">Quer deixar essa pessoa pronta para o mapa do casal? (opcional)</legend>
            <div className="grid gap-5 sm:grid-cols-2">
              <Input label="Primeiro nome" name="partnerName" maxLength={40} placeholder="Ex.: Rafa" error={errors.partnerName} />
              <Input label="Data de nascimento" name="partnerBirthDate" type="date" max={today} error={errors.partnerBirthDate} />
            </div>
            <p className="text-sm text-zinc-400">Fica só com você. Depois dá para completar a hora e a cidade, ou mandar um convite para a própria pessoa preencher.</p>
          </fieldset>
        ))}
    </>
  );
}
