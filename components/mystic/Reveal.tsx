"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

/**
 * Revelar as cartas com um toque.
 *
 *   <RevealSpread id={reading.id} count={3}>          a tiragem (lembra no navegador o que já foi revelado)
 *     <TarotCard revealIndex={0} … />                  chega de costas; tocar faz girar
 *     <AfterReveal index={0}>…</AfterReveal>           aparece quando a carta 0 for revelada
 *     <AfterReveal fallback={…}>…</AfterReveal>        aparece quando todas forem reveladas
 *   </RevealSpread>
 *
 * Fora de um RevealSpread, as cartas giram sozinhas ao aparecer na tela e o AfterReveal
 * mostra o conteúdo direto.
 */

type Spread = {
  count: number;
  /** cartas já viradas */
  revealed: Set<number>;
  /** viradas numa visita anterior: aparecem abertas, sem animação */
  restored: Set<number>;
  reveal: (index: number) => void;
};

const SpreadContext = createContext<Spread | null>(null);
export const useSpread = () => useContext(SpreadContext);

const storageKey = (id: string) => `oniria:cartas-reveladas:${id}`;

function loadRevealed(id: string): number[] {
  try {
    return JSON.parse(localStorage.getItem(storageKey(id)) ?? "[]");
  } catch {
    return [];
  }
}

export function RevealSpread({ id, count, children }: { id: string; count: number; children: ReactNode }) {
  const [revealed, setRevealed] = useState<Set<number>>(new Set());
  const [restored, setRestored] = useState<Set<number>>(new Set());

  // localStorage só existe no navegador: lê depois de montar
  useEffect(() => {
    const saved = new Set(loadRevealed(id));
    // eslint-disable-next-line react-hooks/set-state-in-effect -- restaura o que a pessoa já revelou antes
    setRestored(saved);
    setRevealed(saved);
  }, [id]);

  const reveal = useCallback((index: number) => {
    setRevealed((current) => {
      const next = new Set(current).add(index);
      try {
        localStorage.setItem(storageKey(id), JSON.stringify([...next]));
      } catch {
        // navegação privada sem armazenamento: revela do mesmo jeito, só não lembra depois
      }
      return next;
    });
  }, [id]);

  return <SpreadContext.Provider value={{ count, revealed, restored, reveal }}>{children}</SpreadContext.Provider>;
}

/**
 * Conteúdo que espera a carta (`index`) ou todas as cartas da tiragem serem reveladas.
 * Enquanto espera, mostra `fallback`. Ao aparecer, entra suave, depois que a carta termina de girar.
 */
export function AfterReveal({ index, fallback = null, children }: { index?: number; fallback?: ReactNode; children: ReactNode }) {
  const spread = useSpread();
  if (!spread) return <>{children}</>;

  const indexes = index === undefined ? Array.from({ length: spread.count }, (_, i) => i) : [index];
  const ready = indexes.every((i) => spread.revealed.has(i));
  if (!ready) return <>{fallback}</>;

  const wasOpen = indexes.every((i) => spread.restored.has(i));
  return <div className={wasOpen ? undefined : "reveal-text"}>{children}</div>;
}
