"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useSpread } from "./Reveal";

type Props = {
  className: string;
  style?: CSSProperties;
  /** posição da carta numa tiragem revelável (RevealSpread): aí ela espera o toque */
  revealIndex?: number;
  children: ReactNode;
};

/**
 * A moldura das cartas (tarô e baralho cigano) que decide quando a animação começa.
 *
 * - Numa tiragem revelável (dentro de RevealSpread): a carta espera de costas, com um brilho
 *   chamando, até a pessoa tocar nela.
 * - Fora dela: gira sozinha quando a pessoa pode vê-la (guia aberta na frente e carta na tela).
 *   Antes disso o CSS segura a carta parada no primeiro quadro, de costas e invisível.
 */
export default function CardReveal({ className, style, revealIndex, children }: Props) {
  const spread = useSpread();
  const tapToReveal = spread !== null && revealIndex !== undefined;
  const ref = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    const card = ref.current;
    if (!card || tapToReveal) return;
    let onScreen = false;

    const showIfSeen = () => {
      if (!onScreen || document.visibilityState !== "visible") return;
      setSeen(true);
      stopWatching();
    };
    const observer = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      showIfSeen();
    }, { threshold: 0.3 });
    function stopWatching() {
      observer.disconnect();
      document.removeEventListener("visibilitychange", showIfSeen);
    }

    observer.observe(card);
    document.addEventListener("visibilitychange", showIfSeen);
    return stopWatching;
  }, [tapToReveal]);

  if (tapToReveal) {
    const revealed = spread.revealed.has(revealIndex);
    const wasOpen = spread.restored.has(revealIndex);
    return (
      <div ref={ref} className={`${className} tarot-tap ${revealed ? "is-shown" : ""} ${wasOpen ? "is-open" : ""}`} style={style}>
        {children}
        {!revealed && (
          <button type="button" onClick={() => spread.reveal(revealIndex)} className="absolute inset-0 z-10 cursor-pointer rounded-[9%/5.4%] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-apricot" aria-label="Revelar a carta">
            <span className="absolute inset-x-0 bottom-[7%] mx-auto w-max rounded-full border border-apricot/40 bg-sky/85 px-3 py-1 text-xs text-mist">
              <span className="sm:hidden">Toque para revelar</span>
              <span className="hidden sm:inline">Clique para revelar</span>
            </span>
          </button>
        )}
      </div>
    );
  }

  return (
    <div ref={ref} className={`${className} ${seen ? "is-shown" : ""}`} style={style}>
      {children}
    </div>
  );
}
