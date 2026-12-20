import type { MetadataRoute } from "next";
import { SIGNS } from "@/lib/mystic/signs";
import { DREAM_SYMBOLS } from "@/lib/mystic/symbols";
import { ZODIAC_ORDER } from "@/lib/mystic/signs";
import { appUrl } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = appUrl();
  const now = new Date();
  const fixed = [
    { path: "", priority: 1, changeFrequency: "weekly" as const },
    { path: "/precos", priority: 0.9, changeFrequency: "monthly" as const },
    { path: "/consultas", priority: 0.9, changeFrequency: "monthly" as const },
    { path: "/seu-ano", priority: 0.9, changeFrequency: "monthly" as const },
    { path: "/tarot-do-amor", priority: 0.9, changeFrequency: "monthly" as const },
    { path: "/mapa-do-casal", priority: 0.9, changeFrequency: "monthly" as const },
    { path: "/tarot-sim-ou-nao", priority: 0.9, changeFrequency: "monthly" as const },
    { path: "/baralho-cigano", priority: 0.9, changeFrequency: "monthly" as const },
    { path: "/signos", priority: 0.8, changeFrequency: "monthly" as const },
    { path: "/lua", priority: 0.8, changeFrequency: "daily" as const },
    { path: "/simbolos", priority: 0.8, changeFrequency: "monthly" as const },
    { path: "/compatibilidade", priority: 0.8, changeFrequency: "monthly" as const },
    { path: "/descobrir", priority: 0.8, changeFrequency: "yearly" as const },
    { path: "/cadastro", priority: 0.7, changeFrequency: "yearly" as const },
    { path: "/contato", priority: 0.3, changeFrequency: "yearly" as const },
    { path: "/termos", priority: 0.2, changeFrequency: "yearly" as const },
    { path: "/privacidade", priority: 0.2, changeFrequency: "yearly" as const },
  ];
  return [
    ...fixed.map((f) => ({ url: `${base}${f.path}`, lastModified: now, changeFrequency: f.changeFrequency, priority: f.priority })),
    ...SIGNS.map((s) => ({ url: `${base}/signos/${s.slug}`, lastModified: now, changeFrequency: "daily" as const, priority: 0.7 })),
    ...DREAM_SYMBOLS.map((s) => ({ url: `${base}/simbolos/${s.slug}`, lastModified: now, changeFrequency: "monthly" as const, priority: 0.6 })),
    // 78 pares únicos de signos (a ≤ b na ordem zodiacal)
    ...ZODIAC_ORDER.flatMap((a, i) => ZODIAC_ORDER.slice(i).map((b) => ({ url: `${base}/compatibilidade/${a.slug}/${b.slug}`, lastModified: now, changeFrequency: "yearly" as const, priority: 0.5 }))),
  ];
}
