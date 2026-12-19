/** Uma frase curta sobre o que cada fase da Lua sugere (tom do Oniria: simples, sem determinismo). */
const MOODS: Record<string, string> = {
  "Lua Nova": "Noite de plantar intenções em silêncio",
  "Lua Crescente (início)": "Boa hora para dar o primeiro passo",
  "Quarto Crescente": "Hora de insistir no que você começou",
  "Crescente Gibosa": "Ajuste os detalhes, falta pouco",
  "Lua Cheia": "Emoções à flor da pele, tudo vem à tona",
  "Minguante Gibosa": "Tempo de agradecer e dividir o que aprendeu",
  "Quarto Minguante": "Bom momento para soltar o que pesa",
  "Lua Minguante (final)": "Descanse, um ciclo está terminando",
};

export const moonMood = (phaseName: string) => MOODS[phaseName] ?? "A Lua segue o seu ciclo";
