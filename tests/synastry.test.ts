import { describe, expect, it } from "vitest";
import { computeNatalChart } from "@/lib/mystic/astro";
import { synastry, synastryText } from "@/lib/mystic/synastry";

const ana = computeNatalChart({ date: "1992-05-14", time: "08:30", latitude: -23.55, longitude: -46.63, timeZone: "America/Sao_Paulo" });
const leo = computeNatalChart({ date: "1990-11-02", time: "21:10", latitude: -22.91, longitude: -43.17, timeZone: "America/Sao_Paulo" });

describe("sinastria", () => {
  it("uma pessoa consigo mesma: todos os planetas em conjunção exata", () => {
    const self = synastry(ana, ana);
    const sunWithSun = self.aspects.find((a) => a.a === a.b && a.type === "conjunção");
    expect(sunWithSun?.orb).toBe(0);
    // 7 planetas, cada um em conjunção consigo mesmo
    expect(self.aspects.filter((a) => a.a === a.b && a.type === "conjunção")).toHaveLength(7);
  });

  it("aspectos vêm do mais exato para o menos exato e respeitam a orbe máxima", () => {
    const { aspects } = synastry(ana, leo);
    expect(aspects.length).toBeGreaterThan(0);
    for (let i = 1; i < aspects.length; i++) expect(aspects[i].orb).toBeGreaterThanOrEqual(aspects[i - 1].orb);
    for (const aspect of aspects) expect(aspect.orb).toBeLessThanOrEqual(7);
  });

  it("pontuações ficam entre 18 e 97 e o geral é a média das áreas", () => {
    const { scores, overall } = synastry(ana, leo);
    const values = Object.values(scores);
    for (const v of values) {
      expect(v).toBeGreaterThanOrEqual(18);
      expect(v).toBeLessThanOrEqual(97);
    }
    expect(overall).toBe(Math.round(values.reduce((sum, v) => sum + v, 0) / values.length));
  });

  it("o texto para a IA cita os nomes e as pontuações", () => {
    const text = synastryText(synastry(ana, leo), "Ana", "Leo");
    expect(text).toContain("de Ana em");
    expect(text).toContain("de Leo");
    expect(text).toMatch(/Geral \d+\/100/);
  });
});
