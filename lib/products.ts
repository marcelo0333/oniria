import type { UsageKind } from "@prisma/client";
import { effectivePlan, SUBSCRIBER_DISCOUNT, TRIAL_LIMITS } from "./plans";
import { FORECAST_YEAR } from "./mystic/year";

/** Catálogo de consultas avulsas (pagamento único, Pix ou cartão). Preços em centavos (BRL). */
export type Product = {
  id: string;
  kind: UsageKind;
  quantity: number;
  amount: number;
  name: string;
  short: string;
  description: string;
  bullets: string[];
  icon: string;
  href: string; // onde o crédito é usado no app
  highlight?: boolean;
  exclusive?: boolean; // vendido só como consulta avulsa (assinantes têm desconto)
  /**
   * Combo: os créditos que a compra libera, quando são de mais de um tipo.
   * Nunca mude os créditos de um combo já vendido; crie outro id (o reembolso usa esta lista).
   */
  grants?: Grant[];
};

export type Grant = { kind: UsageKind; quantity: number };

export const PRODUCTS: Product[] = [
  {
    id: "seu-ano",
    kind: "YEAR_FORECAST",
    quantity: 1,
    amount: 4990,
    name: `Seu ${FORECAST_YEAR}`,
    short: `Previsões para o seu ${FORECAST_YEAR}, mês a mês`,
    description: `O céu de ${FORECAST_YEAR} cruzado com o seu mapa: os trânsitos de Júpiter, Saturno e dos planetas lentos sobre os seus planetas, os eclipses e o seu ano pessoal na numerologia.`,
    bullets: ["12 meses, um a um", "Melhores meses para amor e carreira", "Eclipses e trânsitos do seu mapa", "Palavra do ano e ano pessoal"],
    icon: "🎆",
    href: "/app/seu-ano",
    highlight: true,
    exclusive: true,
  },
  {
    id: "revolucao-solar",
    kind: "SOLAR_RETURN",
    quantity: 1,
    amount: 4490,
    name: "Revolução Solar",
    short: "Previsões para o seu ano astrológico",
    description: "O mapa do momento exato em que o Sol volta à posição do seu nascimento: os temas, oportunidades e desafios dos seus próximos 12 meses.",
    bullets: ["Mapa da Revolução Solar calculado", "Amor, carreira e dinheiro no ano", "Temas por trimestre e conselho do ano", "Fica salvo para sempre no seu painel"],
    icon: "☀️",
    href: "/app/revolucao-solar",
    exclusive: true,
  },
  {
    id: "mapa-astral-completo",
    kind: "ASTRAL_FULL",
    quantity: 1,
    amount: 5990,
    name: "Mapa astral completo",
    short: "O seu mapa inteiro, casa por casa",
    description: "Tudo do essencial e mais: Mercúrio, Júpiter e Saturno, os nodos lunares (o caminho da sua vida), as 12 casas uma a uma e todos os aspectos do seu mapa explicados.",
    bullets: ["Tudo do mapa essencial", "As 12 casas, uma a uma", "Nodos lunares, Mercúrio, Júpiter e Saturno", "Todos os aspectos explicados"],
    icon: "🪐",
    href: "/app/mapa-astral",
    highlight: true,
  },
  {
    id: "mapa-e-ano",
    kind: "ASTRAL_FULL",
    quantity: 1,
    amount: 7990,
    name: `Mapa completo + Seu ${FORECAST_YEAR}`,
    short: `Quem você é e o que ${FORECAST_YEAR} guarda, juntos`,
    description: `O mapa astral completo e as previsões do seu ${FORECAST_YEAR} mês a mês, com desconto por levar os dois.`,
    bullets: ["Mapa astral completo", `Seu ${FORECAST_YEAR}, mês a mês`, "Mais barato que comprar separados"],
    icon: "🌠",
    href: "/app/mapa-astral",
    exclusive: true,
    grants: [{ kind: "ASTRAL_FULL", quantity: 1 }, { kind: "YEAR_FORECAST", quantity: 1 }],
  },
  {
    id: "ano-completo",
    kind: "YEAR_FORECAST",
    quantity: 1,
    amount: 6990,
    name: `Seu ${FORECAST_YEAR} + Revolução Solar`,
    short: "O ano do calendário e o seu ano astrológico",
    description: `As previsões de ${FORECAST_YEAR} mês a mês e a Revolução Solar, do seu aniversário ao próximo: as duas formas de olhar o ano, com desconto por levar juntas.`,
    bullets: [`Seu ${FORECAST_YEAR}, mês a mês`, "Revolução Solar do seu aniversário", "Mais barato que comprar separados"],
    icon: "🌅",
    href: "/app/seu-ano",
    exclusive: true,
    grants: [{ kind: "YEAR_FORECAST", quantity: 1 }, { kind: "SOLAR_RETURN", quantity: 1 }],
  },
  {
    id: "mapa-astral",
    kind: "ASTRAL",
    quantity: 1,
    amount: 2490,
    name: "Mapa astral essencial",
    short: "Sol, Lua, ascendente e o principal do seu mapa",
    description: "As sete partes que mais dizem sobre você: essência, emoções, ascendente, amor, carreira, sonhos e desafios.",
    bullets: ["7 seções personalizadas", "Roda do mapa e posições exatas", "Aspectos principais explicados"],
    icon: "✨",
    href: "/app/mapa-astral",
  },
  {
    id: "sonho",
    kind: "DREAM",
    quantity: 1,
    amount: 490,
    name: "Interpretação de sonho",
    short: "1 sonho interpretado com 2 imagens",
    description: "Interpretação completa de um sonho, cruzada com a Lua da noite e o seu signo, com imagem da cena e da emoção.",
    bullets: ["Interpretação + simbolismo", "2 imagens geradas por IA", "Salvo no seu diário"],
    icon: "🌙",
    href: "/app/sonhos/novo",
  },
  {
    id: "sonhos-5",
    kind: "DREAM",
    quantity: 5,
    amount: 1790,
    name: "Pacote 5 sonhos",
    short: "5 interpretações — economize 27%",
    description: "Cinco interpretações completas de sonhos para usar quando quiser. Os créditos não expiram.",
    bullets: ["5 interpretações completas", "2 imagens por sonho", "Créditos não expiram"],
    icon: "🌌",
    href: "/app/sonhos/novo",
  },
  {
    id: "tarot-3",
    kind: "TAROT_THREE",
    quantity: 1,
    amount: 790,
    name: "Tarot de 3 cartas",
    short: "Passado, presente e futuro",
    description: "Uma tiragem dos Arcanos Maiores para a sua pergunta, com interpretação de cada carta e conselho prático.",
    bullets: ["Sua pergunta ou tema", "3 cartas interpretadas", "Conselho final"],
    icon: "🔮",
    href: "/app/tarot",
  },
  {
    id: "tarot-amor",
    kind: "LOVE_TAROT",
    quantity: 1,
    amount: 990,
    name: "Tarot do amor",
    short: "Ele pensa em mim? Vamos voltar? Tem futuro?",
    description: "Três cartas para a sua pergunta do coração. A primeira é grátis; desbloqueie as outras duas e a leitura completa feita para a sua história.",
    bullets: ["A primeira carta é grátis", "Leitura feita para a sua pergunta", "Resposta direta e conselho"],
    icon: "💌",
    href: "/app/tarot-do-amor",
  },
  {
    id: "tarot-sim-ou-nao",
    kind: "YES_NO_TAROT",
    quantity: 1,
    amount: 290,
    name: "Tarot sim ou não",
    short: "Uma pergunta, uma carta, uma resposta",
    description: "A carta e a resposta (sim, não ou talvez) saem de graça. A leitura explica o porquê para a sua pergunta e o que fazer agora.",
    bullets: ["A carta e a resposta são grátis", "O porquê, para a sua pergunta", "O que fazer agora"],
    icon: "🌗",
    href: "/app/tarot#sim-ou-nao",
  },
  {
    id: "baralho-cigano",
    kind: "GYPSY_DECK",
    quantity: 1,
    amount: 990,
    name: "Baralho cigano",
    short: "Três cartas lidas como uma frase",
    description: "As 36 cartas do baralho cigano. Três saem para a sua pergunta: a primeira você vê de graça; a leitura junta as três numa resposta só.",
    bullets: ["A primeira carta é grátis", "As três cartas lidas juntas", "Resposta direta e conselho"],
    icon: "🍀",
    href: "/app/baralho-cigano",
  },
  {
    id: "mapa-do-casal",
    kind: "COUPLE_MAP",
    quantity: 1,
    amount: 3990,
    name: "Mapa do casal",
    short: "Os dois mapas inteiros, cruzados",
    description: "A sinastria do casal: como o Sol, a Lua, Vênus, Marte e os outros planetas de um conversam com os do outro. Atração, emoções, conversa, o que sustenta a relação a longo prazo e onde ela pede cuidado.",
    bullets: ["Mapa de cada um calculado", "Os aspectos entre os dois mapas", "Atração, emoções, conversa e futuro", "Convide a outra pessoa por link"],
    icon: "💑",
    href: "/app/mapa-do-casal",
  },
  {
    id: "imagens-do-casal",
    kind: "COUPLE_IMAGES",
    quantity: 1,
    amount: 1490,
    name: "Imagens do casal",
    short: "Como a IA imagina o futuro de vocês",
    description: "Duas ilustrações criadas a partir do mapa do casal: o futuro de vocês juntos e o filho que o céu de vocês imagina. Ilustrações simbólicas, sem uso de fotos.",
    bullets: ["2 ilustrações a partir dos dois mapas", "Sem enviar fotos de ninguém", "Para guardar e compartilhar"],
    icon: "🖼️",
    href: "/app/mapa-do-casal",
    exclusive: true,
  },
  {
    id: "compatibilidade",
    kind: "COMPATIBILITY",
    quantity: 1,
    amount: 990,
    name: "Compatibilidade do casal",
    short: "A química entre dois signos",
    description: "Pontuação em amor, amizade, comunicação e paixão, com pontos fortes, atritos e conselho para o casal.",
    bullets: ["4 dimensões da relação", "Pontos fortes e de atrito", "Conselho para o casal"],
    icon: "💞",
    href: "/app/compatibilidade",
  },
  {
    id: "numerologia",
    kind: "NUMEROLOGY",
    quantity: 1,
    amount: 2990,
    name: "Numerologia completa",
    short: "Os números do seu nome e nascimento",
    description: "Caminho de vida, expressão, alma, personalidade e ano pessoal, com leitura de cada número.",
    bullets: ["5 números calculados", "Leitura de cada número", "Tema do seu ano pessoal"],
    icon: "🔢",
    href: "/app/numerologia",
  },
];

