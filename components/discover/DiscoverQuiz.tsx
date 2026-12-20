"use client";

import { useEffect, useState, useTransition, type FormEvent, type ReactNode } from "react";
import { previewBigThree, searchPlacesForVisitor } from "@/actions/discover";
import SignUpForm from "@/components/auth/SignUpForm";
import BirthPlaceField from "@/components/forms/BirthPlaceField";
import BigThree, { BigThreeRow } from "@/components/mystic/BigThree";
import Button from "@/components/ui/Button";
import ChoiceChips from "@/components/ui/ChoiceChips";
import { Input } from "@/components/ui/Field";
import { DREAM_RECALL, LIFE_FOCUS, LOVE_STATUSES, MAX_FOCUS, TREATMENTS, type Option } from "@/lib/about-you";
import { getSign, type Sign } from "@/lib/mystic/signs";
import type { QuizAnswers } from "@/lib/quiz";

/**
 * O questionário de /descobrir, todo no navegador: só a data de nascimento vai ao servidor,
 * para calcular Sol, Lua e ascendente. As respostas ficam no sessionStorage (sobrevivem a um
 * recarregar) e seguem para o cadastro no fim.
 */

const STORAGE_KEY = "oniria:descobrir";

const STEPS = ["tratamento", "nome", "nascimento", "revelacao", "amor", "focos", "sonhos", "resultado"] as const;
type Step = (typeof STEPS)[number];

/** Só as perguntas contam no "Pergunta 2 de 6". */
const QUESTIONS: Step[] = ["tratamento", "nome", "nascimento", "amor", "focos", "sonhos"];

type Signs = { sun: string; moon: string; ascendant: string | null };
type State = { step: Step; name: string; answers: QuizAnswers; signs: Signs | null };

const START: State = { step: "tratamento", name: "", answers: {}, signs: null };

