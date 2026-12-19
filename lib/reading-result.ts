import "server-only";
import { revalidatePath } from "next/cache";
import { QuotaError } from "@/lib/usage";
import { AIError } from "@/lib/ai";
import { UserFacingError } from "@/lib/services/errors";
import { productForKind, formatCents } from "@/lib/products";
import { logger } from "@/lib/logger";

/** Oferta de consulta avulsa mostrada quando a cota acaba. */
export type Offer = { id: string; name: string; price: string };

/** Resultado das ações de leitura, no formato que o ActionButton entende. */
export type ReadingResult = { ok: true; id: string } | { ok: false; error: string; upgrade?: boolean; offer?: Offer };

function offerFor(error: QuotaError): Offer | undefined {
  const product = productForKind(error.kind);
  return product && { id: product.id, name: product.name, price: formatCents(product.amount) };
}

/**
 * Executa uma geração e traduz o resultado para a tela: sucesso revalida a página;
 * falta de cota vira oferta de compra; erros conhecidos viram mensagem; o resto é registrado.
 */
export async function runReading(label: string, generate: () => Promise<{ id: string }>, pathToRefresh: string): Promise<ReadingResult> {
  try {
    const reading = await generate();
    revalidatePath(pathToRefresh);
    return { ok: true, id: reading.id };
  } catch (error) {
    if (error instanceof QuotaError) return { ok: false, error: error.message, upgrade: true, offer: offerFor(error) };
    if (error instanceof UserFacingError || error instanceof AIError) return { ok: false, error: error.message };
    logger.error(`Erro em ${label}`, error);
    return { ok: false, error: "Algo deu errado. Sua cota não foi consumida. Tente novamente." };
  }
}
