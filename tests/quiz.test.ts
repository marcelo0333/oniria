import { describe, expect, it } from "vitest";
import { bigThreeOf, quizToUserData } from "@/lib/quiz";
import { PLANS } from "@/lib/plans";
import { PRODUCT_BY_ID, separatePrice, standaloneValueOf } from "@/lib/products";

describe("questionário de /descobrir", () => {
  it("calcula Sol e Lua só com a data; o ascendente precisa de hora e cidade", () => {
    const onlyDate = bigThreeOf({ birthDate: "1990-05-15" });
    expect(onlyDate.sun.slug).toBe("touro");
    expect(onlyDate.moon).toBeDefined();
    expect(onlyDate.ascendant).toBeNull();

    const full = bigThreeOf({ birthDate: "1990-05-15", birthTime: "08:30", birthLat: -23.55, birthLon: -46.63, birthTz: "America/Sao_Paulo" });
    expect(full.ascendant).not.toBeNull();
  });

  it("leva as respostas para a conta nova e marca a trilha como feita", () => {
    const data = quizToUserData(JSON.stringify({ treatment: "feminino", birthDate: "1990-05-15", loveStatus: "namorando", lifeFocus: ["amor", "trabalho"], dreamRecall: "raramente" }));
    expect(data).toMatchObject({ treatment: "feminino", birthDate: "1990-05-15", sunSign: "touro", loveStatus: "namorando", lifeFocus: ["amor", "trabalho"], dreamRecall: "raramente" });
    expect(data.onboardedAt).toBeInstanceOf(Date);
  });

  it("resposta estranha não derruba o cadastro: só é ignorada", () => {
    expect(quizToUserData("não é json")).toEqual({});
    expect(quizToUserData(JSON.stringify({ treatment: "outro" }))).toEqual({});
    expect(quizToUserData(undefined)).toEqual({});
  });

  it("data de nascimento inválida fica de fora, o resto entra", () => {
    const data = quizToUserData(JSON.stringify({ birthDate: "2999-01-01", loveStatus: "sozinho" }));
    expect(data.birthDate).toBeUndefined();
    expect(data.loveStatus).toBe("sozinho");
  });
});

describe("comparações de preço", () => {
  it("combo custa menos que os itens separados", () => {
    for (const id of ["mapa-e-ano", "ano-completo"]) {
      const combo = PRODUCT_BY_ID[id];
      expect(separatePrice(combo)).toBeGreaterThan(combo.amount);
    }
    expect(separatePrice(PRODUCT_BY_ID["sonho"])).toBeUndefined();
  });

  it("o valor avulso do plano conta o mapa completo, não o essencial junto", () => {
    const value = standaloneValueOf(PLANS.MISTICO.limits);
    expect(value).toBeGreaterThan(PLANS.MISTICO.priceMonthly * 100);
    const withoutEssential = standaloneValueOf({ ...PLANS.MISTICO.limits, ASTRAL: 0 });
    expect(value).toBe(withoutEssential);
  });
});
