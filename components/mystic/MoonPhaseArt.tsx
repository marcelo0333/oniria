/**
 * Lua desenhada em SVG com a fase real (ângulo de fase 0 = nova, 180 = cheia),
 * vista do hemisfério sul (Brasil): a crescente aparece iluminada à esquerda.
 */
export default function MoonPhaseArt({ phaseAngle, size = 120, className = "" }: { phaseAngle: number; size?: number; className?: string }) {
  const r = 46;
  const c = 50;
  const a = ((phaseAngle % 360) + 360) % 360;
  const rx = Math.abs(Math.cos((a * Math.PI) / 180)) * r;
  const waxing = a < 180;
  const gibbous = a > 90 && a < 270;
  // hemisfério norte: crescente iluminada à direita; espelhamos no fim
  const lit = waxing
    ? `M${c} ${c - r}A${r} ${r} 0 0 1 ${c} ${c + r}A${rx} ${r} 0 0 ${gibbous ? 1 : 0} ${c} ${c - r}Z`
    : `M${c} ${c - r}A${r} ${r} 0 0 0 ${c} ${c + r}A${rx} ${r} 0 0 ${gibbous ? 0 : 1} ${c} ${c - r}Z`;
  const id = `moon-${Math.round(a)}`;

  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className={className} aria-hidden>
      <defs>
        <radialGradient id={`${id}-lit`} cx="0.4" cy="0.38" r="0.7">
          <stop offset="0" stopColor="#fffbeb" /><stop offset="0.6" stopColor="#e9e3f7" /><stop offset="1" stopColor="#c9c1d8" />
        </radialGradient>
        <radialGradient id={`${id}-glow`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0.75" stopColor="#f0b48a" stopOpacity="0.22" /><stop offset="1" stopColor="#f0b48a" stopOpacity="0" />
        </radialGradient>
        <clipPath id={`${id}-clip`}><path d={lit} transform="translate(100 0) scale(-1 1)" /></clipPath>
      </defs>
      <circle cx={c} cy={c} r="50" fill={`url(#${id}-glow)`} opacity={0.35 + (1 - Math.abs(180 - a) / 180) * 0.65} />
      <circle cx={c} cy={c} r={r} fill="#1e2448" stroke="#3d4573" strokeWidth="0.6" />
      {/* luz cinérea + crateras sutis no lado escuro */}
      <g fill="#252c55" opacity="0.8"><circle cx="36" cy="38" r="7" /><circle cx="62" cy="30" r="4" /><circle cx="58" cy="62" r="9" /><circle cx="34" cy="66" r="4" /></g>
      <path d={lit} transform="translate(100 0) scale(-1 1)" fill={`url(#${id}-lit)`} />
      <g clipPath={`url(#${id}-clip)`} fill="#a99ccb" opacity="0.45">
        <circle cx="36" cy="38" r="7" /><circle cx="62" cy="30" r="4" /><circle cx="58" cy="62" r="9" /><circle cx="34" cy="66" r="4" /><circle cx="70" cy="48" r="3" /><circle cx="46" cy="54" r="2.5" />
      </g>
    </svg>
  );
}
