"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button";
import { createInviteAction } from "@/actions/couple";

/** Cria o link de convite e leva para a página da pessoa, onde o link aparece para copiar. */
export default function InviteButton() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const create = () =>
    start(async () => {
      const result = await createInviteAction();
      if (result.ok) router.push(`/app/mapa-do-casal?p=${result.partnerId}`);
      else setError(result.error);
    });

  return (
    <div className="space-y-2">
      <Button size="lg" onClick={create} disabled={pending}>{pending ? "Criando o link…" : "Criar link de convite"}</Button>
      {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
    </div>
  );
}
