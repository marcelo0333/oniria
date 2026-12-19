import "server-only";
import { ImageResponse } from "next/og";
import { loadFonts } from "./card";

export const OG_SIZE = { width: 1200, height: 630 };

/** Imagem de prévia de links (1200×630) no visual hora azul: céu do crepúsculo, lua em damasco, título em serifa. */
export async function renderOg({ kicker, title, footer }: { kicker: string; title: string; footer: string }) {
  const { width, height } = OG_SIZE;
  let seed = 11;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const stars = Array.from({ length: 70 }, () => {
    const y = rand() ** 1.5 * height * 0.75;
    return { x: rand() * width, y, r: rand() * 1.8 + 0.7, o: (rand() * 0.6 + 0.3) * (1 - y / (height * 0.8)) };
  });
  const size = title.length > 48 ? 60 : title.length > 30 ? 70 : 80;
  return new ImageResponse(
    (
      <div style={{ width, height, display: "flex", flexDirection: "column", justifyContent: "space-between", position: "relative", padding: 72, background: "linear-gradient(180deg, #11152d 0%, #1a2042 48%, #252a4f 78%, #3a3358 100%)", color: "#ece8f2", fontFamily: "Inter" }}>
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 300, display: "flex", backgroundImage: "radial-gradient(ellipse 60% 70% at 50% 100%, rgba(240,180,138,0.3), rgba(240,180,138,0))" }} />
        {stars.map((s, i) => <div key={i} style={{ position: "absolute", left: s.x, top: s.y, width: s.r * 2, height: s.r * 2, borderRadius: 999, background: "#fff", opacity: Math.max(0.05, s.o) }} />)}
        <svg width={130} height={130} viewBox="0 0 24 24" style={{ position: "absolute", right: 72, top: 56 }}><path d="M15 3a9 9 0 1 0 6 15.5A7.5 7.5 0 0 1 15 3Z" fill="#f0b48a" /></svg>
        <div style={{ display: "flex", fontFamily: "Playfair", fontSize: 40 }}>Oniria</div>
        <div style={{ display: "flex", flexDirection: "column", maxWidth: 900 }}>
          <div style={{ display: "flex", fontSize: 28, color: "#a39cb9", marginBottom: 18 }}>{kicker}</div>
          <div style={{ display: "flex", fontFamily: "Playfair", fontSize: size, lineHeight: 1.1 }}>{title}</div>
        </div>
        <div style={{ display: "flex", fontSize: 26, color: "#d9d4e4" }}>{footer}</div>
      </div>
    ),
    { ...OG_SIZE, fonts: await loadFonts() },
  );
}
