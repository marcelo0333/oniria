"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { readPaidFlag, SUBSCRIPTION } from "@/lib/paid-flag";

const VISIBLE_MS = 7000;

/**
 * "Pagamento confirmado" quando a pessoa volta do checkout. Fica fixo na parte de baixo da tela
 * (acima da barra do celular), porque a volta pode cair no meio da página, ao lado da consulta.
 */
export default function PaymentNotice() {
  const pathname = usePathname();
  const [paid, setPaid] = useState<string[] | null>(null);

  // o endereço com ?pago= só existe no navegador: lê depois de montar, e de novo a cada troca de página
  useEffect(() => {
    const values = readPaidFlag()?.values ?? null;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- sincroniza com o endereço, que só existe no navegador
    setPaid(values);
    if (!values) return;
    const timer = setTimeout(() => setPaid(null), VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [pathname]);

  if (!paid) return null;
  return (
    <p
      role="status"
      className="appear fixed inset-x-4 bottom-24 z-50 rounded-2xl border border-emerald-300/30 bg-[#163a3a] px-5 py-4 text-emerald-50 shadow-2xl shadow-black/40 lg:inset-x-auto lg:right-8 lg:bottom-8 lg:max-w-sm"
    >
      {paid.includes(SUBSCRIPTION) ? "Assinatura ativa. Tudo do plano Místico já está liberado." : "Pagamento confirmado. A sua consulta já está liberada."}
    </p>
  );
}
