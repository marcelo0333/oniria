import type { User } from "@prisma/client";

/**
 * O que a pessoa conta sobre si na trilha de boas-vindas (/app/boas-vindas)
 * e como isso entra nas leituras.
 *
 * Cada lista guarda o valor salvo no banco (`value`), o texto da tela (`label`)
 * e, quando precisa, o texto que vai para a IA (`forAi`).
 */

export type Option = { value: string; label: string; forAi?: string };

/** Como a pessoa se identifica; nas leituras, define a concordância do texto. */
export const TREATMENTS: Option[] = [
  { value: "feminino", label: "Mulher", forAi: "Trate a pessoa no feminino (ex.: 'bem-vinda', 'atenta')." },
  { value: "masculino", label: "Homem", forAi: "Trate a pessoa no masculino (ex.: 'bem-vindo', 'atento')." },
  { value: "neutro", label: "Não binário", forAi: "Use linguagem neutra de gênero: fale com 'você' e evite adjetivos com 'o' ou 'a' marcados." },
];

export const LOVE_STATUSES: Option[] = [
  { value: "sozinho", label: "Sem ninguém agora", forAi: "sem relacionamento no momento" },
  { value: "conhecendo", label: "Conhecendo alguém", forAi: "conhecendo alguém, começo de relação" },
  { value: "namorando", label: "Namorando", forAi: "namorando" },
  { value: "uniao", label: "Casamento ou união", forAi: "casada(o) ou em união estável" },
  { value: "complicado", label: "É complicado", forAi: "numa relação indefinida ou difícil" },
];

/** Quem está com alguém: a trilha oferece deixar essa pessoa pronta para o mapa do casal. */
export const hasSomeone = (loveStatus: string | null | undefined) => !!loveStatus && loveStatus !== "sozinho";

export const MAX_FOCUS = 3;

export const LIFE_FOCUS: Option[] = [
  { value: "amor", label: "Amor" },
  { value: "trabalho", label: "Trabalho e carreira" },
  { value: "dinheiro", label: "Dinheiro" },
  { value: "familia", label: "Família e amizades" },
  { value: "saude", label: "Saúde e corpo" },
  { value: "espiritualidade", label: "Espiritualidade" },
  { value: "autoconhecimento", label: "Autoconhecimento" },
];

export const DREAM_RECALL: Option[] = [
  { value: "quase-sempre", label: "Quase toda noite", forAi: "lembra dos sonhos quase toda noite" },
  { value: "as-vezes", label: "Algumas vezes por semana", forAi: "lembra dos sonhos algumas vezes por semana" },
  { value: "raramente", label: "Raramente", forAi: "raramente lembra dos sonhos" },
];

export const DREAM_THEMES: Option[] = [
  { value: "queda", label: "Queda" },
  { value: "agua", label: "Água e mar" },
  { value: "perseguicao", label: "Perseguição" },
  { value: "voo", label: "Voar" },
  { value: "dentes", label: "Dentes" },
  { value: "casa", label: "Casas e cômodos" },
  { value: "partiram", label: "Pessoas que já partiram" },
  { value: "atraso", label: "Atraso ou prova" },
  { value: "animais", label: "Animais" },
  { value: "ex", label: "Ex-amores" },
];

export const valuesOf = (options: Option[]) => options.map((o) => o.value) as [string, ...string[]];

const optionOf = (options: Option[], value: string | null | undefined) => options.find((o) => o.value === value);
const labelsOf = (options: Option[], values: string[]) => values.map((v) => optionOf(options, v)?.label.toLowerCase()).filter(Boolean).join(", ");

// ───────── a trilha ─────────

export const STEPS = [
  { slug: "voce", title: "Como a Oniria deve falar com você?" },
  { slug: "nascimento", title: "Quando e onde você nasceu?" },
  { slug: "amor", title: "Como está o amor agora?" },
  { slug: "focos", title: "O que mais pede atenção na sua vida?" },
  { slug: "sonhos", title: "E os seus sonhos?" },
] as const;

export type StepSlug = (typeof STEPS)[number]["slug"];

export const isStep = (slug: string | undefined): slug is StepSlug => STEPS.some((s) => s.slug === slug);

export type AboutYou = Pick<User, "treatment" | "fullName" | "birthDate" | "loveStatus" | "lifeFocus" | "dreamRecall" | "recurringDreams" | "dreamThemes">;

/** O primeiro passo que a pessoa ainda não respondeu (ou o primeiro, se respondeu tudo). */
export function firstUnanswered(user: AboutYou): StepSlug {
  const answered: Record<StepSlug, boolean> = {
    voce: !!user.treatment,
    nascimento: !!user.birthDate,
    amor: !!user.loveStatus,
    focos: user.lifeFocus.length > 0,
    sonhos: !!user.dreamRecall,
  };
  return STEPS.find((s) => !answered[s.slug])?.slug ?? "voce";
}

// ───────── nas leituras ─────────

type Topic = "amor" | "focos" | "sonhos";

/**
 * Linhas para o prompt das leituras: como tratar a pessoa e o que ela contou sobre os temas pedidos.
 * Só entra o que foi respondido; quem pulou a trilha recebe a leitura de sempre.
 *
 * @example aboutYouLines(user, ["amor", "focos"])
 */
export function aboutYouLines(user: AboutYou, topics: Topic[]): string[] {
  const lines = [optionOf(TREATMENTS, user.treatment)?.forAi ?? ""];

  if (topics.includes("amor")) {
    const love = optionOf(LOVE_STATUSES, user.loveStatus)?.forAi;
    if (love) lines.push(`Momento amoroso, segundo a própria pessoa: ${love}.`);
  }
  if (topics.includes("focos")) {
    const focus = labelsOf(LIFE_FOCUS, user.lifeFocus);
    if (focus) lines.push(`Temas que mais pedem atenção na vida dela agora: ${focus}. Dê um pouco mais de espaço a eles, sem forçar.`);
  }
  if (topics.includes("sonhos")) {
    const recall = optionOf(DREAM_RECALL, user.dreamRecall)?.forAi;
    if (recall) lines.push(`Sobre os sonhos: ${recall}${user.recurringDreams ? " e tem um sonho que se repete" : ""}.`);
    const themes = labelsOf(DREAM_THEMES, user.dreamThemes);
    if (themes) lines.push(`Temas que costumam aparecer nos sonhos dela: ${themes}.`);
  }
  return lines.filter(Boolean);
}
