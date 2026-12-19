import { seeded } from "./tarot";

/**
 * Baralho cigano (Lenormand): 36 cartas, sem cartas invertidas.
 * Cada carta traz no canto a carta de baralho comum que a acompanha nos baralhos tradicionais.
 */

export type GypsyCard = {
  number: number;
  name: string;
  /** carta de baralho comum impressa no canto (ex.: "9♥") */
  inset: string;
  keywords: [string, string, string];
  meaning: string;
};

const card = (number: number, name: string, inset: string, keywords: GypsyCard["keywords"], meaning: string): GypsyCard => ({ number, name, inset, keywords, meaning });

export const GYPSY_DECK: GypsyCard[] = [
  card(1, "O Cavaleiro", "9♥", ["notícias", "chegada", "movimento"], "Algo chega depressa: uma notícia, uma visita, um passo à frente. O que estava parado começa a andar."),
  card(2, "O Trevo", "6♦", ["sorte", "oportunidade", "leveza"], "Uma pequena sorte, rápida. Aproveite a brecha enquanto ela está aberta, sem pensar demais."),
  card(3, "O Navio", "10♠", ["viagem", "mudança", "distância"], "Partida e horizonte. Uma mudança de lugar ou de ponto de vista, ou alguém que está longe."),
  card(4, "A Casa", "K♥", ["lar", "família", "segurança"], "O lar, a família e a base. O assunto envolve segurança, rotina e o lugar onde você se sente em casa."),
  card(5, "A Árvore", "7♥", ["saúde", "raízes", "crescimento lento"], "Crescimento que leva tempo. Fala de saúde, de raízes e do que se constrói com paciência."),
  card(6, "As Nuvens", "K♣", ["dúvida", "confusão", "instabilidade"], "Uma fase nublada: falta clareza. Não decida no meio da confusão; espere o céu abrir."),
  card(7, "A Serpente", "Q♣", ["desvio", "cautela", "desejo"], "Um caminho sinuoso. Atenção a intenções escondidas, inclusive as suas; aja com estratégia."),
  card(8, "O Caixão", "9♦", ["fim", "pausa", "transformação"], "Algo termina para dar lugar a outra coisa. Um encerramento necessário, mesmo que pese."),
  card(9, "O Buquê", "Q♠", ["presente", "alegria", "gentileza"], "Um presente, um convite, um elogio. Alegria sincera e gestos de carinho."),
  card(10, "A Foice", "J♦", ["corte", "decisão", "rapidez"], "Um corte súbito ou uma decisão rápida. O que precisa ser cortado, cai de uma vez."),
  card(11, "O Chicote", "J♣", ["conflito", "repetição", "tensão"], "Discussões que se repetem e energia acumulada. Fala de atritos e também de esforço contínuo."),
  card(12, "Os Pássaros", "7♦", ["conversa", "nervosismo", "contato"], "Muita conversa, mensagens e uma certa agitação. Fale com calma e escute de verdade."),
  card(13, "A Criança", "J♠", ["começo", "inocência", "novidade"], "Um começo pequeno e sincero. Algo novo, ainda frágil, que pede cuidado e leveza."),
  card(14, "A Raposa", "9♣", ["esperteza", "trabalho", "desconfiança"], "Inteligência prática e jogo de cintura. Também avisa: nem tudo é o que parece."),
  card(15, "O Urso", "10♣", ["força", "proteção", "poder"], "Força, proteção e autoridade. Alguém forte por perto, ou a sua própria força sendo testada."),
  card(16, "A Estrela", "6♥", ["esperança", "guia", "inspiração"], "Uma direção clara depois da noite. Esperança fundamentada e um sonho que se mostra possível."),
  card(17, "A Cegonha", "Q♥", ["mudança", "renovação", "melhora"], "Uma mudança para melhor. Algo se renova, se muda de lugar ou ganha uma nova fase."),
  card(18, "O Cachorro", "10♥", ["amizade", "lealdade", "confiança"], "Lealdade e amizade verdadeira. Uma pessoa de confiança está do seu lado."),
  card(19, "A Torre", "6♠", ["instituição", "solidão", "estrutura"], "Estruturas, instituições e limites. Também fala de se proteger, às vezes sozinho demais."),
  card(20, "O Jardim", "8♠", ["social", "público", "encontros"], "Encontros, grupos e vida social. O assunto sai do privado e vai para o público."),
  card(21, "A Montanha", "8♣", ["obstáculo", "atraso", "persistência"], "Um obstáculo no caminho. Não é um não: é um caminho mais longo, que pede persistência."),
  card(22, "Os Caminhos", "Q♦", ["escolha", "alternativas", "decisão"], "Uma encruzilhada. Há mais de uma saída; a escolha é sua e precisa ser feita."),
  card(23, "O Rato", "7♣", ["perda", "desgaste", "preocupação"], "Algo se desgasta aos poucos: tempo, dinheiro, energia. Veja o que está te consumindo."),
  card(24, "O Coração", "J♥", ["amor", "afeto", "paixão"], "Amor e afeto sinceros. O coração está envolvido, e isso pesa na resposta."),
  card(25, "O Anel", "A♣", ["compromisso", "acordo", "ciclo"], "Compromisso, aliança e acordos. Algo se firma, se promete ou se repete em ciclos."),
  card(26, "O Livro", "10♦", ["segredo", "estudo", "conhecimento"], "Um segredo ou algo ainda não revelado. Também fala de estudo e do que você precisa aprender."),
  card(27, "A Carta", "7♠", ["mensagem", "documento", "notícia escrita"], "Uma mensagem, um documento, uma notícia por escrito. Algo vai ser comunicado."),
  card(28, "O Cigano", "A♥", ["homem", "o outro", "presença masculina"], "Um homem importante na questão, ou o próprio consulente, se for homem."),
  card(29, "A Cigana", "A♠", ["mulher", "a outra", "presença feminina"], "Uma mulher importante na questão, ou a própria consulente, se for mulher."),
  card(30, "Os Lírios", "K♠", ["paz", "maturidade", "harmonia"], "Paz, maturidade e serenidade. As coisas se acalmam e ganham sabedoria."),
  card(31, "O Sol", "A♦", ["sucesso", "energia", "clareza"], "Sucesso, vitalidade e clareza. A carta mais luminosa do baralho: dá certo."),
  card(32, "A Lua", "8♥", ["reconhecimento", "emoção", "intuição"], "Reconhecimento, sensibilidade e intuição. Seu valor começa a ser visto."),
  card(33, "A Chave", "8♦", ["solução", "abertura", "certeza"], "A solução existe e está ao seu alcance. Uma porta se abre; é um sim forte."),
  card(34, "Os Peixes", "K♦", ["dinheiro", "abundância", "negócios"], "Dinheiro, negócios e fartura. Fala de ganhos e de fluxo material."),
  card(35, "A Âncora", "9♠", ["estabilidade", "firmeza", "permanência"], "Estabilidade e permanência. Algo se firma e dura, no trabalho ou na relação."),
  card(36, "A Cruz", "6♣", ["destino", "fardo", "fé"], "Um peso a carregar e uma prova de fé. O que é do destino pede aceitação e coragem."),
];

export const GYPSY_BY_NUMBER = Object.fromEntries(GYPSY_DECK.map((c) => [c.number, c])) as Record<number, GypsyCard>;

/** As três posições da tiragem: no baralho cigano, as cartas também se leem juntas, como uma frase. */
export const GYPSY_POSITIONS = ["Onde você está", "O que move a situação", "Para onde vai"] as const;

export type DrawnGypsyCard = { number: number; position: string };

/** Sorteia três cartas diferentes; a mesma semente dá a mesma tiragem. */
export function drawGypsyCards(seed: string): DrawnGypsyCard[] {
  const random = seeded(seed);
  const deck = GYPSY_DECK.map((c) => c.number);
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return GYPSY_POSITIONS.map((position, i) => ({ number: deck[i], position }));
}
