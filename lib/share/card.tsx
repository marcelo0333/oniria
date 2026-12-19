import "server-only";
import { readFile } from "fs/promises";
import path from "path";
import { ImageResponse } from "next/og";

export type ShareFormat = "story" | "feed";
export const SIZES: Record<ShareFormat, { width: number; height: number }> = {
  story: { width: 1080, height: 1920 }, // Instagram Stories, Reels, TikTok
  feed: { width: 1080, height: 1350 }, // Instagram feed (4:5)
};

export type CardData = {
  kicker: string; // linha superior, ex.: "Meu sonho, sob a Lua Cheia em Escorpião"
  title: string;
  big?: string; // número/percentual em destaque
  body?: string;
  quote?: string;
  rows?: { label: string; value: string }[]; // ex.: Big 3
  bars?: { label: string; value: number }[]; // 0–100
  chips?: string[];
  image?: string | null; // data URI da imagem do sonho
  accent: [string, string]; // [cor do horizonte, destaque]
  cta: string; // ex.: "Descubra o seu em"
  link: string; // ex.: "oniria.app"
};

let fonts: Promise<{ name: string; data: Buffer; weight: 400 | 600 | 700; style: "normal" }[]> | null = null;
export function loadFonts() {
  const dir = path.join(process.cwd(), "assets", "fonts");
  fonts ??= Promise.all([
    readFile(path.join(dir, "playfair-display-latin-700-normal.woff")).then((data) => ({ name: "Playfair", data, weight: 700 as const, style: "normal" as const })),
    readFile(path.join(dir, "inter-latin-400-normal.woff")).then((data) => ({ name: "Inter", data, weight: 400 as const, style: "normal" as const })),
    readFile(path.join(dir, "inter-latin-600-normal.woff")).then((data) => ({ name: "Inter", data, weight: 600 as const, style: "normal" as const })),
  ]);
  return fonts;
}

/** Corta o texto no fim de uma frase/palavra, sem passar de `max` caracteres. */
export function clip(text: string, max: number) {
  const t = text.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max);
  const sentence = cut.lastIndexOf(". ");
  if (sentence > max * 0.6) return cut.slice(0, sentence + 1);
  return `${cut.slice(0, cut.lastIndexOf(" "))}…`;
}

// estrelas determinísticas (mesma imagem a cada geração); mais densas e brilhantes no alto, como no app
function stars(w: number, h: number, n: number) {
  let seed = 7;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  return Array.from({ length: n }, () => {
    const y = rand() ** 1.5 * h * 0.8;
    return { x: rand() * w, y, r: rand() * 2.2 + 0.8, o: (rand() * 0.6 + 0.3) * (1 - y / (h * 0.85)) };
  });
}

// hora azul
const SKY_TOP = "#11152d";
const SKY = "#1a2042";
const MIST = "#ece8f2";
const MAUVE = "#a39cb9";
const APRICOT = "#f0b48a";