export const PRODUCT_BY_ID = Object.fromEntries(PRODUCTS.map((p) => [p.id, p])) as Record<string, Product>;

/** Produto unitário (quantidade 1) usado como oferta quando a cota de um recurso acaba. */
export const productForKind = (kind: UsageKind): Product | undefined => PRODUCTS.find((p) => p.kind === kind && p.quantity === 1 && !p.grants);

/** Os créditos que uma compra libera: os do combo ou, no caso comum, o tipo e a quantidade gravados na compra. */
export function grantsOf(purchase: { productId: string; kind: UsageKind; quantity: number }): Grant[] {
  return PRODUCT_BY_ID[purchase.productId]?.grants ?? [{ kind: purchase.kind, quantity: purchase.quantity }];
}

/** Quanto os créditos de um combo custariam comprados um a um (o "de" do "de R$ X por R$ Y"). */
export function separatePrice(product: Product): number | undefined {
  if (!product.grants) return undefined;
  return product.grants.reduce((sum, g) => sum + (productForKind(g.kind)?.amount ?? 0) * g.quantity, 0);
}

/**
 * Uma de cada consulta que o plano inclui, comprada avulsa: a comparação da página de preços.
 * O mapa essencial fica de fora quando o completo está no plano (o completo já contém o essencial).
 */
export function standaloneValueOf(limits: Record<UsageKind, number>): number {
  const allKinds = Object.keys(TRIAL_LIMITS) as UsageKind[]; // TRIAL_LIMITS tem uma chave por tipo de consulta
  const included = allKinds.filter((kind) => limits[kind] > 0);
  return included
    .filter((kind) => !(kind === "ASTRAL" && included.includes("ASTRAL_FULL")))
    .reduce((sum, kind) => sum + (productForKind(kind)?.amount ?? 0), 0);
}

export const formatCents = (cents: number) => (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

type Buyer = Parameters<typeof effectivePlan>[0];

/** Preço para a pessoa: assinantes pagam com desconto (arredondado para terminar em ,90). */
export function priceFor(product: Product, user: Buyer | null): number {
  if (!user || effectivePlan(user) === "FREE") return product.amount;
  const discounted = Math.round(product.amount * (1 - SUBSCRIBER_DISCOUNT));
  const endingIn90 = Math.floor(discounted / 100) * 100 + 90;
  // em preços baixos, subir para ,90 anularia o desconto (R$ 2,90 → 2,03 → 2,90): usa o ,90 de baixo
  const price = endingIn90 < product.amount ? endingIn90 : endingIn90 - 100;
  return Math.max(190, price);
}
