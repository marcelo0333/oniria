"use client";

import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import ActionButton from "./ActionButton";
import { Input } from "@/components/ui/Field";
import { drawGypsyAction, drawYesNoAction, openGypsyAction, openYesNoAction } from "@/actions/readings";

/** Pergunta + botão de tirar, usado pelo sim ou não e pelo baralho cigano. */
function QuestionForm({ label, placeholder, hint, submitLabel, draw, resultUrl }: {
  label: string;
  placeholder: string;
  hint: string;
  submitLabel: string;
  draw: (question: string) => ReturnType<typeof drawYesNoAction>;
  resultUrl: (id: string) => string;
}) {
  const router = useRouter();
  const [question, setQuestion] = useState("");
  return (
    <div className="max-w-xl space-y-4">
      <Input label={label} name="question" maxLength={200} value={question} onChange={(e) => setQuestion(e.target.value)} placeholder={placeholder} hint={hint} />
      <ActionButton action={() => draw(question)} disabled={question.trim().length < 5} pendingText="Embaralhando…" size="lg" onDone={(id) => router.push(resultUrl(id))}>
        {submitLabel}
      </ActionButton>
    </div>
  );
}

export function YesNoForm() {
  return (
    <QuestionForm
      label="Sua pergunta"
      placeholder="Ex.: Devo aceitar a proposta?"
      hint="Uma pergunta que se responda com sim ou não."
      submitLabel="Tirar uma carta"
      draw={drawYesNoAction}
      resultUrl={(id) => `/app/tarot?sn=${id}#sim-ou-nao`}
    />
  );
}

export function GypsyForm() {
  return (
    <QuestionForm
      label="Sua pergunta"
      placeholder="Ex.: O que esperar deste novo trabalho?"
      hint="Pode ser aberta: as três cartas respondem juntas."
      submitLabel="Tirar as três cartas"
      draw={drawGypsyAction}
      resultUrl={(id) => `/app/baralho-cigano?r=${id}`}
    />
  );
}

export function OpenYesNoButton({ id, children }: { id: string; children: ReactNode }) {
  return <ActionButton action={() => openYesNoAction(id)} runAfterPayment="YES_NO_TAROT" pendingText="A carta está falando…" size="lg">{children}</ActionButton>;
}

export function OpenGypsyButton({ id, children }: { id: string; children: ReactNode }) {
  return <ActionButton action={() => openGypsyAction(id)} runAfterPayment="GYPSY_DECK" pendingText="As cartas estão falando…" size="lg">{children}</ActionButton>;
}
