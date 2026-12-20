"use client";

import { AnimatePresence, motion } from "framer-motion";
import type { ReactNode } from "react";

type Props = {
  /** muda a cada passo: o passo antigo se apaga e só então o novo clareia */
  step: string;
  /** o primeiro passo também clareia, em vez de já estar lá */
  fadeFirst?: boolean;
  /** chamado quando o passo antigo acabou de sumir, com a tela vazia */
  onLeft?: () => void;
  children: ReactNode;
};

/**
 * Troca de passo dentro da mesma página. Só opacidade: mover este bloco soltaria do lugar
 * os botões presos no pé da tela. O movimento do título e das opções fica no CSS (.question).
 */
export default function StepTransition({ step, fadeFirst = false, onLeft, children }: Props) {
  return (
    <AnimatePresence mode="wait" initial={fadeFirst} onExitComplete={onLeft}>
      <motion.div
        key={step}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1, transition: { duration: 0.6, ease: "easeOut" } }}
        // a pequena espera deixa ver a opção escolhida acender antes de a pergunta sair
        exit={{ opacity: 0, transition: { duration: 0.4, delay: 0.15, ease: "easeInOut" } }}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}
