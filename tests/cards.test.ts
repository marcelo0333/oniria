import { describe, expect, it } from "vitest";
import { MAJOR_ARCANA } from "@/lib/mystic/tarot";
import { yesNoAnswer } from "@/lib/mystic/yes-no";
import { drawGypsyCards, GYPSY_DECK } from "@/lib/mystic/gypsy";

describe("tarot sim ou não", () => {
  it("toda carta dos Arcanos Maiores tem resposta", () => {
    for (const card of MAJOR_ARCANA) expect(["sim", "não", "talvez"]).toContain(yesNoAnswer(card.id, false));
  });

  it("invertida, a resposta enfraquece", () => {
    expect(yesNoAnswer(19, false)).toBe("sim"); // O Sol
    expect(yesNoAnswer(19, true)).toBe("talvez");
    expect(yesNoAnswer(16, false)).toBe("não"); // A Torre
    expect(yesNoAnswer(16, true)).toBe("talvez");
    expect(yesNoAnswer(12, true)).toBe("não"); // O Enforcado: talvez → não
  });
});

describe("baralho cigano", () => {
  it("tem as 36 cartas, numeradas de 1 a 36, cada uma com sua carta de baralho", () => {
    expect(GYPSY_DECK.map((c) => c.number)).toEqual(Array.from({ length: 36 }, (_, i) => i + 1));
    expect(new Set(GYPSY_DECK.map((c) => c.inset)).size).toBe(36);
  });

  it("tira três cartas diferentes, e a mesma semente dá a mesma tiragem", () => {
    const draw = drawGypsyCards("semente-de-teste");
    expect(new Set(draw.map((c) => c.number)).size).toBe(3);
    expect(drawGypsyCards("semente-de-teste")).toEqual(draw);
    expect(drawGypsyCards("outra-semente")).not.toEqual(draw);
  });
});
