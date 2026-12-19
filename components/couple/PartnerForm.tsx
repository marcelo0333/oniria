"use client";

import { useActionState, useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { FormMessage, Input } from "@/components/ui/Field";
import SubmitButton from "@/components/ui/SubmitButton";
import BirthPlaceField from "@/components/forms/BirthPlaceField";
import type { PartnerFormState } from "@/lib/definitions";
import type { Place } from "@/lib/geocode";

type Props = {
  action: (state: PartnerFormState, formData: FormData) => Promise<PartnerFormState>;
  search: (query: string) => Promise<Place[]>;
  /** a pessoa convidada precisa autorizar o uso dos próprios dados */
  askConsent?: boolean;
  /** quem convidou é levado para a sinastria depois de salvar: o id da pessoa é somado ao fim deste endereço */
  redirectBase?: string;
  /** texto quando a própria pessoa preenche ("Seu nome") ou quando outra preenche ("Nome da pessoa") */
  nameLabel: string;
  submitLabel: string;
  today: string;
  /** o que aparece no lugar do formulário depois de enviar (quando não há redirecionamento) */
  sentMessage?: ReactNode;
};

/** Dados de nascimento de uma pessoa do casal: nome, data, hora (opcional) e cidade. */
export default function PartnerForm({ action, search, askConsent = false, redirectBase, nameLabel, submitLabel, today, sentMessage }: Props) {
  const router = useRouter();
  const [state, formAction] = useActionState(action, undefined);

  useEffect(() => {
    if (state?.success && state.partnerId && redirectBase) router.push(redirectBase + state.partnerId);
  }, [state, redirectBase, router]);

  if (state?.success && sentMessage) return <div role="status">{sentMessage}</div>;

  return (
    <form action={formAction} className="max-w-xl space-y-5" noValidate>
      <FormMessage state={state} />
      <Input label={nameLabel} name="name" defaultValue={state?.fields?.name} maxLength={60} required error={state?.errors?.name} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Data de nascimento" name="birthDate" type="date" max={today} defaultValue={state?.fields?.birthDate} error={state?.errors?.birthDate} />
        <Input label="Hora (se souber)" name="birthTime" type="time" defaultValue={state?.fields?.birthTime} hint="Deixa o mapa mais preciso." error={state?.errors?.birthTime} />
      </div>
      <BirthPlaceField search={search} error={state?.errors?.birthPlace} />

      {askConsent && (
        <label className="flex items-start gap-3 text-zinc-300">
          <input type="checkbox" name="consent" className="mt-1.5 accent-[#f0b48a]" />
          <span>
            Autorizo o uso da minha data, hora e cidade de nascimento para esta leitura do casal. Os dados ficam guardados só para ela e podem ser apagados a qualquer momento por quem me convidou ou a pedido meu.
          </span>
        </label>
      )}
      {state?.errors?.consent && <p role="alert" className="text-sm text-red-300">{state.errors.consent[0]}</p>}

      <SubmitButton pendingText="Salvando…">{submitLabel}</SubmitButton>
    </form>
  );
}
