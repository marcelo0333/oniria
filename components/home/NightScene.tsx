import MoonPhaseArt from "@/components/mystic/MoonPhaseArt";

/** O rastro de luz da Lua na água: traços horizontais que se abrem e apagam em direção à margem. */
const REFLECTION = Array.from({ length: 13 }, (_, i) => ({
  y: 200 + i * 7.5,
  halfWidth: 7 + i * 2.6 + (i % 3) * 3.5,
  opacity: 0.8 - i * 0.055,
  warm: i % 2 === 0,
}));

/** Marolas soltas pelo mar, para a água não parecer uma faixa lisa. */
const RIPPLES = [
  [58, 214, 26], [300, 222, 34], [110, 240, 40], [262, 252, 30], [40, 266, 30], [330, 274, 38],
];

/**
 * A cena da abertura: a Lua desta noite, com a fase real, nascendo sobre o mar.
 * A Lua é o desenho de sempre (MoonPhaseArt); o SVG por cima desenha os morros, o mar e o reflexo.
 */
export default function NightScene({ phaseAngle, className = "" }: { phaseAngle: number; className?: string }) {
  return (
    <div className={`relative mx-auto aspect-[4/3] w-full max-w-md ${className}`} aria-hidden>
      <MoonPhaseArt phaseAngle={phaseAngle} size={200} className="absolute top-[3%] left-1/2 h-auto w-[44%] -translate-x-1/2" />

      <svg viewBox="0 0 400 300" className="absolute inset-0 h-full w-full">
        <defs>
          <linearGradient id="scene-sea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#363259" />
            <stop offset="0.35" stopColor="#222850" />
            <stop offset="1" stopColor="#1a2042" />
          </linearGradient>
          {/* apaga as bordas da cena, para ela se misturar ao céu da página em vez de virar um retângulo */}
          <radialGradient id="scene-fade" cx="0.5" cy="0.5" r="0.62">
            <stop offset="0.62" stopColor="white" />
            <stop offset="1" stopColor="black" />
          </radialGradient>
          <mask id="scene-mask">
            <rect width="400" height="300" fill="url(#scene-fade)" />
          </mask>
        </defs>

        <g mask="url(#scene-mask)">
          {/* morros ao longe: o de trás mais claro, quase da cor do céu */}
          <path d="M0 196C40 176 74 170 112 182C134 188 150 192 166 196Z" fill="#2c2c55" />
          <path d="M238 196C262 186 290 172 330 174C360 176 384 184 400 190V196Z" fill="#2c2c55" />
          <path d="M0 196C26 186 52 184 84 190C100 193 112 195 124 196Z" fill="#212447" />
          <path d="M300 196C326 188 356 186 400 192V196Z" fill="#212447" />

          <rect y="195" width="400" height="105" fill="url(#scene-sea)" />
          <path d="M0 195.5H400" stroke="#f0b48a" strokeOpacity="0.35" strokeWidth="1" />

          <g strokeLinecap="round" strokeWidth="2.2">
            {REFLECTION.map((line) => (
              <path
                key={line.y}
                d={`M${200 - line.halfWidth} ${line.y}H${200 + line.halfWidth}`}
                stroke={line.warm ? "#f0b48a" : "#ece8f2"}
                strokeOpacity={line.opacity}
                strokeDasharray={line.y > 230 ? "10 6" : undefined}
              />
            ))}
          </g>
          <g stroke="#ece8f2" strokeOpacity="0.12" strokeLinecap="round" strokeWidth="1.4">
            {RIPPLES.map(([x, y, width]) => <path key={`${x}-${y}`} d={`M${x} ${y}h${width}`} />)}
          </g>
        </g>
      </svg>
    </div>
  );
}
