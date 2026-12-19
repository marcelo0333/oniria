import { describe, expect, it } from "vitest";
import { aboutYouLines, firstUnanswered, type AboutYou } from "@/lib/about-you";

const blank: AboutYou = { treatment: null, fullName: null, birthDate: null, loveStatus: null, lifeFocus: [], dreamRecall: null, recurringDreams: null, dreamThemes: [] };

describe("trilha de boas-vindas", () => {
  it("quem não respondeu nada começa pelo primeiro passo", () => expect(firstUnanswered(blank)).toBe("voce"));
  it("continua do primeiro passo sem resposta", () => expect(firstUnanswered({ ...blank, treatment: "feminino", birthDate: "1990-05-15" })).toBe("amor"));
  it("quem respondeu tudo volta ao início para revisar", () =>
    expect(firstUnanswered({ ...blank, treatment: "neutro", birthDate: "1990-05-15", loveStatus: "sozinho", lifeFocus: ["amor"], dreamRecall: "raramente" })).toBe("voce"));
});

describe("o que entra nas leituras", () => {
  it("quem pulou a trilha recebe a leitura de sempre", () => expect(aboutYouLines(blank, ["amor", "focos", "sonhos"])).toEqual([]));

  it("o tratamento entra sempre; os temas, só os pedidos", () => {
    const user = { ...blank, treatment: "feminino", loveStatus: "namorando", lifeFocus: ["trabalho", "saude"], dreamRecall: "quase-sempre", recurringDreams: true, dreamThemes: ["agua"] };
    const love = aboutYouLines(user, ["amor"]);
    expect(love[0]).toContain("feminino");
    expect(love.join(" ")).toContain("namorando");
    expect(love.join(" ")).not.toContain("trabalho");

    const dreams = aboutYouLines(user, ["sonhos", "focos"]).join(" ");
    expect(dreams).toContain("trabalho e carreira, saúde e corpo");
    expect(dreams).toContain("quase toda noite e tem um sonho que se repete");
    expect(dreams).toContain("água e mar");
  });

  it("ignora valores que não existem nas opções", () => expect(aboutYouLines({ ...blank, treatment: "xyz", lifeFocus: ["xyz"] }, ["focos"])).toEqual([]));
});
