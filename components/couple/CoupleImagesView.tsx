import { signedImageUrl } from "@/lib/image-url";
import type { CoupleImages } from "@/lib/services/couple";

/** As duas ilustrações do casal, com a legenda que explica os símbolos. */
export default function CoupleImagesView({ images }: { images: CoupleImages }) {
  const items = [
    { title: "O futuro de vocês", prompt: images.futurePrompt, caption: images.futureCaption },
    { title: "O filho que o céu de vocês imagina", prompt: images.childPrompt, caption: images.childCaption },
  ];
  return (
    <div className="grid gap-10 md:grid-cols-2">
      {items.map((item) => (
        <figure key={item.title}>
          {/* eslint-disable-next-line @next/next/no-img-element -- imagem gerada sob demanda pelo proxy assinado */}
          <img src={signedImageUrl(item.prompt, "illustration")} alt={`Ilustração: ${item.caption}`} className="aspect-square w-full rounded-2xl bg-[#232a52] object-cover" loading="lazy" />
          <figcaption className="mt-4">
            <p className="font-display text-xl text-zinc-50">{item.title}</p>
            <p className="mt-1 text-zinc-400">{item.caption}</p>
          </figcaption>
        </figure>
      ))}
    </div>
  );
}
