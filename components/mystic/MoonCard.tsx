import type { MoonInfo } from "@/lib/mystic/astro";
import MoonPhaseArt from "./MoonPhaseArt";
import { moonMood } from "./moon-mood";

export default function MoonCard({ moon }: { moon: MoonInfo }) {
  return (
    <div className="flex items-center gap-5">
      <MoonPhaseArt phaseAngle={moon.phaseAngle} size={84} className="shrink-0" />
      <div>
        <p className="font-display text-xl text-zinc-50">{moon.phaseName} em {moon.signName}</p>
        <p className="text-zinc-400">{moonMood(moon.phaseName)}. {moon.illumination}% iluminada.</p>
      </div>
    </div>
  );
}
