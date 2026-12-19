"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import OfferLinks, { type OfferInfo } from "./OfferLinks";
import Button from "@/components/ui/Button";
import type { ComponentProps, ReactNode } from "react";
import type { UsageKind } from "@prisma/client";
import { markPaidOpened, readPaidFlag, SUBSCRIPTION } from "@/lib/paid-flag";

type Result = { ok: true; id: string } | { ok: false; error: string; upgrade?: boolean; offer?: OfferInfo };

/**
 * Botão que executa uma server action de geração e atualiza a página no sucesso.
 *
 * `runAfterPayment`: o tipo de consulta (UsageKind) que este botão abre, ou "assinatura" se só o plano
 * libera. Quando a pessoa volta do pagamento dela (ou da assinatura), o botão roda sozinho e ela já vê o resultado.
 */
export default function ActionButton({
  action,
  children,
  pendingText = "Consultando os astros…",
  onDone,
  runAfterPayment,
  ...props
}: { action: () => Promise<Result>; children: ReactNode; pendingText?: string; onDone?: (id: string) => void; runAfterPayment?: UsageKind | typeof SUBSCRIPTION } & Omit<ComponentProps<typeof Button>, "onClick">) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<{ message: string; upgrade?: boolean; offer?: OfferInfo } | null>(null);

  function run() {
    setError(null);
    start(async () => {
      const res = await action();
      if (res.ok) { onDone?.(res.id); router.refresh(); }
      else setError({ message: res.error, upgrade: res.upgrade, offer: res.offer });
    });
  }

  const autoRan = useRef(false);
  useEffect(() => {
    if (!runAfterPayment || autoRan.current) return;
    const paid = readPaidFlag();
    if (!paid || paid.opened || !(paid.values.includes(runAfterPayment) || paid.values.includes(SUBSCRIPTION))) return;
    autoRan.current = true;
    markPaidOpened();
    run();
    // roda uma vez, ao montar: `run` muda a cada render, mas o pagamento é lido só aqui
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runAfterPayment]);

  return (
    <div className="flex flex-col items-start gap-2">
      <Button {...props} disabled={pending || props.disabled} onClick={run}>
        {pending ? pendingText : children}
      </Button>
      {error && (
        <div role="alert" className="text-sm text-red-300">
          {error.message}
          {error.upgrade && <OfferLinks offer={error.offer} />}
        </div>
      )}
    </div>
  );
}
