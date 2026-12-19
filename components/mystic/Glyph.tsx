/**
 * Símbolos desenhados à mão (traço fino, cor do texto ao redor) para as consultas do Oniria.
 * Todos no mesmo quadro de 48×48, para ficarem do mesmo tamanho lado a lado.
 */

export type GlyphName =
  | "ano" | "amor" | "sonho"
  | "casal" | "pendulo" | "cigano" | "mapa" | "revolucao" | "tarot" | "compatibilidade" | "numerologia" | "lua";

/** Fundo das cartas, para as formas sobrepostas taparem as de trás. */
const CARD_FILL = "#1d2347";

const HEART = "M24 38C11 30 8 20 13.5 15.5C17.5 12.3 22 14 24 18C26 14 30.5 12.3 34.5 15.5C40 20 37 30 24 38Z";

const DRAWINGS: Record<GlyphName, React.ReactNode> = {
  // planeta com anel: o ano inteiro de céu
  ano: (
    <>
      <circle cx="24" cy="24" r="9" />
      <ellipse cx="24" cy="24" rx="19" ry="5.5" transform="rotate(-18 24 24)" />
      <path d="M38 8v4M36 10h4M9 36v3M7.5 37.5h3" />
    </>
  ),
  amor: (
    <>
      <path d={HEART} />
      <path d="M36 7v5M33.5 9.5h5" />
    </>
  ),
  // lua crescente com estrelas: o sonho da noite
  sonho: (
    <>
      <path d="M29 9A15 15 0 1 0 39 32A12 12 0 1 1 29 9Z" />
      <path d="M38 12v4M36 14h4M33 22v3M31.5 23.5h3" />
    </>
  ),
  casal: (
    <>
      <circle cx="18.5" cy="24" r="11" />
      <circle cx="29.5" cy="24" r="11" />
    </>
  ),
  // pêndulo: o instrumento clássico do sim ou não
  pendulo: (
    <>
      <circle cx="24" cy="6.5" r="2" />
      <path d="M24 8.5V28" />
      <path d="M24 28l-5.5 6 5.5 8 5.5-8z" />
      <path d="M11 37q13 9 26 0" strokeDasharray="1.5 3" opacity="0.7" />
    </>
  ),
  cigano: (
    <>
      <rect x="17" y="9" width="14" height="23" rx="2" transform="rotate(-16 24 42)" fill={CARD_FILL} />
      <rect x="17" y="9" width="14" height="23" rx="2" transform="rotate(16 24 42)" fill={CARD_FILL} />
      <rect x="17" y="7" width="14" height="23" rx="2" fill={CARD_FILL} />
      <path d={"M24 14.5C21 12.5 19.5 16 24 19.5C28.5 16 27 12.5 24 14.5Z"} />
    </>
  ),
  // roda do mapa astral: as 12 casas
  mapa: (
    <>
      <circle cx="24" cy="24" r="18" />
      <circle cx="24" cy="24" r="11" />
      <path d={Array.from({ length: 12 }, (_, i) => {
        const angle = (i * Math.PI) / 6;
        const [x1, y1] = [24 + 11 * Math.cos(angle), 24 + 11 * Math.sin(angle)];
        const [x2, y2] = [24 + 18 * Math.cos(angle), 24 + 18 * Math.sin(angle)];
        return `M${x1.toFixed(2)} ${y1.toFixed(2)}L${x2.toFixed(2)} ${y2.toFixed(2)}`;
      }).join("")} />
      <circle cx="24" cy="24" r="1.5" />
    </>
  ),
  // o Sol voltando ao mesmo ponto
  revolucao: (
    <>
      <circle cx="24" cy="24" r="5.5" />
      <path d="M24 13.5v3M24 31.5v3M13.5 24h3M31.5 24h3M16.6 16.6l2 2M29.4 29.4l2 2M31.4 16.6l-2 2M18.6 29.4l-2 2" />
      <path d="M41 24A17 17 0 1 1 24 7" />
      <path d="M24 7l4-3M24 7l4 3" />
    </>
  ),
  tarot: (
    <>
      <rect x="13" y="5" width="22" height="38" rx="3" />
      <rect x="16" y="8" width="16" height="32" rx="1.5" opacity="0.5" />
      <path d="M17.5 24Q24 16.5 30.5 24Q24 31.5 17.5 24Z" />
      <circle cx="24" cy="24" r="2.2" />
    </>
  ),
  compatibilidade: (
    <>
      <path d={HEART} />
      <path d="M24 18v20" opacity="0.6" />
    </>
  ),
  numerologia: (
    <>
      <circle cx="24" cy="24" r="17" />
      <text x="24" y="31" textAnchor="middle" fontSize="20" fill="currentColor" stroke="none" className="font-display">7</text>
    </>
  ),
  // quatro fases: nova, crescente, quarto, cheia
  lua: (
    <>
      <circle cx="7.5" cy="24" r="5" />
      <circle cx="18.5" cy="24" r="5" />
      <path d="M18.5 19A5 5 0 0 1 18.5 29A2.8 5 0 0 0 18.5 19Z" fill="currentColor" />
      <circle cx="29.5" cy="24" r="5" />
      <path d="M29.5 19A5 5 0 0 1 29.5 29Z" fill="currentColor" />
      <circle cx="40.5" cy="24" r="5" fill="currentColor" />
    </>
  ),
};

export default function Glyph({ name, className = "" }: { name: GlyphName; className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      {DRAWINGS[name]}
    </svg>
  );
}