export default function DiscoverQuiz({ today, freeFeatures }: { today: string; freeFeatures: string[] }) {
  const [state, setState] = useState<State>(START);
  const [errors, setErrors] = useState<Record<string, string[] | undefined>>({});
  const [calculating, startCalculating] = useTransition();

  // volta de onde parou, se recarregar a página (o sessionStorage só existe no navegador: lê depois de montar)
  useEffect(() => {
    const saved = sessionStorage.getItem(STORAGE_KEY);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- restaura as respostas de antes do recarregar
    if (saved) setState({ ...START, ...JSON.parse(saved) });
  }, []);
  useEffect(() => {
    if (state !== START) sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  const goTo = (step: Step) => {
    setErrors({});
    setState((s) => ({ ...s, step }));
    window.scrollTo({ top: 0 });
  };
  const next = () => goTo(STEPS[STEPS.indexOf(state.step) + 1]);
  const back = () => goTo(STEPS[Math.max(0, STEPS.indexOf(state.step) - 1)]);
  const answer = (values: Partial<QuizAnswers>, then = true) => {
    setState((s) => ({ ...s, answers: { ...s.answers, ...values } }));
    if (then) next();
  };

  function submitName(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const name = String(new FormData(e.currentTarget).get("name") ?? "").trim();
    if (name.length < 2) return setErrors({ name: ["Como podemos te chamar?"] });
    setState((s) => ({ ...s, name }));
    next();
  }

  function submitBirth(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fields = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    startCalculating(async () => {
      const result = await previewBigThree(fields);
      if (!result.ok) return setErrors(result.errors);
      const signs = { sun: result.sun, moon: result.moon, ascendant: result.ascendant };
      setState((s) => ({ ...s, signs, answers: { ...s.answers, ...fields } }));
      next();
    });
  }

  const { step, name, answers } = state;
  const firstName = name.split(" ")[0];
  const signs = state.signs && { sun: getSign(state.signs.sun)!, moon: getSign(state.signs.moon)!, ascendant: getSign(state.signs.ascendant) ?? null };
  const question = QUESTIONS.indexOf(step);

  if (step === "resultado" && signs) {
    return <Result firstName={firstName} name={name} answers={answers} signs={signs} freeFeatures={freeFeatures} onBack={back} />;
  }

  return (
    <div className="mx-auto max-w-xl">
      <div className="flex items-center gap-4">
        {step !== "tratamento" && (
          <button type="button" onClick={back} className="text-zinc-400 hover:text-zinc-100" aria-label="Voltar para a pergunta anterior">
            ← Voltar
          </button>
        )}
        <p className="ml-auto text-sm text-zinc-400">{question >= 0 ? `Pergunta ${question + 1} de ${QUESTIONS.length}` : "Seu céu"}</p>
      </div>
      <ol className="mt-3 flex gap-1.5" aria-hidden>
        {QUESTIONS.map((q) => (
          <li key={q} className={`h-1 flex-1 rounded-full ${STEPS.indexOf(q) <= STEPS.indexOf(step) ? "bg-apricot" : "bg-white/12"}`} />
        ))}
      </ol>

      <div className="mt-10">
        {step === "tratamento" && (
          <Question title="Para começar: como falamos de você?" hint="As leituras usam isso para falar com você do jeito certo.">
            <SingleChoice legend="Escolha uma" name="treatment" options={TREATMENTS} value={answers.treatment} onChoose={(treatment) => answer({ treatment })} onKeep={next} />
          </Question>
        )}

        {step === "nome" && (
          <Question title="E como podemos te chamar?">
            <form onSubmit={submitName} className="space-y-8" noValidate>
              <Input label="Seu primeiro nome" name="name" defaultValue={name} autoComplete="given-name" maxLength={80} autoFocus error={errors.name} />
              <Continue />
            </form>
          </Question>
        )}

        {step === "nascimento" && (
          <Question title={`Quando você nasceu, ${firstName}?`} hint="É a base do seu mapa. Com a hora e a cidade, entra também o ascendente.">
            <form onSubmit={submitBirth} className="space-y-6" noValidate>
              <div className="grid gap-5 sm:grid-cols-2">
                <Input label="Data de nascimento" name="birthDate" type="date" defaultValue={answers.birthDate ?? ""} max={today} error={errors.birthDate} />
                <Input label="Hora (se souber)" name="birthTime" type="time" defaultValue={answers.birthTime ?? ""} hint="Pode deixar em branco." error={errors.birthTime} />
              </div>
              <BirthPlaceField
                search={searchPlacesForVisitor}
                initial={{ label: answers.birthPlace ?? "", lat: answers.birthLat ?? "", lon: answers.birthLon ?? "", tz: answers.birthTz ?? "" }}
                error={errors.birthPlace}
              />
              <Continue pending={calculating} pendingText="Olhando o céu…" />
            </form>
          </Question>
        )}

        {step === "revelacao" && signs && (
          <div className="reveal-text">
            <p className="text-apricot">O céu do dia em que você nasceu</p>
            <h1 className="mt-2 text-4xl leading-tight sm:text-5xl">
              {firstName}, você é de {signs.sun.name} com Lua em {signs.moon.name}.
            </h1>
            <div className="mt-8"><BigThreeRow {...signs} /></div>
            <p className="mt-8 text-lg text-zinc-300">
              {signs.sun.name} explica muito, mas não tudo: é a Lua que diz como você sente. Mais três perguntas e o seu retrato fica pronto.
            </p>
            <div className="mt-8"><Button size="lg" onClick={next}>Continuar</Button></div>
          </div>
        )}

        {step === "amor" && (
          <Question title="E o amor, como está agora?" hint="Fica só entre nós. O tarot do amor e o mapa do casal partem daqui.">
            <SingleChoice legend="Escolha o que mais se parece com agora" name="loveStatus" options={LOVE_STATUSES} value={answers.loveStatus} onChoose={(loveStatus) => answer({ loveStatus })} onKeep={next} />
          </Question>
        )}

        {step === "focos" && <FocusQuestion initial={answers.lifeFocus ?? []} onDone={(lifeFocus) => answer({ lifeFocus })} />}

        {step === "sonhos" && (
          <Question title="Você costuma lembrar dos seus sonhos?" hint="A interpretação dos sonhos leva isso em conta.">
            <SingleChoice legend="Escolha uma" name="dreamRecall" options={DREAM_RECALL} value={answers.dreamRecall} onChoose={(dreamRecall) => answer({ dreamRecall })} onKeep={next} />
          </Question>
        )}
      </div>
    </div>
  );
}

/** O fim: o Sol aberto, a Lua e o ascendente desfocados até criar a conta, e o cadastro logo abaixo. */
function Result({ firstName, name, answers, signs, freeFeatures, onBack }: {
  firstName: string;
  name: string;
  answers: QuizAnswers;
  signs: { sun: Sign; moon: Sign; ascendant: Sign | null };
  freeFeatures: string[];
  onBack: () => void;
}) {
  const lock = (
    <div className="max-w-sm rounded-2xl border border-white/12 bg-sky-raised/95 p-6 text-center shadow-2xl">
      <p className="font-display text-2xl text-zinc-50">A sua Lua e o seu ascendente estão aqui</p>
      <p className="mt-2 text-zinc-300">Crie a sua conta grátis para ler o retrato inteiro e guardar o seu mapa.</p>
      <a href="#criar-conta" className="mt-4 inline-block font-medium text-apricot underline underline-offset-4">Criar conta e ler</a>
    </div>
  );

  return (
    <div className="mx-auto max-w-3xl">
      <button type="button" onClick={onBack} className="text-zinc-400 hover:text-zinc-100">← Voltar</button>
      <h1 className="mt-6 text-4xl leading-tight sm:text-6xl">{firstName}, este é o seu retrato.</h1>
      <p className="mt-3 text-lg text-zinc-300">Calculado com as posições exatas do céu no dia em que você nasceu.</p>
      <div className="mt-10">
        <BigThree sun={signs.sun} moon={signs.moon} ascendant={signs.ascendant} lock={lock} />
      </div>

      <section id="criar-conta" className="mt-16 grid scroll-mt-8 gap-10 border-t border-white/10 pt-10 md:grid-cols-[1fr_1.1fr]">
        <div>
          <h2 className="text-3xl sm:text-4xl">Crie a sua conta grátis</h2>
          <p className="mt-2 text-zinc-300">Sem cartão. As suas respostas já vão junto, e as leituras partem delas.</p>
          <ul className="mt-6 space-y-2 text-zinc-300">
            {["O retrato inteiro, com a Lua e o ascendente", ...freeFeatures].map((f) => (
              <li key={f} className="flex gap-3"><span className="text-apricot" aria-hidden>✦</span>{f}</li>
            ))}
          </ul>
        </div>
        <SignUpForm defaultName={name} quiz={JSON.stringify(answers)} />
      </section>
    </div>
  );
}

/**
 * Escolha única: um toque responde e já avança. Quem volta a uma pergunta respondida
 * vê a escolha marcada e um "Continuar" para seguir sem trocar.
 */
function SingleChoice({ legend, name, options, value, onChoose, onKeep }: {
  legend: string;
  name: string;
  options: Option[];
  value: string | undefined;
  onChoose: (value: string) => void;
  onKeep: () => void;
}) {
  return (
    <>
      <ChoiceChips legend={legend} name={name} options={options} defaultValue={list(value)} onChange={([chosen]) => onChoose(chosen)} />
      {value && <div className="mt-8"><Button size="lg" onClick={onKeep}>Continuar</Button></div>}
    </>
  );
}

/** Focos da vida: várias escolhas, então precisa de um "Continuar". */
function FocusQuestion({ initial, onDone }: { initial: string[]; onDone: (values: string[]) => void }) {
  const [chosen, setChosen] = useState(initial);
  return (
    <Question title="O que mais pede atenção na sua vida agora?" hint={`Escolha até ${MAX_FOCUS}. Seu dia e as previsões dão mais espaço a esses temas.`}>
      <ChoiceChips legend={`Até ${MAX_FOCUS} temas`} name="lifeFocus" options={LIFE_FOCUS} multiple max={MAX_FOCUS} defaultValue={initial} onChange={setChosen} />
      <div className="mt-8"><Button size="lg" disabled={chosen.length === 0} onClick={() => onDone(chosen)}>Continuar</Button></div>
    </Question>
  );
}

function Question({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section>
      <h1 className="text-4xl leading-tight sm:text-5xl">{title}</h1>
      {hint && <p className="mt-3 text-zinc-400 sm:text-lg">{hint}</p>}
      <div className="mt-8">{children}</div>
    </section>
  );
}

function Continue({ pending = false, pendingText }: { pending?: boolean; pendingText?: string }) {
  return (
    <Button type="submit" size="lg" disabled={pending}>
      {pending ? pendingText : "Continuar"}
    </Button>
  );
}

const list = (value: string | undefined) => (value ? [value] : []);
