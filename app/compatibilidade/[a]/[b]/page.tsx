import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import SiteShell, { PageContainer } from "@/components/layout/SiteShell";
import { ButtonLink } from "@/components/ui/Button";
import ShareButton from "@/components/share/ShareButton";
import { getCurrentUser } from "@/lib/auth";
import { SIGN_BY_SLUG } from "@/lib/mystic/signs";
import { compatibility } from "@/lib/mystic/compat";

type Params = { params: Promise<{ a: string; b: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { a, b } = await params;
  const sa = SIGN_BY_SLUG[a];
  const sb = SIGN_BY_SLUG[b];
  if (!sa || !sb) return {};
  const c = compatibility(a, b);
  return {
    title: `Compatibilidade ${sa.name} e ${sb.name}: ${c.score}% no amor`,
    description: `${sa.name} e ${sb.name} combinam? ${c.score}% de compatibilidade no amor, paixão, comunicação e amizade entre os dois signos.`,
    alternates: { canonical: `/compatibilidade/${a}/${b}` },
    openGraph: { images: [{ url: `/api/share/compat?a=${a}&b=${b}&format=feed&preview=1`, width: 1080, height: 1350 }] },
  };
}

const Row = ({ label, value }: { label: string; value: number }) => (
  <div className="grid grid-cols-[7.5rem_1fr_3rem] items-center gap-4">
    <dt className="text-zinc-300">{label}</dt>
    <dd className="h-1 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-zinc-200" style={{ width: `${value}%` }} /></dd>
    <dd className="text-right tabular-nums text-zinc-100">{value}%</dd>
  </div>
);

export default async function Page({ params }: Params) {
  const { a, b } = await params;
  const sa = SIGN_BY_SLUG[a];
  const sb = SIGN_BY_SLUG[b];
  if (!sa || !sb) notFound();
  const c = compatibility(a, b);
  const user = await getCurrentUser();
  return (
    <SiteShell>
      <PageContainer narrow>
        <nav className="mb-6 text-zinc-400"><Link href="/compatibilidade" className="underline underline-offset-4 hover:text-zinc-100">Testar outros signos</Link></nav>
        <header>
          <h1 className="text-5xl sm:text-6xl">{sa.name} e {sb.name}</h1>
          <p className="mt-6 flex flex-wrap items-baseline gap-x-4 gap-y-2"><span className="font-display text-8xl leading-none text-apricot">{c.score}%</span><span className="max-w-xs text-zinc-300">de afinidade no amor. {c.aspect.name}: {c.aspect.note}.</span></p>
          <div className="mt-6"><ShareButton kind="compat" params={{ a, b }} user={user} label="Postar este resultado" variant="primary" size="md" /></div>
        </header>
        <hr className="horizon-rule my-10" />
        <dl className="space-y-4">
          <Row label="Amor" value={c.breakdown.love} />
          <Row label="Paixão" value={c.breakdown.passion} />
          <Row label="Comunicação" value={c.breakdown.communication} />
          <Row label="Amizade" value={c.breakdown.friendship} />
        </dl>
        <div className="mt-12 grid gap-10 sm:grid-cols-2">
          {[sa, sb].map((s) => (
            <section key={s.slug}>
              <h2 className="mb-2 text-2xl"><Link href={`/signos/${s.slug}`} className="hover:text-apricot">{s.name} no amor</Link></h2>
              <p className="text-zinc-300">{s.love}</p>
              <p className="mt-3 text-sm text-zinc-400">Signo de {s.element.toLowerCase()}, {s.modality.toLowerCase()}, regido por {s.ruler}.</p>
            </section>
          ))}
        </div>
        <section className="mt-14">
          <hr className="horizon-rule mb-8" />
          <h2 className="text-3xl">A leitura completa do casal</h2>
          <p className="mt-2 max-w-md text-zinc-300">Onde vocês se fortalecem, onde costumam se estranhar e um conselho prático para a relação, escrito para {sa.name} e {sb.name}.</p>
          <div className="mt-6"><ButtonLink href={user ? `/app/compatibilidade?a=${a}&b=${b}` : `/cadastro?next=${encodeURIComponent(`/app/compatibilidade?a=${a}&b=${b}`)}`}>Ler a leitura completa</ButtonLink></div>
        </section>
      </PageContainer>
    </SiteShell>
  );
}
