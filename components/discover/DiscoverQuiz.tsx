"use client";

import { useEffect, useState, useTransition, type FormEvent, type ReactNode } from "react";
import { previewBigThree, searchPlacesForVisitor } from "@/actions/discover";
import SignUpForm from "@/components/auth/SignUpForm";
import BirthPlaceField from "@/components/forms/BirthPlaceField";
import BigThree, { BigThreeRow } from "@/components/mystic/BigThree";
import { ChartWheel } from "@/components/mystic/ChartView";
import StepTransition from "@/components/motion/StepTransition";
import ShareMenu from "@/components/share/ShareMenu";
import Button from "@/components/ui/Button";
import ChoiceChips from "@/components/ui/ChoiceChips";
import { Input } from "@/components/ui/Field";
import { DREAM_RECALL, LIFE_FOCUS, LOVE_STATUSES, MAX_FOCUS, TREATMENTS, type Option } from "@/lib/about-you";
import type { NatalChart } from "@/lib/mystic/astro";
import { getSign, type Sign } from "@/lib/mystic/signs";
import type { QuizAnswers } from "@/lib/quiz";

/**
 * O questionário de /descobrir, todo no navegador: só a data de nascimento vai ao servidor,
 * para calcular o mapa. As respostas ficam no sessionStorage (sobrevivem a um recarregar)
 * e seguem para o cadastro no fim.
 */

const STORAGE_KEY = "oniria:descobrir";

const STEPS = ["tratamento", "nome", "nascimento", "revelacao", "amor", "focos", "sonhos", "resultado"] as const;
type Step = (typeof STEPS)[number];

/** Só as perguntas contam no "Pergunta 2 de 6". */
const QUESTIONS: Step[] = ["tratamento", "nome", "nascimento", "amor", "focos", "sonhos"];

type State = {
  step: Step;
  name: string;
  answers: QuizAnswers;
  /** o mapa calculado no passo do nascimento: desenha a roda e dá os três signos */
  chart: NatalChart | null;
  signs: { sun: string; moon: string; ascendant: string | null } | null;
};

const START: State = { step: "tratamento", name: "", answers: {}, chart: null, signs: null };

type Props = {
  today: string;
  freeFeatures: string[];
  /** endereço que vai junto com a imagem do Big 3 compartilhada */
  shareUrl: string;
};

export default function DiscoverQuiz({ today, freeFeatures, shareUrl }: Props) {
  const [state, setState] = useState<State>(START);
  const [errors, setErrors] = useState<Record<string, string[] | undefined>>({});
  const [calculating, startCalculating] = useTransition();
  const [resumed, setResumed] = useState(false);

  // volta de onde parou, se recarregar a página (o sessionStorage só existe no navegador: lê depois de montar)
  useEffect(() => {
    const saved = sessionStorage.getItem(STORAGE_KEY);
    if (!saved) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- restaura as respostas de antes do recarregar
    setState({ ...START, ...JSON.parse(saved) });
    setResumed(true);
  }, []);
  useEffect(() => {
    if (state !== START) sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  const goTo = (step: Step) => {
    setErrors({});
    setState((s) => ({ ...s, step }));
  };
  // só volta ao topo com a pergunta antiga já apagada, para ela não pular na frente da pessoa
  const backToTop = () => window.scrollTo({ top: 0, behavior: "instant" });
  const next = () => goTo(STEPS[STEPS.indexOf(state.step) + 1]);
  const back = () => goTo(STEPS[Math.max(0, STEPS.indexOf(state.step) - 1)]);
  const answer = (values: Partial<QuizAnswers>) => {
    setState((s) => ({ ...s, answers: { ...s.answers, ...values } }));
    next();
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
      setState((s) => ({ ...s, chart: result.chart, signs, answers: { ...s.answers, ...fields } }));
      next();
    });
  }

  const { step, name, answers, chart } = state;
  const firstName = name.split(" ")[0];
  const signs = state.signs && { sun: getSign(state.signs.sun)!, moon: getSign(state.signs.moon)!, ascendant: getSign(state.signs.ascendant) ?? null };
  const question = QUESTIONS.indexOf(step);

  const finished = step === "resultado" && signs !== null;

  return (
    // a key muda ao retomar depois de recarregar: a pergunta certa clareia direto, sem passar pela primeira
    <StepTransition key={resumed ? "retomado" : "novo"} fadeFirst={resumed} step={finished ? "resultado" : "perguntas"} onLeft={backToTop}>
      {finished ? (
        <Result firstName={firstName} name={name} answers={answers} signs={signs} freeFeatures={freeFeatures} shareUrl={shareUrl} onBack={back} />
      ) : (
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
              <li key={q} className={`h-1 flex-1 rounded-full transition-colors duration-700 ${STEPS.indexOf(q) <= STEPS.indexOf(step) ? "bg-apricot" : "bg-white/12"}`} />
            ))}
          </ol>

          <div className="mt-10">
            <StepTransition step={step} onLeft={backToTop}>
              {step === "tratamento" && (
                <Question title="Para começar: como você se identifica?" hint="As leituras usam isso para falar com você do jeito certo.">
                  <SingleChoice legend="Escolha uma" name="treatment" options={TREATMENTS} value={answers.treatment} onChoose={(treatment) => answer({ treatment })} onKeep={next} />
                </Question>
              )}

              {step === "nome" && (
                <Question title="E como podemos te chamar?">
                  <form onSubmit={submitName} noValidate>
                    <Input label="Seu primeiro nome" name="name" defaultValue={name} autoComplete="given-name" maxLength={80} autoFocus error={errors.name} />
                    <StickyAction><Button type="submit" size="lg" className="w-full sm:w-auto">Continuar</Button></StickyAction>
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
                    <StickyAction>
                      <Button type="submit" size="lg" disabled={calculating} className="w-full sm:w-auto">{calculating ? "Olhando o céu…" : "Continuar"}</Button>
                    </StickyAction>
                  </form>
                </Question>
              )}

              {step === "revelacao" && signs && chart && <Revelation firstName={firstName} chart={chart} signs={signs} onNext={next} />}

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
            </StepTransition>
          </div>
        </div>
      )}
    </StepTransition>
  );
}

