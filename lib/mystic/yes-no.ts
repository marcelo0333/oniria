/**
 * Tarot sim ou não: uma carta dos Arcanos Maiores responde à pergunta.
 * A resposta de cada carta segue a leitura tradicional; invertida, a resposta enfraquece
 * (o sim vira talvez, o talvez vira não e o não vira talvez, porque o bloqueio também perde força).
 */

export type YesNoAnswer = "sim" | "não" | "talvez";

export const ANSWER_LABEL: Record<YesNoAnswer, string> = { sim: "Sim", não: "Não", talvez: "Talvez" };

/** Resposta de cada Arcano Maior de pé, pelo id da carta. */
const UPRIGHT: Record<number, YesNoAnswer> = {
  0: "sim", // O Louco: sim, se você aceitar o risco
  1: "sim", // O Mago
  2: "talvez", // A Sacerdotisa: a resposta ainda não está à vista
  3: "sim", // A Imperatriz
  4: "sim", // O Imperador
  5: "sim", // O Hierofante: sim, pelo caminho tradicional
  6: "sim", // Os Enamorados
  7: "sim", // O Carro
  8: "sim", // A Força
  9: "talvez", // O Eremita: ainda é tempo de pensar
  10: "sim", // A Roda da Fortuna
  11: "talvez", // A Justiça: depende do que for justo
  12: "talvez", // O Enforcado: espere
  13: "não", // A Morte: o que era já acabou
  14: "talvez", // A Temperança: sim, mas devagar
  15: "não", // O Diabo
  16: "não", // A Torre
  17: "sim", // A Estrela
  18: "talvez", // A Lua: há coisas que você ainda não vê
  19: "sim", // O Sol
  20: "sim", // O Julgamento
  21: "sim", // O Mundo
};

const WEAKENED: Record<YesNoAnswer, YesNoAnswer> = { sim: "talvez", talvez: "não", não: "talvez" };

export function yesNoAnswer(cardId: number, reversed: boolean): YesNoAnswer {
  const answer = UPRIGHT[cardId];
  return reversed ? WEAKENED[answer] : answer;
}

/** Quantas perguntas de sim ou não cada pessoa pode tirar por dia (evita tirar até sair o "sim"). */
export const YES_NO_DRAWS_PER_DAY = 5;
