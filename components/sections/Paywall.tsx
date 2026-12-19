import type { ReactNode } from "react";
import { Lock } from "lucide-react";
import type { UsageKind } from "@prisma/client";
import type { CurrentUser } from "@/lib/auth";
import { PLANS, formatBRL, isPaid } from "@/lib/plans";
import { formatCents, priceFor, productForKind } from "@/lib/products";
import { trialDaysFor } from "@/lib/stripe";
import SubscribeButton from "./SubscribeButton";
import BuyButton from "./BuyButton";

/**
 * Paywall com prévia desfocada: mostra o que a pessoa vai receber e oferece
 * (1) assinatura com teste grátis e (2) a consulta avulsa daquele recurso, voltando para `next` após pagar.
 */
export default function Paywall({ user, kind, title, subtitle, preview, next }: { user: CurrentUser; kind: UsageKind; title: string; subtitle?: string; preview?: ReactNode; next?: string }) {
  const product = productForKind(kind);
  const subscriber = isPaid(user);
  const includedInPlan = PLANS.MISTICO.limits[kind] > 0;
  const trial = trialDaysFor(user);
  return (
    // prévia e oferta ocupam a mesma célula do grid: a caixa cresce até a mais alta das duas, sem cortar a oferta
    <div className="surface grid overflow-hidden rounded-2xl">
      {preview && (
        <div aria-hidden className="pointer-events-none select-none p-6 blur-[6px] opacity-60 [grid-area:1/1]">
          {preview}
        </div>
      )}
      <div className="relative flex items-center justify-center bg-[#151a36]/80 p-6 [grid-area:1/1]">
        <div className="max-w-md text-center">
          <Lock className="mx-auto mb-3 h-5 w-5 text-apricot" aria-hidden />
          <h3 className="text-2xl text-zinc-50">{title}</h3>
          {subtitle && <p className="mt-1 text-sm text-zinc-300">{subtitle}</p>}
          <div className="mt-5 flex flex-col items-center gap-3">
            {!subscriber && includedInPlan && (
              <>
                <SubscribeButton user={user} size="lg" className="w-full sm:w-auto" next={next} />
                <p className="text-xs text-zinc-400">
                  {trial > 0 ? `${trial} dias grátis, depois ${formatBRL(PLANS.MISTICO.priceMonthly)}/mês. Cancele quando quiser.` : `Plano Místico, ${formatBRL(PLANS.MISTICO.priceMonthly)}/mês. Cancele quando quiser.`}
                </p>
              </>
            )}
            {product && (
              <div className="flex flex-col items-center gap-1">
                {!subscriber && includedInPlan && <span className="text-sm text-zinc-400">ou</span>}
                <BuyButton productId={product.id} next={next} variant={!subscriber && includedInPlan ? "outline" : "primary"} label={`Desbloquear só esta por ${formatCents(priceFor(product, user))}`} />
                <span className="text-xs text-zinc-400">Pagamento único, no Pix ou no cartão.</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
