import type { CSSProperties, ReactNode } from "react";
import CardReveal from "./CardReveal";

/**
 * Carta de tarô ilustrada (Arcanos Maiores) em SVG: moldura dourada, numeral romano,
 * emblema em traço fino e nome no rodapé. Revela-se girando (CSS 3D), com atraso opcional,
 * e uma luz dá a volta na borda logo depois.
 */

const ROMAN = ["0", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV", "XV", "XVI", "XVII", "XVIII", "XIX", "XX", "XXI"];

const pt = (cx: number, cy: number, r: number, deg: number) => {
  const a = (deg * Math.PI) / 180;
  return [+(cx + r * Math.cos(a)).toFixed(2), +(cy + r * Math.sin(a)).toFixed(2)] as const;
};

/** polígono estrelado de n pontas */
const star = (cx: number, cy: number, n: number, ro: number, ri: number, rot = -90) =>
  Array.from({ length: n * 2 }, (_, i) => pt(cx, cy, i % 2 ? ri : ro, rot + (i * 180) / n).join(",")).join(" ");

/** brilho de 4 pontas (côncavo) */
const sparkle = (x: number, y: number, s: number) =>
  `M${x} ${y - s}Q${x} ${y} ${x + s} ${y}Q${x} ${y} ${x} ${y + s}Q${x} ${y} ${x - s} ${y}Q${x} ${y} ${x} ${y - s}Z`;

const rays = (cx: number, cy: number, n: number, r1: number, r2: number, offset = 0) =>
  Array.from({ length: n }, (_, i) => {
    const [x1, y1] = pt(cx, cy, r1, offset + (i * 360) / n);
    const [x2, y2] = pt(cx, cy, r2, offset + (i * 360) / n);
    return `M${x1} ${y1}L${x2} ${y2}`;
  }).join("");

const raysAt = (cx: number, cy: number, angles: number[], r1: number, r2: number) =>
  angles.map((a) => { const [x1, y1] = pt(cx, cy, r1, a); const [x2, y2] = pt(cx, cy, r2, a); return `M${x1} ${y1}L${x2} ${y2}`; }).join("");

const heart = (x: number, y: number) => `M${x} ${y + 10}C${x - 14} ${y} ${x - 10} ${y - 12} ${x} ${y - 5}C${x + 10} ${y - 12} ${x + 14} ${y} ${x} ${y + 10}Z`;

const infinity = (y: number) => `M-10 ${y}C-10 ${y - 6} -2 ${y - 6} 0 ${y}C2 ${y + 6} 10 ${y + 6} 10 ${y}C10 ${y - 6} 2 ${y - 6} 0 ${y}C-2 ${y + 6} -10 ${y + 6} -10 ${y}Z`;

const waves = (y: number) => `M-30 ${y}q7.5 -5 15 0t15 0t15 0t15 0`;

const Sp = ({ x, y, s, o = 1 }: { x: number; y: number; s: number; o?: number }) => <path d={sparkle(x, y, s)} fill="url(#tarot-gold)" stroke="none" opacity={o} />;

/** Emblemas, centrados em (0,0), cabendo em ~±32 × ±40. */
const EMBLEMS: Record<number, ReactNode> = {
  0: (<>
    <circle r="24" cy="-4" strokeDasharray="2 3" />
    <path d="M-14 14Q-4 -2 6 4T16 -12" />
    <Sp x={17} y={-16} s={6} />
    <path d="M-30 32H6L12 38" />
    <Sp x={-18} y={-22} s={2.5} o={0.7} />
  </>),
  1: (<>
    <path d={infinity(-30)} />
    <path d="M0 -18V20" strokeWidth="2" />
    <circle cy="-20" r="2" fill="url(#tarot-gold)" />
    <Sp x={0} y={-20} s={7} o={0.5} />
    <path d="M-26 25H26" />
    <path d="M-23 30q3.5 7 7 0" /><circle cx="-6" cy="33" r="3" /><path d="M8 29v8M5 32h6" /><path d="M19 29l4 8" />
  </>),
  2: (<>
    <rect x="-29" y="-20" width="8" height="54" /><rect x="21" y="-20" width="8" height="54" />
    <path d="M-31 -20H-19M19 -20H31M-31 34H-19M19 34H31" />
    <path d="M4 -34A10 10 0 1 0 4 -14A8 8 0 1 1 4 -34Z" fill="url(#tarot-gold)" fillOpacity="0.25" />
    <path d="M-21 -4Q0 8 21 -4" />
    <circle cx="-10" cy="6" r="2" /><circle cx="0" cy="9" r="2" /><circle cx="10" cy="6" r="2" />
    <path d="M0 14V28M-5 21H5" />
  </>),
  3: (<>
    <circle cy="-6" r="12" fill="url(#tarot-gold)" fillOpacity="0.12" />
    <path d="M0 6V28M-8 18H8" />
    {[-60, -40, -20, 0, 20, 40, 60].map((a) => { const [x, y] = pt(0, -6, 22, a - 90); return <circle key={a} cx={x} cy={y} r="1.4" fill="url(#tarot-gold)" stroke="none" />; })}
    <path d="M-26 34Q-30 6 -22 -18M26 34Q30 6 22 -18" />
    <path d="M-27 22l-5 -5M-27 22l4 -6M-28 8l-5 -5M-28 8l4 -6M-26 -5l-5 -5M-26 -5l4 -6M27 22l5 -5M27 22l-4 -6M28 8l5 -5M28 8l-4 -6M26 -5l5 -5M26 -5l-4 -6" />
  </>),
  4: (<>
    <path d="M-12 -12L-14 -28L-6 -20L0 -32L6 -20L14 -28L12 -12Z" fill="url(#tarot-gold)" fillOpacity="0.2" />
    <path d="M0 -6L20 4V26L0 36L-20 26V4Z" />
    <path d="M-20 4L0 14L20 4M0 14V36" />
    <path d="M-28 -2C-34 -8 -32 -18 -24 -16" /><path d="M28 -2C34 -8 32 -18 24 -16" />
  </>),
  5: (<>
    <path d="M0 -36V8M-6 -28H6M-9 -20H9M-12 -12H12" />
    <circle cy="-36" r="1.8" fill="url(#tarot-gold)" />
    <path d="M-15 32L16 12M15 32L-16 12" />
    <circle cx="-18" cy="34" r="4" /><circle cx="18" cy="34" r="4" />
    <path d="M12 15l3 3M9 17l3 3M-12 15l-3 3M-9 17l-3 3" />
  </>),
  6: (<>
    <circle cy="-24" r="6" /><path d={rays(0, -24, 12, 9, 13)} />
    <path d={heart(-7, 14)} /><path d={heart(7, 14)} fill="url(#tarot-gold)" fillOpacity="0.15" />
    <path d="M-28 34H28" strokeDasharray="1 3" />
  </>),
  7: (<>
    <path d="M-26 -8Q0 -32 26 -8" />
    <Sp x={-10} y={-16} s={2.5} /><Sp x={0} y={-20} s={3} /><Sp x={10} y={-16} s={2.5} />
    <path d="M-20 -4H20V16H-20Z" />
    <path d="M-9 6Q-4.5 1 0 6Q4.5 1 9 6" /><circle cy="6" r="2" fill="url(#tarot-gold)" />
    <circle cx="-14" cy="25" r="8" /><circle cx="14" cy="25" r="8" />
    <path d={rays(-14, 25, 4, 0, 8, 45)} /><path d={rays(14, 25, 4, 0, 8, 45)} />
  </>),
  8: (<>
    <path d={infinity(-30)} />
    <circle cy="8" r="11" />
    <path d={rays(0, 8, 16, 13, 20)} />
    <circle cx="-4" cy="5" r="1.2" fill="url(#tarot-gold)" stroke="none" /><circle cx="4" cy="5" r="1.2" fill="url(#tarot-gold)" stroke="none" />
    <path d="M-2.5 10L0 13L2.5 10M0 13V15" />
  </>),
  9: (<>
    <path d="M-7 -22Q0 -32 7 -22" />
    <path d="M-8 -22H8L12 -14V8L8 14H-8L-12 8V-14Z" fill="url(#tarot-gold)" fillOpacity="0.1" />
    <polygon points={star(0, -3, 6, 8, 4)} fill="url(#tarot-gold)" fillOpacity="0.5" />
    <path d={rays(0, -3, 8, 18, 22, 22.5)} opacity="0.6" />
    <path d="M22 -34L17 38" strokeWidth="1.8" />
  </>),
  10: (<>
    <circle r="27" cy="2" /><circle r="17" cy="2" /><circle r="4" cy="2" fill="url(#tarot-gold)" fillOpacity="0.4" />
    <path d={rays(0, 2, 8, 4, 27)} />
    {[0, 90, 180, 270].map((a) => { const [x, y] = pt(0, 2, 22, a + 22.5 - 90); return <Sp key={a} x={x} y={y} s={2.5} />; })}
  </>),
  11: (<>
    <path d="M0 -36L2 -30V14H-2V-30Z" fill="url(#tarot-gold)" fillOpacity="0.3" />
    <path d="M-7 14H7M0 14V22" /><circle cy="25" r="2.5" />
    <path d="M-25 -12H25" />
    <path d="M-25 -12L-31 4M-25 -12L-19 4M25 -12L19 4M25 -12L31 4" />
    <path d="M-32 4Q-25 12 -18 4ZM18 4Q25 12 32 4Z" />
    <path d="M-20 34H20" strokeDasharray="1 3" />
  </>),
  12: (<>
    <path d="M-22 -32H22M-18 -32V36M18 -32V36" />
    <path d="M0 -32V-24" />
    <path d="M0 -24V0M0 -14L9 -8L0 -2" />
    <path d="M0 0L-7 7M0 0L7 7" />
    <circle cy="10" r="5" />
    <circle cy="10" r="10" strokeDasharray="1.5 2.5" opacity="0.8" />
  </>),
  13: (<>
    <circle cy="-16" r="3" fill="url(#tarot-gold)" fillOpacity="0.5" />
    {[0, 72, 144, 216, 288].map((a) => { const [x, y] = pt(0, -16, 6, a - 90); return <circle key={a} cx={x} cy={y} r="5" />; })}
    <path d="M-30 20H30" />
    <path d="M-10 20A10 10 0 0 1 10 20" fill="url(#tarot-gold)" fillOpacity="0.2" />
    <path d={raysAt(0, 20, [-160, -130, -90, -50, -20], 13, 18)} />
    <path d="M-28 20V0H-20V20M20 20V0H28V20" />
    <path d={waves(30)} opacity="0.7" />
  </>),
  14: (<>
    <path d="M-6 -36H6V-24H-6Z" /><path d="M0 -34L4 -26H-4Z" />
    <path d="M-22 -12H-8L-10 0H-20Z" /><path d="M-15 0V5M-19 5H-11" />
    <path d="M8 6H22L20 18H10Z" /><path d="M15 18V23M11 23H19" />
    <path d="M-10 -6Q2 -16 12 6" strokeDasharray="2 2" />
    <path d={waves(32)} />
  </>),
  15: (<>
    <circle cy="-6" r="19" />
    <polygon points="0,11 -10,-19.8 16.2,-0.7 -16.2,-0.7 10,-19.8" fill="url(#tarot-gold)" fillOpacity="0.12" />
    <path d="M-16 -26Q-20 -34 -12 -36M16 -26Q20 -34 12 -36" />
    <ellipse cx="-14" cy="22" rx="3" ry="4.5" /><ellipse cx="-11" cy="29" rx="4.5" ry="3" /><ellipse cx="-14" cy="36" rx="3" ry="4.5" />
    <ellipse cx="14" cy="22" rx="3" ry="4.5" /><ellipse cx="11" cy="29" rx="4.5" ry="3" /><ellipse cx="14" cy="36" rx="3" ry="4.5" />
  </>),
  16: (<>
    <path d="M-10 36L-8 -12H8L10 36Z" />
    <path d="M-10 -12V-18H-5V-14H0V-18H5V-14H10V-18" />
    <rect x="-3" y="-2" width="6" height="8" /><rect x="-3" y="14" width="6" height="8" />
    <path d="M10 -30L12 -40L16 -34L20 -40L21 -30Z" transform="rotate(25 16 -34)" fill="url(#tarot-gold)" fillOpacity="0.3" />
    <path d="M-30 -38L-16 -24L-22 -22L-6 -12" strokeWidth="1.8" />
    <circle cx="-18" cy="4" r="1" fill="url(#tarot-gold)" /><circle cx="20" cy="10" r="1" fill="url(#tarot-gold)" /><circle cx="-22" cy="18" r="1" fill="url(#tarot-gold)" /><circle cx="24" cy="-6" r="1" fill="url(#tarot-gold)" />
  </>),
  17: (<>
    <polygon points={star(0, -14, 8, 16, 6, -90)} fill="url(#tarot-gold)" fillOpacity="0.25" />
    {[[-24, -30], [24, -30], [-28, -8], [28, -8], [-20, 10], [20, 10], [0, 12]].map(([x, y]) => <Sp key={`${x}${y}`} x={x} y={y} s={3} />)}
    <path d={waves(26)} /><path d={waves(33)} opacity="0.6" />
  </>),
  18: (<>
    <path d="M6 -38A15 15 0 1 0 6 -8A12 12 0 1 1 6 -38Z" fill="url(#tarot-gold)" fillOpacity="0.25" />
    <circle cx="-8" cy="-2" r="1" fill="url(#tarot-gold)" /><circle cx="4" cy="2" r="1" fill="url(#tarot-gold)" /><circle cx="-2" cy="6" r="1" fill="url(#tarot-gold)" />
    <path d="M-30 30V6H-22V30M22 30V6H30V30M-32 6H-20M20 6H32" />
    <path d="M0 36Q-8 28 0 22T0 10" strokeDasharray="2 2" />
    <path d={waves(36)} opacity="0.6" />
  </>),
  19: (<>
    <circle cy="-2" r="13" fill="url(#tarot-gold)" fillOpacity="0.2" />
    <path d={rays(0, -2, 8, 17, 31)} strokeWidth="1.8" />
    <path d={rays(0, -2, 8, 17, 24, 22.5)} />
    <circle cy="-2" r="7" opacity="0.6" />
  </>),
  20: (<>
    <path d={rays(-24, -36, 7, 6, 22, 15)} opacity="0.6" />
    <path d="M-22 -30L8 -10" strokeWidth="1.8" />
    <path d="M8 -10L12 -20L18 -4Z" fill="url(#tarot-gold)" fillOpacity="0.3" />
    <path d="M-10 -22V-8H2V-14" /><path d="M-6 -19V-11M-9 -15H-3" />
    <path d="M-26 28H-14V34H-26ZM-6 28H6V34H-6ZM14 28H26V34H14Z" />
    <circle cx="-20" cy="20" r="3" /><circle cy="20" r="3" /><circle cx="20" cy="20" r="3" />
    <path d="M-25 16L-22 22M-15 16L-18 22M-5 16L-2 22M5 16L2 22M15 16L18 22M25 16L22 22" />
  </>),
  21: (<>
    <ellipse cy="0" rx="20" ry="30" />
    {Array.from({ length: 16 }, (_, i) => { const a = (i * 360) / 16; const [x1, y1] = [20 * Math.cos((a * Math.PI) / 180), 30 * Math.sin((a * Math.PI) / 180)]; const [x2, y2] = [26 * Math.cos(((a + 8) * Math.PI) / 180), 35 * Math.sin(((a + 8) * Math.PI) / 180)]; return <path key={i} d={`M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}`} />; })}
    <path d="M-5 -34L5 -26M5 -34L-5 -26M-5 26L5 34M5 26L-5 34" />
    <Sp x={0} y={0} s={9} />
  </>),
};

function Front({ id, name }: { id: number; name: string }) {
  return (
    <svg viewBox="0 0 120 200" className="h-full w-full" role="img" aria-label={name}>
      <defs>
        <linearGradient id="tarot-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fde7d3" /><stop offset="0.5" stopColor="#f0b48a" /><stop offset="1" stopColor="#f6cfae" />
        </linearGradient>
        <linearGradient id="tarot-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#262d58" /><stop offset="0.55" stopColor="#1a2042" /><stop offset="1" stopColor="#2e2a4a" />
        </linearGradient>
        <radialGradient id="tarot-halo" cx="0.5" cy="0.47" r="0.42">
          <stop offset="0" stopColor="#a78bfa" stopOpacity="0.35" /><stop offset="1" stopColor="#a78bfa" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="120" height="200" rx="9" fill="url(#tarot-bg)" />
      <rect width="120" height="200" rx="9" fill="url(#tarot-halo)" />
      {[[18, 40], [100, 52], [14, 120], [104, 136], [30, 150], [92, 30], [60, 44], [22, 80], [98, 96]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="0.6" fill="#fff" opacity="0.5" />)}
      <g fill="none" stroke="url(#tarot-gold)">
        <rect x="5" y="5" width="110" height="190" rx="6" strokeWidth="1.2" />
        <rect x="9" y="9" width="102" height="182" rx="4" strokeWidth="0.5" opacity="0.7" />
        {[[9, 9], [111, 9], [9, 191], [111, 191]].map(([x, y]) => <path key={`${x}${y}`} d={`M${x - 3} ${y}L${x} ${y - 3}L${x + 3} ${y}L${x} ${y + 3}Z`} fill="url(#tarot-gold)" strokeWidth="0.5" />)}
        <path d="M40 34H80" strokeWidth="0.5" opacity="0.7" />
        <path d="M22 160H98" strokeWidth="0.5" opacity="0.7" />
      </g>
      <text x="60" y="27" textAnchor="middle" fill="url(#tarot-gold)" fontFamily="var(--font-serif), Georgia, serif" fontSize="12" letterSpacing="1">{ROMAN[id] ?? ""}</text>
      <g transform="translate(60 97) scale(1.25)" fill="none" stroke="url(#tarot-gold)" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
        {EMBLEMS[id]}
      </g>
      <text x="60" y="178" textAnchor="middle" fill="#f3e9df" fontFamily="var(--font-serif), Georgia, serif" fontSize={name.length > 14 ? 8.5 : 9.5}>{name}</text>
    </svg>
  );
}

export function TarotBack() {
  return (
    <svg viewBox="0 0 120 200" className="h-full w-full" aria-hidden>
      <defs>
        <linearGradient id="tarot-back" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2b3160" /><stop offset="1" stopColor="#151a36" />
        </linearGradient>
        <pattern id="tarot-dots" width="10" height="10" patternUnits="userSpaceOnUse">
          <circle cx="5" cy="5" r="0.7" fill="#f0b48a" opacity="0.35" />
        </pattern>
      </defs>
      <rect width="120" height="200" rx="9" fill="url(#tarot-back)" />
      <rect x="9" y="9" width="102" height="182" rx="4" fill="url(#tarot-dots)" />
      <g fill="none" stroke="#f0b48a" strokeLinecap="round">
        <rect x="5" y="5" width="110" height="190" rx="6" strokeWidth="1.2" />
        <rect x="9" y="9" width="102" height="182" rx="4" strokeWidth="0.5" opacity="0.7" />
        <circle cx="60" cy="100" r="30" strokeWidth="0.8" fill="#1a2042" />
        <circle cx="60" cy="100" r="24" strokeWidth="0.5" opacity="0.7" />
        <path d={rays(60, 100, 24, 31, 38)} strokeWidth="0.6" opacity="0.8" />
        <path d="M66 82A18 18 0 1 0 66 118A14 14 0 1 1 66 82Z" fill="#f0b48a" fillOpacity="0.85" strokeWidth="0" />
        <polygon points={star(60, 42, 4, 6, 1.6)} fill="#f0b48a" strokeWidth="0" />
        <polygon points={star(60, 158, 4, 6, 1.6)} fill="#f0b48a" strokeWidth="0" />
      </g>
    </svg>
  );
}

const SIZES = { sm: "w-24", md: "w-32", lg: "w-40 sm:w-44" } as const;

export default function TarotCard({ id, name, reversed = false, size = "md", delay = 0, className = "", revealIndex }: { id: number; name: string; reversed?: boolean; size?: keyof typeof SIZES; delay?: number; className?: string; revealIndex?: number }) {
  return (
    <CardReveal className={`tarot-flip ${SIZES[size]} aspect-[3/5] ${className}`} style={{ "--tarot-delay": `${delay}ms` } as CSSProperties} revealIndex={revealIndex}>
      <div className="tarot-inner">
        <div className={`tarot-face ${reversed ? "rotate-180" : ""}`}><Front id={id} name={name} /></div>
        <div className="tarot-face tarot-back"><TarotBack /></div>
      </div>
      <CardLight />
    </CardReveal>
  );
}

/** A luz que dá a volta na carta depois que ela vira (CSS em globals.css: .tarot-light). */
export function CardLight() {
  return <span className="tarot-light" aria-hidden><span /></span>;
}
