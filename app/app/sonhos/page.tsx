import type { Metadata } from "next";
import Link from "next/link";
import { Heart, Lock } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatDateBR } from "@/lib/dates";
import { emotionLabel, typeLabel } from "@/lib/constants";
import Button, { ButtonLink } from "@/components/ui/Button";

export const metadata: Metadata = { title: "Diário de sonhos" };

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string; fav?: string }> }) {
  const user = await requireUser();
  const { q, fav } = await searchParams;
  const term = q?.trim().slice(0, 80);
  const dreams = await prisma.dream.findMany({
    where: {
      userId: user.id,
      ...(fav === "1" ? { isFavorite: true } : {}),
      ...(term ? { OR: [{ title: { contains: term, mode: "insensitive" } }, { description: { contains: term, mode: "insensitive" } }, { keySymbolism: { contains: term, mode: "insensitive" } }] } : {}),
    },
    orderBy: { createdAt: "desc" },
    take: 100,
    select: { id: true, title: true, description: true, createdAt: true, type: true, emotion: true, moonPhase: true, isFavorite: true, interpretation: true },
  });

  return (
    <div className="space-y-10">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-5xl">Diário de sonhos</h1>
          <p className="mt-2 text-zinc-400">{dreams.length > 0 && !term && fav !== "1" ? `${dreams.length} sonho(s) guardado(s).` : "Tudo o que você sonhou, num lugar só."}</p>
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <Link href="/app/sonhos/relatorio" className="text-zinc-200 underline decoration-zinc-500 underline-offset-4 hover:decoration-apricot">Relatório do mês</Link>
          <ButtonLink href="/app/sonhos/novo">Contar um sonho</ButtonLink>
        </div>
      </header>

      <form className="flex max-w-3xl flex-wrap items-center gap-3" role="search">
        <input name="q" defaultValue={term} placeholder="Buscar por título, símbolo ou palavra" aria-label="Buscar sonhos" className="field min-w-0 flex-1" />
        <label className="flex items-center gap-2 text-zinc-300"><input type="checkbox" name="fav" value="1" defaultChecked={fav === "1"} className="accent-[#f0b48a]" /> Só favoritos</label>
        <Button type="submit" variant="outline">Buscar</Button>
      </form>

      {dreams.length === 0 ? (
        <p className="text-zinc-300">
          {term || fav ? "Nenhum sonho com esse filtro. Tente outra palavra." : <>Você ainda não contou nenhum sonho. <Link href="/app/sonhos/novo" className="text-apricot underline underline-offset-4">Conte o de ontem à noite</Link> enquanto ainda lembra.</>}
        </p>
      ) : (
        <ul className="divide-y divide-white/[0.08] border-y border-white/[0.08]">
          {dreams.map((d) => (
            <li key={d.id}>
              <Link href={`/app/sonhos/${d.id}`} className="group block py-5">
                <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                  <h2 className="flex items-center gap-2 text-2xl group-hover:text-apricot">
                    {d.title}
                    {d.isFavorite && <Heart className="h-4 w-4 shrink-0 fill-current text-apricot" aria-label="Favorito" />}
                  </h2>
                  <span className="text-sm text-zinc-400">{formatDateBR(d.createdAt, { dateStyle: "long" })}</span>
                </div>
                <p className="mt-1 line-clamp-2 max-w-3xl text-zinc-300">{d.description}</p>
                <p className="mt-2 flex items-center gap-1.5 text-sm text-zinc-400">
                  {!d.interpretation && <><Lock className="h-3.5 w-3.5 text-apricot" aria-hidden /><span className="text-apricot">Aguardando interpretação.</span></>}
                  Sonho {typeLabel(d.type).toLowerCase()}, com sensação de {emotionLabel(d.emotion).toLowerCase()}{d.moonPhase ? `, sob a ${d.moonPhase}` : ""}.
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
