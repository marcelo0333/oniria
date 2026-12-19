import { describe, expect, it } from "vitest";
import { withPaidFlag } from "@/lib/paid-flag";

describe("volta do pagamento", () => {
  it("acrescenta o aviso ao caminho", () => expect(withPaidFlag("/app/tarot-do-amor", ["LOVE_TAROT"])).toBe("/app/tarot-do-amor?pago=LOVE_TAROT"));
  it("mantém a consulta aberta na URL", () => expect(withPaidFlag("/app/baralho-cigano?r=abc", ["GYPSY_DECK"])).toBe("/app/baralho-cigano?r=abc&pago=GYPSY_DECK"));
  it("põe o aviso antes do #", () => expect(withPaidFlag("/app/tarot?sn=1#sim-ou-nao", ["YES_NO_TAROT"])).toBe("/app/tarot?sn=1&pago=YES_NO_TAROT#sim-ou-nao"));
  it("combo libera os dois tipos", () => expect(withPaidFlag("/app/seu-ano", ["ASTRAL_FULL", "YEAR_FORECAST"])).toBe("/app/seu-ano?pago=ASTRAL_FULL,YEAR_FORECAST"));
});