type Signs = { sun: Sign; moon: Sign; ascendant: Sign | null };

/** O momento "uau": a roda do mapa se desenha, e os três signos chegam um de cada vez. */
function Revelation({ firstName, chart, signs, onNext }: { firstName: string; chart: NatalChart; signs: Signs; onNext: () => void }) {
  return (
    <div>
      <p className="text-apricot">O céu do dia em que você nasceu</p>
      <h1 className="mt-2 text-4xl leading-tight sm:text-5xl">
        {firstName}, você é de {signs.sun.name} com Lua em {signs.moon.name}.
      </h1>
      <div className="wheel-glow mx-auto mt-4 max-w-[17rem] sm:mt-6 sm:max-w-sm">
        <ChartWheel chart={chart} drawn />
      </div>
      <BigThreeRow {...signs} className="reveal-steps mt-4" />
      <div className="reveal-after">
        <p className="mt-8 text-lg text-zinc-300">
          {signs.sun.name} explica muito, mas não tudo: é a Lua que diz como você sente. Mais três perguntas e o seu retrato fica pronto.
        </p>
        <StickyAction><Button size="lg" onClick={onNext} className="w-full sm:w-auto">Continuar</Button></StickyAction>
      </div>
    </div>
  );
}

/**
 * O fim: o Sol aberto, a Lua e o ascendente desfocados, o cartão do Big 3 para postar
 * e o cadastro numa folha que sobe por cima do retrato.
 */
function Result({ firstName, name, answers, signs, freeFeatures, shareUrl, onBack }: {
  firstName: string;
  name: string;
  answers: QuizAnswers;
  signs: Signs;
  freeFeatures: string[];
  shareUrl: string;
  onBack: () => void;
}) {
  const [sheetOpen, setSheetOpen] = useState(false);

  // a folha sobe sozinha depois de a pessoa ver o retrato por um instante
  useEffect(() => {
    const timer = setTimeout(() => setSheetOpen(true), 2500);
    return () => clearTimeout(timer);
  }, []);

  const lock = (
    <div className="max-w-sm rounded-2xl border border-white/12 bg-sky-raised/95 p-6 text-center shadow-2xl">
      <p className="font-display text-2xl text-zinc-50">A sua Lua e o seu ascendente estão aqui</p>
      <p className="mt-2 text-zinc-300">Crie a sua conta grátis para ler o retrato inteiro e guardar o seu mapa.</p>
      <button type="button" onClick={() => setSheetOpen(true)} className="mt-4 font-medium text-apricot underline underline-offset-4">Criar conta e ler</button>
    </div>
  );

  const query = new URLSearchParams({ sol: signs.sun.slug, lua: signs.moon.slug, ...(signs.ascendant ? { asc: signs.ascendant.slug } : {}) });
  const big3Text = `Meu Big 3: Sol em ${signs.sun.name}, Lua em ${signs.moon.name}${signs.ascendant ? ` e Ascendente em ${signs.ascendant.name}` : ""}. Qual é o seu?`;

  return (
    <div className="mx-auto max-w-3xl">
      <button type="button" onClick={onBack} className="text-zinc-400 hover:text-zinc-100">← Voltar</button>
      <h1 className="mt-6 text-4xl leading-tight sm:text-6xl">{firstName}, este é o seu retrato.</h1>
      <p className="mt-3 text-lg text-zinc-300">Calculado com as posições exatas do céu no dia em que você nasceu.</p>
      <div className="mt-10">
        <BigThree {...signs} lock={lock} />
      </div>

      <section className="mt-16 flex flex-col items-start gap-6 border-t border-white/10 pt-10 sm:flex-row sm:items-center">
        {/* eslint-disable-next-line @next/next/no-img-element -- imagem gerada na hora pela rota de compartilhamento */}
        <img src={`/api/share/big3?${query}&format=feed&preview=1`} alt={big3Text} width={160} height={200} className="w-40 rounded-xl border border-white/10" />
        <div>
          <h2 className="text-3xl">Este cartão é seu</h2>
          <p className="mt-2 max-w-md text-zinc-300">O seu Big 3 pronto para os Stories, ou para mandar a quem você quer ver descobrir o próprio.</p>
          <div className="mt-4">
            <ShareMenu imageUrl={`/api/share/big3?${query}`} link={shareUrl} title="Meu Big 3" text={big3Text} kind="big3" label="Compartilhar meu Big 3" />
          </div>
        </div>
      </section>

      <SignupSheet open={sheetOpen} onOpen={() => setSheetOpen(true)} onClose={() => setSheetOpen(false)} firstName={firstName}>
        <ul className="mt-4 space-y-1.5 text-sm text-zinc-300">
          {["O retrato inteiro, com a Lua e o ascendente", ...freeFeatures].map((f) => (
            <li key={f} className="flex gap-3"><span className="text-apricot" aria-hidden>✦</span>{f}</li>
          ))}
        </ul>
        <div className="mt-6">
          <SignUpForm defaultName={name} quiz={JSON.stringify(answers)} />
        </div>
      </SignupSheet>
    </div>
  );
}

