// Servidor falso da API Gemini (e de imagens) para testes locais/CI e demonstração — sem chaves e sem rede.
// Responde com textos de exemplo realistas conforme o tipo de consulta (detectado pela instrução de sistema).
import http from "node:http";

const DREAM = {
  title: "O Farol na Maré da Lua",
  interpretation:
    "Seu sonho fala de alguém que está aprendendo a confiar na própria luz em meio a um mar de emoções. O farol é a parte de você que permanece firme, mesmo quando as ondas — preocupações, mudanças, sentimentos intensos — parecem grandes demais.\n\nA Lua cheia iluminando a água sugere que algo que estava escondido está vindo à tona: uma verdade, um desejo ou uma intuição que você vinha deixando para depois. Não é um aviso de perigo, e sim um convite para olhar com coragem para o que sente.\n\nO fato de você observar o mar do alto mostra que já existe certa distância saudável: você consegue sentir sem se afogar. Nos próximos dias, preste atenção às conversas e aos sinais que chegam à noite — sua intuição está especialmente aguçada.",
  symbolism: "Farol: orientação, propósito e a sua luz interior. Mar escuro: o inconsciente e as emoções profundas. Lua cheia: revelação, culminância de um ciclo e intuição em alta.",
  warnings: "Cuidado para não carregar sozinho(a) o papel de 'farol' para todo mundo. Reserve um momento para cuidar também de você.",
  astroNote: "Com a Lua em fase cheia, emoções e verdades ficam mais visíveis — seu sonho reflete esse clima de revelação.",
  imagePromptLiteral: "a tall lighthouse on a cliff over a dark ocean at night under a giant full moon, cinematic shot, highly detailed",
  imagePromptAbstract: "abstract expressionism of deep blue and silver emotion, swirling waves of light, ethereal lighting",
};
const ASTRAL = {
  summary: "Seu mapa revela uma combinação rara de estabilidade e sensibilidade. Há uma base firme, que constrói devagar e valoriza o que é verdadeiro, unida a uma vida interior rica, cheia de imagens e intuições.\n\nO desafio — e o presente — do seu mapa é integrar esses dois mundos: transformar sonhos em coisas concretas sem perder a delicadeza.",
  sun: "Sol em Touro: sua essência busca segurança, beleza e constância. Você floresce quando tem tempo para fazer as coisas do seu jeito.",
  moon: "Lua em Peixes: emoções profundas e empáticas. Você sente o ambiente antes de entendê-lo e precisa de momentos de silêncio para se recarregar.",
  ascendant: "Ascendente em Gêmeos: a primeira impressão é leve, curiosa e comunicativa — as pessoas te veem como alguém fácil de conversar.",
  love: "No amor, você combina lealdade com romantismo. Procura alguém que ofereça estabilidade e, ao mesmo tempo, sensibilidade para os seus silêncios.",
  career: "Carreiras que unem criatividade e estrutura — design, saúde, educação, finanças com propósito — tendem a trazer realização.",
  dreams: "Com Netuno forte e a Lua em Peixes, seus sonhos costumam ser vívidos e simbólicos. Manter um diário de sonhos pode trazer muitas respostas.",
  challenges: "A quadratura entre Marte e Saturno pede paciência consigo: nem tudo precisa ser resolvido de uma vez. Pequenos passos constantes são o seu superpoder.",
};
function astralFull(prompt) {
  const houses = [...prompt.matchAll(/Casa (\d+) \(/g)].map((m) => ({ house: Number(m[1]), text: `Na casa ${m[1]}, este assunto pede presença e escolhas feitas com calma; é onde a sua energia rende mais quando você confia no próprio ritmo.` }));
  const aspects = (prompt.match(/Aspectos: (.*)/)?.[1] ?? "").split("; ").filter(Boolean).slice(0, 16)
    .map((name) => ({ name, text: `${name} mostra uma conversa entre duas partes suas que, bem integradas, viram talento.` }));
  return {
    ...ASTRAL,
    mind: "Mercúrio mostra uma mente que aprende fazendo: você entende melhor quando pode tocar, testar e conversar.",
    growth: "Júpiter abre portas pelo estudo e pelas viagens. Quanto mais você aprende, mais a vida se expande.",
    lessons: "Saturno pede paciência com o tempo das coisas. O que você constrói devagar fica de pé por muitos anos.",
    nodes: "O nodo sul mostra uma facilidade antiga para cuidar dos outros; o nodo norte chama você a também se colocar em primeiro lugar.",
    balance: "Muita terra e água: você é concreta e sensível. Falta um pouco de ar, que vem com conversas e novos pontos de vista.",
    houses,
    aspects,
  };
}

const SOLAR = {
  theme: "O ano de florescer nas parcerias",
  overview: "Este ano solar coloca os relacionamentos e as colaborações no centro do palco. Encontros importantes — profissionais e afetivos — tendem a acelerar seus planos.\n\nAo mesmo tempo, há um chamado para organizar a rotina e cuidar da energia: o que for construído com constância agora rende frutos por muito tempo.",
  love: "Vênus em destaque favorece aproximações sinceras. Para quem está em um relacionamento, é um ano de aprofundar acordos; para quem está só, de conhecer pessoas por meio de amigos e projetos.",
  career: "Projetos em dupla ou em equipe ganham força. Um convite ou parceria no primeiro semestre do seu ano solar pode abrir portas.",
  money: "Bom momento para reorganizar finanças e planejar com calma. Evite decisões impulsivas nos meses de Mercúrio retrógrado.",
  wellbeing: "Sua energia responde bem à rotina: sono regular, movimento leve e pausas conscientes fazem diferença.",
  growth: "A grande lição do ano é pedir e aceitar ajuda — dividir o caminho não diminui suas conquistas.",
  quarters: [
    { period: "1º trimestre", text: "Recomeço e planejamento: defina intenções e reorganize prioridades." },
    { period: "2º trimestre", text: "Encontros e convites: momento de dizer sim às parcerias certas." },
    { period: "3º trimestre", text: "Consolidação: transforme ideias em rotina e colha os primeiros resultados." },
    { period: "4º trimestre", text: "Balanço e gratidão: feche ciclos e prepare o terreno para o próximo aniversário." },
  ],
  advice: "Escolha bem com quem caminhar e confie no ritmo. O que você cultiva com carinho este ano cresce além do esperado.",
};
const COMPAT = {
  summary: "Uma dupla que se complementa: um traz estabilidade e o outro, movimento. Quando há diálogo, a relação ganha profundidade e leveza ao mesmo tempo.",
  strengths: "Admiração mútua, senso de humor compartilhado e vontade de construir algo concreto juntos.",
  challenges: "Ritmos diferentes: um quer decidir rápido, o outro precisa de tempo. Ciúme pode aparecer se as expectativas não forem conversadas.",
  advice: "Combinem pequenos rituais semanais e falem abertamente sobre o que cada um precisa para se sentir seguro.",
};
const NUMERO = {
  summary: "Seus números contam a história de uma pessoa criativa, sensível e com forte desejo de se expressar. Este ano pessoal favorece novos começos.",
  lifePath: "O caminho de vida 3 pede expressão: comunicar, criar e inspirar. Você aprende brilhando e compartilhando.",
  expression: "Seu número de expressão revela talento para organizar ideias e transformá-las em projetos sólidos.",
  soul: "Sua alma deseja harmonia e vínculos verdadeiros — você se sente em casa quando cuida e é cuidado(a).",
  personality: "Os outros te percebem como alguém confiável, calmo e de bom gosto.",
  year: "Ano pessoal de recomeços: plante sementes, inicie projetos e confie na sua iniciativa.",
};
const HORO = {
  general: "O dia favorece conversas sinceras e decisões tomadas com calma. Uma ideia antiga pode ganhar novo fôlego se você der o primeiro passo.",
  love: "Gestos simples dizem muito hoje: uma mensagem carinhosa aproxima.",
  work: "Organize as prioridades pela manhã; a tarde traz foco para concluir pendências.",
  energy: "Energia estável e criativa",
  mantra: "Eu confio no meu tempo.",
  luckyColor: "lilás",
};

const MONTH_TITLES = ["Plantar intenções", "Conversas que destravam", "Pé no freio", "Portas se abrindo", "Encontros", "Rever acordos", "Coragem", "Brilho próprio", "Organizar a casa", "Colheita", "Mergulho", "Celebrar"];
const YEAR = {
  theme: "O ano de abrir as janelas",
  word: "Expansão",
  overview: "Este é um ano de arejar a vida: Júpiter passa por pontos importantes do seu mapa e convida a dizer sim ao que é novo, enquanto Saturno pede que você escolha com maturidade onde colocar energia.\n\nO primeiro semestre favorece planejamento e conversas; o segundo traz movimento, encontros e a sensação de colher o que foi plantado.",
  love: "Com Júpiter tocando a sua Vênus, o amor ganha leveza e generosidade. Para quem está só, encontros por meio de amigos e viagens; para quem está junto, um ano de renovar acordos e planos.",
  career: "Projetos que exigem constância rendem mais do que apostas rápidas. Um convite no segundo semestre pode mudar o rumo do trabalho.",
  money: "Bom ano para organizar as finanças e investir em formação. Evite decisões impulsivas durante Mercúrio retrógrado.",
  wellbeing: "Sua energia responde bem à rotina: sono regular e movimento leve sustentam o ritmo intenso do ano.",
  growth: "A grande lição é confiar no próprio tempo, sem se comparar.",
  months: MONTH_TITLES.map((title, i) => ({ title, text: `Em ${["janeiro","fevereiro","março","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"][i]}, o céu pede atenção a ${title.toLowerCase()}. Aproveite a energia do mês para dar um passo concreto.` })),
  bestMonths: { love: [5, 9, 10], career: [4, 8], care: [3, 6] },
  advice: "Abra espaço para o novo sem largar o que já é seu. O que você cultivar com calma este ano cresce além do esperado.",
};
function loveTarot(prompt) {
  const names = [...prompt.matchAll(/(?:^|\n)[^:\n]+: ((?:O|A|Os|As) [^—\n(]+?)(?: \(invertida\))? —/g)].map((m) => m[1].trim());
  return {
    verdict: "Sim, mas no tempo certo",
    overview: "As cartas mostram um sentimento verdadeiro, ainda guardado. Há interesse, mas também cautela: a outra pessoa observa antes de agir, e a sua clareza é o que vai mover a história.",
    cards: names.map((name) => ({ name, message: `${name} mostra que, nesta posição, o sentimento existe e pede paciência e conversas sinceras.` })),
    advice: "Seja direta sobre o que você quer, sem correr atrás. Quem sente, se aproxima quando encontra espaço seguro.",
  };
}

const YES_NO = {
  why: "A carta fala de um momento em que você já tem o que precisa para seguir. A resposta vem da sua clareza, e não de esperar um sinal de fora.",
  advice: "Dê o primeiro passo ainda esta semana, pequeno e concreto.",
};

function gypsy(prompt) {
  const names = [...prompt.matchAll(/(?:^|\n)[^:\n]+: \d+\. ([^(\n]+?) \(/g)].map((m) => m[1].trim());
  return {
    verdict: "Sim, com um pouco de paciência",
    overview: "As três cartas juntas contam uma história de chegada: algo se move, encontra um obstáculo pequeno e termina num lugar mais firme do que o de agora.",
    cards: names.map((name) => ({ name, message: `${name} mostra, nesta posição, o que está em movimento. Observe sem pressa.` })),
    advice: "Mantenha o rumo e converse com quem está envolvido. O que é seu chega pelo caminho mais simples.",
  };
}

const PERSONAL_DAY = {
  headline: "Um dia para falar do que sente",
  overview: "A Lua passa por um ponto sensível do seu mapa e deixa as emoções mais à flor da pele. Não é dia de guardar nada: o que você disser com calma hoje tende a ser bem recebido. À tarde, a energia sobe e ajuda a terminar o que estava parado.",
  love: "Uma conversa franca aproxima. Diga o que precisa, sem esperar que adivinhem.",
  work: "Bom dia para fechar pendências pequenas antes de começar algo novo.",
  advice: "Escolha uma coisa só para terminar hoje e termine.",
};

const DREAM_REPORT = {
  title: "Um mês atravessando águas",
  overview: "Os sonhos do mês voltam muitas vezes à água e a lugares de passagem. Juntos, contam a história de alguém saindo de uma fase e ainda procurando o próximo chão: há medo no começo, mas os últimos sonhos já trazem mais calma.",
  themes: [
    { name: "Passagens", text: "Pontes, portas e estradas aparecem em vários sonhos. Falam de uma mudança em curso, que você ainda está atravessando." },
    { name: "Água", text: "A água aparece calma e agitada, conforme a semana. Ela mostra como as emoções subiram e desceram ao longo do mês." },
  ],
  emotions: "O mês começou com ansiedade e terminou com calma. Os sonhos acompanharam esse caminho, de cenários fechados para lugares abertos.",
  message: "Você está mais perto do outro lado do que imagina. Confie no passo que já deu.",
};

const COUPLE = {
  title: "Fogo que aquece, não que queima",
  overview: "Vocês se encontram num ponto raro: a atração é forte e, ao mesmo tempo, há um acolhimento que deixa os dois à vontade. A Vênus de um conversa com o Marte do outro de um jeito fluido, e isso aparece no desejo e no carinho do dia a dia.\n\nO desafio é o ritmo: um decide rápido, o outro precisa de tempo. Quando isso vira conversa, e não cobrança, a relação ganha chão.",
  attraction: "A Vênus em trígono com o Marte do outro acende uma atração natural, sem esforço. O desejo nasce da admiração.",
  emotions: "As Luas se entendem: os dois sabem acolher, cada um do seu jeito. Vale combinar como cada um gosta de ser cuidado.",
  communication: "Mercúrio em quadratura pede paciência: vocês pensam rápido, mas em direções diferentes. Discussões rendem quando cada um termina o raciocínio.",
  future: "Saturno em sextil com o Sol do outro dá estrutura: é uma relação que aguenta planos e responsabilidades.",
  challenges: "Ciúme e orgulho podem aparecer quando um sente que o outro está distante. A saída é dizer o que sente antes de esperar que o outro adivinhe.",
  advice: "Cuidem do ritmo de cada um sem perder a faísca. Pequenos rituais a dois valem mais que grandes promessas.",
};
const COUPLE_IMAGES = {
  futurePrompt: "two distant figures seen from behind walking on a beach at twilight toward a small house with warm windows, a lion constellation and a fish constellation glowing in the sky",
  futureCaption: "A casa com luz acesa é o lar que vocês constroem; o leão e os peixes no céu são os signos de cada um.",
  childPrompt: "a small luminous child silhouette seen from behind made of soft flames and ocean waves, standing on a hill under a sky full of constellations",
  childCaption: "Chamas e ondas: o fogo de um e a água do outro, juntos numa pequena figura de luz.",
};

function tarot(prompt) {
  const names = [...prompt.matchAll(/(?:^|\n)(?:[^:\n]+: )?((?:O|A|Os|As) [^—\n(]+?)(?: \(invertida\))? —/g)].map((m) => m[1].trim());
  return {
    overview: "As cartas mostram um momento de transição: o que ficou para trás ensinou muito, e o presente pede presença e escolhas conscientes. O futuro se abre para quem confia na própria intuição.",
    cards: names.map((name) => ({ name, message: `${name} pede que você observe seus sentimentos com honestidade e aja com serenidade nesta etapa.` })),
    advice: "Respire antes de decidir e escolha o caminho que mantém sua paz. Pequenos passos firmes valem mais que grandes saltos agora.",
  };
}

function respond(system, prompt) {
  if (system.includes("mapa astral completo")) return astralFull(prompt);
  if (system.includes("\"Seu dia\"")) return PERSONAL_DAY;
  if (system.includes("relatório mensal de sonhos")) return DREAM_REPORT;
  if (system.includes("tarot sim ou não")) return YES_NO;
  if (system.includes("baralho cigano")) return gypsy(prompt);
  if (system.includes("sinastria")) return COUPLE;
  if (system.includes("ilustrações simbólicas")) return COUPLE_IMAGES;
  if (system.includes("previsão anual")) return YEAR;
  if (system.includes("tarot do amor")) return loveTarot(prompt);
  if (system.includes("analista de sonhos")) return DREAM;
  if (system.includes("Revolução Solar")) return SOLAR;
  if (system.includes("astróloga acolhedora")) return ASTRAL;
  if (system.includes("tarotista")) return tarot(prompt);
  if (system.includes("relacionamentos")) return COMPAT;
  if (system.includes("numeróloga")) return NUMERO;
  if (system.includes("horóscopo do dia")) return HORO;
  return {};
}

const PALETTES = { scene: ["#0b1d3a", "#1e3a8a", "#f5f3ff"], emotion: ["#3b0764", "#be185d", "#fde68a"] };
function svg(kind) {
  const [a, b, c] = PALETTES[kind] ?? PALETTES.scene;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><defs><radialGradient id="g" cx="50%" cy="35%" r="75%"><stop offset="0" stop-color="${b}"/><stop offset="1" stop-color="${a}"/></radialGradient></defs><rect width="512" height="512" fill="url(#g)"/><circle cx="360" cy="140" r="70" fill="${c}" opacity="0.9"/>${kind === "scene" ? `<rect x="120" y="230" width="34" height="180" fill="#e5e7eb"/><polygon points="110,230 164,230 137,190" fill="#fca5a5"/><path d="M0 420 Q128 380 256 420 T512 420 V512 H0Z" fill="#0f172a"/>` : `<path d="M0 300 C120 200 220 420 512 260 V512 H0Z" fill="${c}" opacity="0.35"/><path d="M0 360 C160 260 300 480 512 330 V512 H0Z" fill="${b}" opacity="0.6"/>`}</svg>`;
}

http.createServer((req, res) => {
  if (req.method === "GET" && req.url?.startsWith("/image/")) {
    const kind = decodeURIComponent(req.url).includes("abstract") ? "emotion" : "scene";
    res.writeHead(200, { "Content-Type": "image/svg+xml" });
    return res.end(svg(kind));
  }
  let body = "";
  req.on("data", (c) => (body += c));
  req.on("end", () => {
    let system = "";
    let prompt = "";
    try {
      const j = JSON.parse(body);
      system = j.systemInstruction?.parts?.map((p) => p.text).join(" ") ?? JSON.stringify(j.systemInstruction ?? "");
      prompt = j.contents?.map((c) => c.parts?.map((p) => p.text).join(" ")).join("\n") ?? "";
    } catch {}
    const text = JSON.stringify(respond(system, prompt));
    // contagem aproximada de tokens (~4 caracteres por token), como o Gemini devolve em usageMetadata
    const usageMetadata = { promptTokenCount: Math.ceil((system.length + prompt.length) / 4), candidatesTokenCount: Math.ceil(text.length / 4), thoughtsTokenCount: 0 };
    const payload = { candidates: [{ content: { role: "model", parts: [{ text }] }, finishReason: "STOP", index: 0 }], usageMetadata };
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify(payload));
  });
}).listen(Number(process.env.PORT ?? 4010), () => console.log("fake gemini/imagens em", process.env.PORT ?? 4010));
