/** Tarot do amor: tiragens prontas para as perguntas mais buscadas e o significado amoroso de cada Arcano Maior. */

export type LoveSpread = {
  slug: string;
  question: string; // como aparece para a pessoa
  short: string;
  positions: [string, string, string];
  needsName?: boolean; // pergunta sobre uma pessoa específica
};

export const LOVE_SPREADS: LoveSpread[] = [
  { slug: "pensa-em-mim", question: "Essa pessoa pensa em mim?", short: "O que ela sente e não diz", positions: ["O que ela sente", "O que ela não diz", "O que vem por aí"], needsName: true },
  { slug: "tem-futuro", question: "Esse amor tem futuro?", short: "Para onde vocês estão indo", positions: ["Onde vocês estão", "O que pesa entre vocês", "Para onde vai"], needsName: true },
  { slug: "vamos-voltar", question: "Vamos voltar?", short: "A chance de uma segunda vez", positions: ["Por que terminou", "O que mudou desde então", "A chance de voltar"], needsName: true },
  { slug: "novo-amor", question: "Quando chega um novo amor?", short: "Como o amor vai chegar", positions: ["Seu coração hoje", "O que ainda bloqueia", "Como o amor chega"] },
];

export const LOVE_SPREAD_BY_SLUG = Object.fromEntries(LOVE_SPREADS.map((s) => [s.slug, s])) as Record<string, LoveSpread>;

/** Leitura amorosa tradicional por carta (id do Arcano): de pé e invertida. */
export const LOVE_MEANING: Record<number, { up: string; rev: string }> = {
  0: { up: "Um amor leve e espontâneo, sem roteiro. Há vontade de viver algo novo, mesmo sem garantias.", rev: "Falta de compromisso ou medo de se entregar. Alguém aqui ainda quer liberdade demais." },
  1: { up: "Iniciativa e encanto. A pessoa sabe o que quer e tem como conquistar; o primeiro passo está nas mãos de alguém.", rev: "Promessas bonitas que não viram ação. Atenção a palavras sem atitude." },
  2: { up: "Sentimentos guardados em silêncio. Há mais por baixo da superfície do que é dito; a intuição está certa.", rev: "Segredos e distância emocional. Algo não está sendo contado." },
  3: { up: "Carinho, desejo e cuidado. Um amor que floresce, acolhe e quer crescer junto.", rev: "Carência ou cuidado de um lado só. Nutra a relação sem se esquecer de si." },
  4: { up: "Estabilidade e intenção séria. Quem aparece aqui quer construir, com regras claras.", rev: "Controle ou frieza. A relação precisa de menos comando e mais diálogo." },
  5: { up: "Compromisso e valores em comum. Um passo formal pode estar perto.", rev: "Relação fora do convencional, ou pressão para seguir regras que não são de vocês." },
  6: { up: "Atração verdadeira e uma escolha do coração. A carta mais clara de união do baralho.", rev: "Dúvida entre caminhos ou valores desalinhados. Uma escolha está sendo adiada." },
  7: { up: "Movimento e decisão. Alguém está indo atrás do que quer, e isso pode incluir você.", rev: "Cada um puxando para um lado. Falta direção comum." },
  8: { up: "Um amor que resiste pela paciência e pela ternura. A delicadeza vence o orgulho.", rev: "Ciúme, insegurança ou orgulho atrapalhando. Respire antes de reagir." },
  9: { up: "Um tempo de recolhimento. A pessoa está se ouvindo antes de se abrir.", rev: "Isolamento que já passou do ponto. A solidão virou escudo." },
  10: { up: "Virada do destino a favor. Encontros e reencontros que parecem coincidência.", rev: "Ciclos que se repetem. O mesmo padrão volta até ser entendido." },
  11: { up: "Verdade e equilíbrio. A relação pede honestidade e reciprocidade, e é isso que vai decidir.", rev: "Desequilíbrio: alguém dá mais do que recebe. Algo precisa ser acertado." },
  12: { up: "Uma pausa. Nada se resolve com pressa agora; mudar o ponto de vista revela o que importa.", rev: "Esperar demais por alguém que não decide. Hora de parar de adiar a própria vida." },
  13: { up: "Fim de um ciclo para abrir espaço ao novo. A relação como era já se transformou.", rev: "Apego ao que já acabou. Deixar ir é o que libera o próximo capítulo." },
  14: { up: "Harmonia que se constrói aos poucos. Paciência e acordos trazem a paz.", rev: "Excessos e desencontros de ritmo. Falta medida dos dois lados." },
  15: { up: "Desejo intenso e uma ligação difícil de largar. Atração forte, nem sempre saudável.", rev: "Libertação de uma relação que prendia. A corrente está se soltando." },
  16: { up: "Uma verdade que chega de repente e muda tudo. Doloroso, mas libertador.", rev: "Uma crise adiada. Evitar a conversa só aumenta a tensão." },
  17: { up: "Esperança e cura. Depois de um período difícil, o amor volta a parecer possível.", rev: "Desânimo passageiro. Não feche o coração por causa de uma fase." },
  18: { up: "Confusão e fantasia. Nem tudo é o que parece; vá com calma antes de concluir.", rev: "A névoa se dissipa. Uma verdade escondida vem à tona." },
  19: { up: "Alegria, calor e reciprocidade. Um amor claro, feliz e sem jogos.", rev: "Felicidade um pouco nublada, mas presente. A luz volta logo." },
  20: { up: "Um chamado para recomeçar. Reencontros e segundas chances com mais maturidade.", rev: "Mágoas antigas impedem o perdão. O passado ainda pesa." },
  21: { up: "Plenitude e realização. Um ciclo amoroso que se completa da forma certa.", rev: "Falta pouco para fechar algo. Um último passo está pendente." },
};

export const loveMeaning = (id: number, reversed: boolean) => (reversed ? LOVE_MEANING[id].rev : LOVE_MEANING[id].up);