/**
 * O cadastro numa folha presa embaixo da tela. Aberta, cobre o retrato (que fica atrás, escurecido);
 * fechada, vira uma faixa com o convite, que reabre a folha.
 */
function SignupSheet({ open, onOpen, onClose, firstName, children }: { open: boolean; onOpen: () => void; onClose: () => void; firstName: string; children: ReactNode }) {
  return (
    <>
      <div aria-hidden onClick={onClose} data-open={open} className="soft-panel fixed inset-0 z-30 bg-[#0b0e20]/60" />

      <section
        aria-label="Criar conta"
        data-open={open}
        className="soft-panel from-bottom fixed inset-x-0 bottom-0 z-40 mx-auto max-h-[88vh] max-w-xl overflow-y-auto rounded-t-3xl border border-b-0 border-white/12 bg-sky-raised px-5 pt-3 pb-8 shadow-2xl sm:px-8"
      >
        <div className="mx-auto h-1 w-10 rounded-full bg-white/20" aria-hidden />
        <div className="mt-4 flex items-start justify-between gap-4">
          <h2 className="text-3xl leading-tight">Crie a sua conta grátis, {firstName}</h2>
          <button type="button" onClick={onClose} className="shrink-0 pt-2 text-sm text-zinc-400 hover:text-zinc-100">Agora não</button>
        </div>
        <p className="mt-2 text-zinc-300">Sem cartão. As suas respostas já vão junto.</p>
        {children}
      </section>

      <div data-open={!open} className="soft-panel fixed inset-x-0 bottom-0 z-30 border-t border-white/10 bg-sky/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center gap-4">
          <p className="flex-1 text-sm text-zinc-300">Falta pouco para ler a sua Lua e o seu ascendente.</p>
          <Button onClick={onOpen}>Criar conta</Button>
        </div>
      </div>
    </>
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
      {value && <StickyAction><Button size="lg" onClick={onKeep} className="w-full sm:w-auto">Continuar</Button></StickyAction>}
    </>
  );
}

/** Focos da vida: várias escolhas, então precisa de um "Continuar". */
function FocusQuestion({ initial, onDone }: { initial: string[]; onDone: (values: string[]) => void }) {
  const [chosen, setChosen] = useState(initial);
  return (
    <Question title="O que mais pede atenção na sua vida agora?" hint={`Escolha até ${MAX_FOCUS}. Seu dia e as previsões dão mais espaço a esses temas.`}>
      <ChoiceChips legend={`Até ${MAX_FOCUS} temas`} name="lifeFocus" options={LIFE_FOCUS} multiple max={MAX_FOCUS} defaultValue={initial} onChange={setChosen} />
      <StickyAction>
        <Button size="lg" disabled={chosen.length === 0} onClick={() => onDone(chosen)} className="w-full sm:w-auto">Continuar</Button>
      </StickyAction>
    </Question>
  );
}

/** No celular, o botão da vez fica preso no pé da tela, onde o polegar alcança; no computador, segue o conteúdo. */
function StickyAction({ children }: { children: ReactNode }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-20 border-t border-white/10 bg-sky/90 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur sm:static sm:mt-8 sm:border-0 sm:bg-transparent sm:p-0 sm:backdrop-blur-none">
      {children}
    </div>
  );
}

function Question({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="question">
      <h1 className="text-4xl leading-tight sm:text-5xl">{title}</h1>
      {hint && <p className="question-hint mt-3 text-zinc-400 sm:text-lg">{hint}</p>}
      <div className="mt-8">{children}</div>
    </section>
  );
}

const list = (value: string | undefined) => (value ? [value] : []);
