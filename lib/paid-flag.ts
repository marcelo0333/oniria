/**
 * O aviso de "acabou de pagar" que a página /app/pagamento deixa no endereço de volta (`?pago=...`).
 *
 * Valores: os tipos de consulta liberados (ex.: "GYPSY_DECK" ou "ASTRAL_FULL,YEAR_FORECAST")
 * ou "assinatura". Quem lê: o aviso de pagamento confirmado (PaymentNotice) e os botões que
 * abrem a consulta sozinhos (ActionButton com `runAfterPayment`).
 */

export const PAID_PARAM = "pago";
export const SUBSCRIPTION = "assinatura";

/** O endereço de volta com o aviso. O `pago=` vai antes do `#`, que não chega ao servidor. */
export function withPaidFlag(path: string, values: string[]): string {
  const [base, hash] = path.split("#");
  const separator = base.includes("?") ? "&" : "?";
  return `${base}${separator}${PAID_PARAM}=${values.join(",")}${hash ? `#${hash}` : ""}`;
}

// ───────── no navegador ─────────

type PaidFlag = { path: string; values: string[]; opened: boolean };
let current: PaidFlag | null = null;

/**
 * O que acabou de ser pago, se a pessoa está na página para onde o pagamento voltou.
 * Na primeira leitura tira o `?pago=` do endereço, para recarregar a página não repetir nada;
 * ao sair dessa página, o aviso some.
 */
export function readPaidFlag(): PaidFlag | null {
  if (typeof window === "undefined") return null;
  const url = new URL(window.location.href);
  const raw = url.searchParams.get(PAID_PARAM);
  if (raw) {
    current = { path: url.pathname, values: raw.split(","), opened: false };
    url.searchParams.delete(PAID_PARAM);
    window.history.replaceState(window.history.state, "", url);
  }
  if (current && current.path !== window.location.pathname) current = null;
  return current;
}

/** Um botão já abriu a consulta paga: os outros não abrem de novo. */
export function markPaidOpened() {
  if (current) current.opened = true;
}
