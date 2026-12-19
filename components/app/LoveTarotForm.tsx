"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import ActionButton from "./ActionButton";
import { Input } from "@/components/ui/Field";
import { LOVE_SPREADS } from "@/lib/mystic/love-tarot";
import { drawLoveTarotAction, unlockLoveTarotAction } from "@/actions/readings";

/** Escolha da pergunta + nome (opcional) e tiragem grátis das três cartas. */
export function LoveTarotForm({ initial }: { initial?: string }) {
  const router = useRouter();
  const [spread, setSpread] = useState(LOVE_SPREADS.some((s) => s.slug === initial) ? initial! : LOVE_SPREADS[0].slug);
  const [name, setName] = useState("");
  const current = LOVE_SPREADS.find((s) => s.slug === spread)!;
  return (
    <div className="space-y-6">
      <fieldset>
        <legend className="mb-3 text-zinc-200">O que o seu coração quer saber?</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {LOVE_SPREADS.map((s) => (
            <label key={s.slug} className={`cursor-pointer rounded-2xl border px-5 py-4 transition ${spread === s.slug ? "border-apricot/60 bg-apricot/[0.08]" : "border-white/10 bg-white/[0.03] hover:border-white/25"}`}>
              <input type="radio" name="spread" value={s.slug} checked={spread === s.slug} onChange={() => setSpread(s.slug)} className="sr-only" />
              <span className="block font-display text-xl text-zinc-50">{s.question}</span>
              <span className="mt-0.5 block text-sm text-zinc-400">{s.short}</span>
            </label>
          ))}
        </div>
      </fieldset>
      {current.needsName && (
        <div className="max-w-sm">
          <Input label="Primeiro nome da pessoa (opcional)" name="name" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex.: Rafa" hint="Deixa a leitura mais pessoal. Fica só com você." />
        </div>
      )}
      <ActionButton action={() => drawLoveTarotAction(spread, current.needsName ? name : "")} pendingText="Embaralhando…" size="lg" onDone={(id) => router.push(`/app/tarot-do-amor?r=${id}`)}>
        Tirar as três cartas
      </ActionButton>
    </div>
  );
}

export function UnlockLoveTarotButton({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <ActionButton action={() => unlockLoveTarotAction(id)} runAfterPayment="LOVE_TAROT" pendingText="As cartas estão falando…" size="lg">
      {children}
    </ActionButton>
  );
}
