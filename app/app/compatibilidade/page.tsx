import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { findReading } from "@/lib/services/reading-queries";
import type { CompatOutput } from "@/lib/services/readings";
import { usageSummary } from "@/lib/usage";
import { isPaid } from "@/lib/plans";
import { SIGNS, SIGN_BY_SLUG } from "@/lib/mystic/signs";
import { compatibility } from "@/lib/mystic/compat";
import Button from "@/components/ui/Button";
import UsageMeter from "@/components/app/UsageMeter";
import { CompatReadingButton } from "@/components/app/ReadingForms";
import Paywall from "@/components/sections/Paywall";
import ShareButton from "@/components/share/ShareButton";

export const metadata: Metadata = { title: "Compatibilidade de signos" };

const T = (g: string) => g + "︎";

const Bar = ({ label, value }: { label: string; value: number }) => (
  <div>
    <div className="mb-1.5 flex justify-between"><span className="text-zinc-200">{label}</span><span className="font-display text-zinc-50">{value}%</span></div>
    <div className="h-1 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-zinc-200" style={{ width: `${value}%` }} /></div>
  </div>
);

export default async function Page({ searchParams }: { searchParams: Promise<{ a?: string; b?: string; r?: string }> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const reading = sp.r ? await findReading(user.id, "COMPATIBILITY", sp.r) : null;
  const out = reading?.output as unknown as CompatOutput | undefined;
  const a = SIGN_BY_SLUG[out?.compat.a ?? sp.a ?? ""] ?? SIGN_BY_SLUG[user.sunSign ?? ""];
  const b = SIGN_BY_SLUG[out?.compat.b ?? sp.b ?? ""];
  // pontuação calculada (sem IA): prévia gratuita
  const preview = a && b ? compatibility(a.slug, b.slug) : null;
  const quota = (await usageSummary(user)).find((u) => u.kind === "COMPATIBILITY")!;

  return (
    <div className="space-y-12">
      <header className="max-w-2xl">
        <h1 className="text-4xl sm:text-5xl">Compatibilidade</h1>
        <p className="mt-3 text-lg text-zinc-300">Escolha dois signos e veja como as energias deles se encontram no amor, na amizade, na conversa e no desejo.</p>
      </header>

      <form className="grid max-w-3xl gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <label className="text-zinc-200">Primeiro signo<select name="a" defaultValue={a?.slug ?? "aries"} className="field mt-1.5">{SIGNS.map((s) => <option key={s.slug} value={s.slug}>{s.name}</option>)}</select></label>
        <label className="text-zinc-200">Segundo signo<select name="b" defaultValue={b?.slug ?? "libra"} className="field mt-1.5">{SIGNS.map((s) => <option key={s.slug} value={s.slug}>{s.name}</option>)}</select></label>
        <Button type="submit">Comparar</Button>
      </form>

      {preview && a && b && (
        <div className="space-y-12">
          <section className="grid items-center gap-10 md:grid-cols-[1fr_1fr]">
            <div>
              <p className="font-display text-5xl text-apricot" aria-hidden>{T(a.glyph)} <span className="text-zinc-500">e</span> {T(b.glyph)}</p>
              <h2 className="mt-3 text-4xl">{a.name} e {b.name}</h2>
              <p className="mt-2 font-display text-7xl text-zinc-50">{preview.score}%</p>
              <p className="mt-2 max-w-md text-zinc-300">{preview.aspect.name}: {preview.aspect.note}</p>
              <div className="mt-5"><ShareButton kind="compat" params={{ a: a.slug, b: b.slug }} user={user} label="Postar nosso resultado" /></div>
            </div>
            <div className="space-y-5">
              <Bar label="Amor" value={preview.breakdown.love} />
              <Bar label="Amizade" value={preview.breakdown.friendship} />
              <Bar label="Comunicação" value={preview.breakdown.communication} />
              <Bar label="Paixão" value={preview.breakdown.passion} />
            </div>
          </section>

          {out ? (
            <article className="space-y-10">
              <section className="max-w-2xl">
                <hr className="horizon-rule mb-8" />
                <h2 className="mb-3 text-3xl">A dinâmica do casal</h2>
                <p className="text-xl leading-relaxed text-zinc-50">{out.reading.summary}</p>
              </section>
              <div className="grid max-w-4xl gap-10 sm:grid-cols-2">
                <section><h3 className="mb-2 text-2xl">O que une</h3><p className="leading-relaxed text-zinc-300">{out.reading.strengths}</p></section>
                <section><h3 className="mb-2 text-2xl">Onde pode atritar</h3><p className="leading-relaxed text-zinc-300">{out.reading.challenges}</p></section>
              </div>
              <p className="max-w-2xl leading-relaxed text-zinc-300"><span className="font-display text-apricot">Conselho:</span> {out.reading.advice}</p>
            </article>
          ) : quota.available > 0 ? (
            <div className="max-w-md space-y-4">
              {isPaid(user) && <UsageMeter label={quota.label} used={quota.used} limit={quota.limit} credits={quota.credits} period={quota.period} />}
              <CompatReadingButton a={a.slug} b={b.slug} />
            </div>
          ) : (
            <div className="max-w-2xl">
              <Paywall
                user={user}
                kind="COMPATIBILITY"
                next={`/app/compatibilidade?a=${a.slug}&b=${b.slug}`}
                title={`A leitura completa de ${a.name} e ${b.name}`}
                subtitle="A dinâmica do casal, o que une, onde pode atritar e um conselho prático para a relação."
                preview={<div className="space-y-4"><p className="font-display text-zinc-100">A dinâmica do casal</p><p className="text-zinc-300">Quando {a.name} encontra {b.name}, a relação ganha uma energia de…</p><div className="space-y-2">{[1, 2, 3].map((i) => <div key={i} className="h-3 rounded bg-zinc-500/40" style={{ width: `${95 - i * 9}%` }} />)}</div></div>}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
