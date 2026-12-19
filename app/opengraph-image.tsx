import { renderOg, OG_SIZE } from "@/lib/share/og";

export const alt = "Oniria: interpretação de sonhos, mapa astral e tarot";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return renderOg({ kicker: "Interpretação de sonhos, mapa astral e tarot", title: "Todo sonho é um recado. Conte o seu.", footer: "Seu primeiro sonho interpretado é grátis" });
}
