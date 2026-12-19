"use client";

import { useActionState } from "react";
import { updateProfile } from "@/actions/profile";
import { searchPlaces } from "@/actions/geocode";
import BirthPlaceField from "@/components/forms/BirthPlaceField";
import { FormMessage, Input } from "@/components/ui/Field";
import SubmitButton from "@/components/ui/SubmitButton";

type Props = {
  user: { name: string; birthDate: string | null; birthTime: string | null; birthPlace: string | null; birthLat: number | null; birthLon: number | null; birthTz: string | null; dailyEmail: boolean };
};

export default function ProfileForm({ user, today }: Props & { today: string }) {
  const [state, action] = useActionState(updateProfile, undefined);
  const initialPlace = { label: user.birthPlace ?? "", lat: user.birthLat?.toString() ?? "", lon: user.birthLon?.toString() ?? "", tz: user.birthTz ?? "" };

  return (
    <form action={action} className="space-y-5" noValidate>
      <FormMessage state={state} />
      <Input label="Nome" name="name" defaultValue={user.name} required error={state?.errors?.name} />

      <fieldset className="space-y-4 rounded-xl border border-white/10 p-4">
        <legend className="px-2 font-display text-zinc-100">Dados de nascimento (mapa astral)</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Data de nascimento" name="birthDate" type="date" defaultValue={user.birthDate ?? ""} max={today} error={state?.errors?.birthDate} />
          <Input label="Hora de nascimento (opcional)" name="birthTime" type="time" defaultValue={user.birthTime ?? ""} hint="Necessária para ascendente e casas." error={state?.errors?.birthTime} />
        </div>
        <BirthPlaceField search={searchPlaces} initial={initialPlace} error={state?.errors?.birthPlace} />
      </fieldset>

      <label className="flex items-start gap-2 text-sm text-zinc-300">
        <input type="checkbox" name="dailyEmail" defaultChecked={user.dailyEmail} className="mt-1 accent-[#f0b48a]" />
        <span>Receber por e-mail meu horóscopo diário e o lembrete para registrar sonhos.</span>
      </label>
      <SubmitButton pendingText="Salvando…">Salvar perfil</SubmitButton>
    </form>
  );
}