export async function renderShareCard(d: CardData, format: ShareFormat) {
  const { width, height } = SIZES[format];
  const story = format === "story";
  const s = (story: number, feed: number) => (format === "story" ? story : feed);
  const pad = s(96, 72);
  const imgSize = d.body ? s(600, 380) : s(720, 430);
  const title = clip(d.title, 60);
  const titleSize = title.length > 34 ? s(70, 56) : title.length > 18 ? s(84, 64) : s(96, 74);
  const moon = s(150, 110);
  const accent = d.accent[1];

  return new ImageResponse(
    (
      <div style={{ width, height, display: "flex", flexDirection: "column", position: "relative", background: `linear-gradient(180deg, ${SKY_TOP} 0%, ${SKY} 42%, #252a4f 72%, ${d.accent[0]} 100%)`, color: MIST, fontFamily: "Inter", padding: pad }}>
        {/* brilho do horizonte */}
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: height * 0.45, display: "flex", backgroundImage: "radial-gradient(ellipse 70% 60% at 50% 100%, rgba(240,180,138,0.28), rgba(240,180,138,0))" }} />
        {stars(width, height, s(110, 80)).map((st, i) => (
          <div key={i} style={{ position: "absolute", left: st.x, top: st.y, width: st.r * 2, height: st.r * 2, borderRadius: 999, background: "#ffffff", opacity: Math.max(0.05, st.o) }} />
        ))}
        {/* lua crescente em damasco (mesmo desenho do logo) */}
        <svg width={moon} height={moon} viewBox="0 0 24 24" style={{ position: "absolute", right: pad, top: s(100, 76) }}><path d="M15 3a9 9 0 1 0 6 15.5A7.5 7.5 0 0 1 15 3Z" fill={APRICOT} /></svg>
        <div style={{ display: "flex", alignItems: "center", gap: 14, fontFamily: "Playfair", fontSize: s(46, 38), color: MIST }}>Oniria</div>
        <div style={{ display: "flex", marginTop: s(36, 24), fontSize: s(32, 26), color: MAUVE, maxWidth: width - 2 * pad - moon - 40 }}>{d.kicker}</div>

        <div style={{ display: "flex", flexDirection: "column", flex: 1, justifyContent: "center", gap: s(32, 20), marginTop: s(40, 24), marginBottom: s(36, 24), overflow: "hidden" }}>
          {d.image && (
            <div style={{ display: "flex", justifyContent: "center" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={d.image} width={imgSize} height={imgSize} style={{ borderRadius: 32, objectFit: "cover", border: "2px solid rgba(240,180,138,0.35)" }} alt="" />
            </div>
          )}
          {d.big && <div style={{ display: "flex", fontFamily: "Playfair", fontSize: s(220, 170), lineHeight: 1, color: accent }}>{d.big}</div>}
          <div style={{ display: "flex", fontFamily: "Playfair", fontSize: titleSize, lineHeight: 1.1, color: MIST }}>{title}</div>

          {d.rows && (
            <div style={{ display: "flex", flexDirection: "column", gap: s(18, 12) }}>
              {d.rows.map((r) => (
                <div key={r.label} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: `${s(24, 16)}px ${s(34, 26)}px`, borderRadius: 24, background: "rgba(236,232,242,0.06)", border: "1px solid rgba(236,232,242,0.14)" }}>
                  <span style={{ fontSize: s(32, 26), color: MAUVE }}>{r.label}</span>
                  <span style={{ fontFamily: "Playfair", fontSize: s(58, 44), color: MIST }}>{r.value}</span>
                </div>
              ))}
            </div>
          )}

          {d.bars && (
            <div style={{ display: "flex", flexDirection: "column", gap: s(22, 14) }}>
              {d.bars.map((b) => (
                <div key={b.label} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: s(32, 26) }}><span style={{ color: "#d9d4e4" }}>{b.label}</span><span style={{ color: MIST, fontWeight: 600 }}>{b.value}%</span></div>
                  <div style={{ display: "flex", height: s(12, 10), borderRadius: 999, background: "rgba(236,232,242,0.12)" }}>
                    <div style={{ display: "flex", width: `${b.value}%`, height: "100%", borderRadius: 999, background: accent }} />
                  </div>
                </div>
              ))}
            </div>
          )}

          {d.body && <div style={{ display: "flex", fontSize: d.image ? s(36, 28) : s(40, 32), lineHeight: 1.45, color: "#d9d4e4" }}>{d.body}</div>}
          {d.quote && <div style={{ display: "flex", fontFamily: "Playfair", fontSize: s(44, 34), lineHeight: 1.3, color: accent }}>“{d.quote}”</div>}
          {d.chips && d.chips.length > 0 && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 14 }}>
              {d.chips.map((c) => (
                <div key={c} style={{ display: "flex", padding: `${s(12, 9)}px ${s(26, 20)}px`, borderRadius: 999, border: "2px solid rgba(236,232,242,0.28)", color: MIST, fontSize: s(30, 24) }}>{c}</div>
              ))}
            </div>
          )}
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", borderTop: "1px solid rgba(236,232,242,0.16)", paddingTop: s(36, 26) }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <span style={{ fontSize: s(30, 24), color: MAUVE }}>{d.cta}</span>
            <span style={{ fontSize: s(46, 36), fontWeight: 600, color: APRICOT }}>{d.link}</span>
          </div>
          {story && <span style={{ fontSize: 26, color: MAUVE }}>Sonhos, astros e destino</span>}
        </div>
      </div>
    ),
    { width, height, fonts: await loadFonts(), headers: { "Content-Type": "image/png" } },
  );
}
