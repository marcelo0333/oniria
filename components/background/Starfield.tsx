"use client";

import { useLayoutEffect, useRef } from "react";

type Star = { x: number; y: number; r: number; base: number; amp: number; phase: number; freq: number; drift: number };

const MAX_STARS = 170;

/** O céu sorteado na primeira página vale para as seguintes: sem isso, as estrelas pulavam de lugar a cada troca. */
let sky: Star[] | null = null;

function createSky(): Star[] {
  return Array.from({ length: MAX_STARS }, () => {
    const r = Math.random() ** 1.7 * 1.2 + 0.5; // 0,5–1,7 px: maioria pequena, poucas grandes
    const twinkly = Math.random() < 0.35; // ~1/3 cintila bem visivelmente; o resto, de leve
    return {
      x: Math.random(),
      y: Math.random() ** 1.5, // mais estrelas no alto
      r,
      base: Math.random() * 0.35 + 0.5,
      amp: twinkly ? Math.random() * 0.25 + 0.35 : Math.random() * 0.15,
      phase: Math.random() * Math.PI * 2,
      freq: Math.random() * 1.2 + 0.4, // rad/s ×2 no seno ⇒ um ciclo a cada ~1,5–5 s
      drift: r * 4 + 2, // 4–9 px/s — estrelas "maiores" (mais próximas) andam mais
    };
  });
}

type Meteor = { x: number; y: number; vx: number; vy: number; life: number; ttl: number };

/**
 * Céu estrelado em canvas.
 * - nítido em telas com zoom/retina (canvas em pixels do dispositivo, DPR limitado a 2);
 * - posições normalizadas (0..1): redimensionar ou a barra do navegador móvel aparecer não "sorteia" o céu de novo;
 * - animação por tempo (não por quadro): mesma velocidade em 60 Hz e 144 Hz;
 * - normal: cintilar + deriva lenta + estrela cadente de vez em quando;
 * - crepúsculo: estrelas concentradas no alto, sumindo perto do horizonte (onde o céu ainda tem luz);
 * - "reduzir movimento" (inclui Windows com efeitos de animação desligados): nada se desloca, as estrelas só cintilam.
 */
export function Starfield({ count = MAX_STARS }: { count?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useLayoutEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // densidade proporcional à área da tela (menos estrelas no celular)
    const area = window.innerWidth * window.innerHeight;
    const n = Math.max(80, Math.min(count, Math.round((count * area) / (1280 * 800))));
    sky ??= createSky();
    const stars = sky.slice(0, n);

    let w = 0, h = 0;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    let meteor: Meteor | null = null;
    let nextMeteor = performance.now() + 3000 + Math.random() * 5000;
    const spawnMeteor = () => {
      const speed = 700 + Math.random() * 400; // px/s
      const angle = (Math.PI / 180) * (150 + Math.random() * 20); // descendo para a esquerda
      meteor = { x: w * (0.4 + Math.random() * 0.6), y: h * Math.random() * 0.4, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: 0, ttl: 0.7 + Math.random() * 0.4 };
    };

    const draw = (t: number) => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = "#fff";
      for (const s of stars) {
        const a = s.base + s.amp * Math.sin(s.phase + t * s.freq * 2);
        ctx.globalAlpha = Math.max(0.03, Math.min(1, a)) * Math.max(0, 1 - s.y) ** 1.2; // somem perto do horizonte
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      if (meteor) {
        const m = meteor;
        const fade = Math.sin(Math.PI * Math.min(1, m.life / m.ttl)); // entra e sai suave
        const len = 0.12; // rastro = 120 ms de trajeto
        const grad = ctx.createLinearGradient(m.x, m.y, m.x - m.vx * len, m.y - m.vy * len);
        grad.addColorStop(0, `rgba(255,255,255,${0.9 * fade})`);
        grad.addColorStop(1, "rgba(240,180,138,0)");
        ctx.globalAlpha = 1;
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.6;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(m.x, m.y);
        ctx.lineTo(m.x - m.vx * len, m.y - m.vy * len);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    };

    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000); // aba em segundo plano não gera "salto"
      last = now;
      if (!reduce && w > 0) {
        for (const s of stars) {
          s.x -= (s.drift * dt) / w;
          if (s.x < -0.01) { s.x = 1.01; s.y = Math.random() ** 1.5; }
        }
        if (meteor) {
          meteor.x += meteor.vx * dt;
          meteor.y += meteor.vy * dt;
          meteor.life += dt;
          if (meteor.life > meteor.ttl) { meteor = null; nextMeteor = now + 6000 + Math.random() * 9000; }
        } else if (now > nextMeteor) spawnMeteor();
      }
      draw(now / 1000);
      raf = requestAnimationFrame(loop);
    };

    resize();
    draw(last / 1000); // já no primeiro quadro, para o céu não piscar na troca de página
    raf = requestAnimationFrame(loop);
    window.addEventListener("resize", resize);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", resize); };
  }, [count]);

  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 z-0 h-full w-full" />;
}
