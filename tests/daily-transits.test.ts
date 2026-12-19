import { describe, expect, it } from "vitest";
import { computeNatalChart } from "@/lib/mystic/astro";
import { daySky, daySkyText } from "@/lib/mystic/daily-transits";

const chart = computeNatalChart({ date: "1992-05-14", time: "08:30", latitude: -23.55, longitude: -46.63, timeZone: "America/Sao_Paulo" });

describe("seu dia: trânsitos do dia sobre o mapa", () => {
  it("calcula a casa da Lua quando há ascendente", () => {
    const sky = daySky(chart, "2026-12-18");
    expect(sky.moon.signName).toBeTruthy();
    expect(sky.moon.house).toBeGreaterThanOrEqual(1);
    expect(sky.moon.house).toBeLessThanOrEqual(12);
  });

  it("usa o artigo certo para cada ponto do mapa", () => {
    // ao longo de um mês aparecem trânsitos para quase todos os pontos
    const transits = Array.from({ length: 28 }, (_, i) => daySky(chart, `2026-12-${String(i + 1).padStart(2, "0")}`, 20).transits).flat();
    for (const t of transits) {
      expect(t.pointLabel).toBe(["Lua", "Vênus"].includes(t.point) ? `a sua ${t.point}` : `o seu ${t.point}`);
      expect(t.hint.endsWith(".")).toBe(true);
    }
  });

  it("respeita o limite e gera o texto para a IA", () => {
    const sky = daySky(chart, "2026-12-18", 2);
    expect(sky.transits.length).toBeLessThanOrEqual(2);
    expect(daySkyText(sky)).toContain("Lua de hoje em");
  });
});
