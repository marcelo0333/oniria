import type { CSSProperties } from "react";
import CardReveal from "./CardReveal";
import { CardLight, TarotBack } from "./TarotCard";

/**
 * Carta do baralho cigano em SVG, na mesma moldura dourada das cartas de tarot:
 * no canto, a carta de baralho comum que acompanha cada carta nos baralhos tradicionais;
 * no centro, o número grande e, embaixo, o nome. Vira ao ser revelada, como as cartas de tarot.
 */

const RED_SUITS = ["♥", "♦"];

function Front({ number, name, inset }: { number: number; name: string; inset: string }) {
  const suit = inset.slice(-1);
  const rank = inset.slice(0, -1);
  const suitColor = RED_SUITS.includes(suit) ? "#f0b48a" : "#c9c3dc";
  return (
    <svg viewBox="0 0 120 200" className="h-full w-full" role="img" aria-label={`${number}, ${name}`}>
      <defs>
        <linearGradient id="gypsy-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fde7d3" /><stop offset="0.5" stopColor="#f0b48a" /><stop offset="1" stopColor="#f6cfae" />
        </linearGradient>
        <linearGradient id="gypsy-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#262d58" /><stop offset="0.6" stopColor="#1a2042" /><stop offset="1" stopColor="#2e2a4a" />
        </linearGradient>
      </defs>
      <rect width="120" height="200" rx="9" fill="url(#gypsy-bg)" />
      <g fill="none" stroke="url(#gypsy-gold)">
        <rect x="5" y="5" width="110" height="190" rx="6" strokeWidth="1.2" />
        <rect x="9" y="9" width="102" height="182" rx="4" strokeWidth="0.5" opacity="0.7" />
        <path d="M22 160H98" strokeWidth="0.5" opacity="0.7" />
      </g>

      {/* a carta de baralho comum, no canto */}
      <rect x="15" y="15" width="20" height="28" rx="2.5" fill="#ece8f2" fillOpacity="0.08" stroke="#ece8f2" strokeOpacity="0.35" strokeWidth="0.5" />
      <text x="25" y="27" textAnchor="middle" fill="#ece8f2" fontFamily="var(--font-sans), sans-serif" fontSize="8.5" fontWeight="600">{rank}</text>
      <text x="25" y="38.5" textAnchor="middle" fill={suitColor} fontSize="9">{suit}</text>

      {/* o número da carta */}
      <circle cx="60" cy="92" r="30" fill="none" stroke="url(#gypsy-gold)" strokeWidth="0.6" opacity="0.6" />
      <circle cx="60" cy="92" r="34" fill="none" stroke="url(#gypsy-gold)" strokeWidth="0.4" strokeDasharray="1.5 3" opacity="0.6" />
      <text x="60" y="104" textAnchor="middle" fill="url(#gypsy-gold)" fontFamily="var(--font-serif), Georgia, serif" fontSize="34">{number}</text>

      <text x="60" y="178" textAnchor="middle" fill="#f3e9df" fontFamily="var(--font-serif), Georgia, serif" fontSize={name.length > 13 ? 9 : 10.5}>{name}</text>
    </svg>
  );
}

const SIZES = { sm: "w-24", md: "w-32", lg: "w-40 sm:w-44" } as const;

export default function GypsyCard({ number, name, inset, size = "md", delay = 0, className = "", revealIndex }: { number: number; name: string; inset: string; size?: keyof typeof SIZES; delay?: number; className?: string; revealIndex?: number }) {
  return (
    <CardReveal className={`tarot-flip ${SIZES[size]} aspect-[3/5] ${className}`} style={{ "--tarot-delay": `${delay}ms` } as CSSProperties} revealIndex={revealIndex}>
      <div className="tarot-inner">
        <div className="tarot-face"><Front number={number} name={name} inset={inset} /></div>
        <div className="tarot-face tarot-back"><TarotBack /></div>
      </div>
      <CardLight />
    </CardReveal>
  );
}
