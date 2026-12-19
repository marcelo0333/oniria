import type { Metadata } from "next";
import { redirect } from "next/navigation";
import SiteShell, { PageContainer } from "@/components/layout/SiteShell";
import { SIGNS, SIGN_BY_SLUG } from "@/lib/mystic/signs";

export const metadata: Metadata = {
  title: "Compatibilidade de signos: teste grátis",
  description: "Descubra a compatibilidade amorosa entre dois signos: amor, paixão, comunicação e amizade. Teste grátis e compartilhe o resultado.",
  alternates: { canonical: "/compatibilidade" },
};

const selectCls = "field mt-1.5";

export default async function Page({ searchParams }: { searchParams: Promise<{ a?: string; b?: string }> }) {
  const { a, b } = await searchParams;
  if (a && b && SIGN_BY_SLUG[a] && SIGN_BY_SLUG[b]) redirect(`/compatibilidade/${a}/${b}`);
  return (
    <SiteShell>
      <PageContainer narrow>
        <header className="mb-10">
          <h1 className="text-5xl sm:text-6xl">Vocês combinam?</h1>
          <p className="mt-4 max-w-lg text-lg text-zinc-300">Escolha os dois signos e veja a química entre eles no amor, na paixão, na conversa e na amizade.</p>
        </header>
        <form className="surface grid gap-4 rounded-2xl p-6 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <label className="text-zinc-200">Seu signo<select name="a" defaultValue="leao" className={selectCls}>{SIGNS.map((s) => <option key={s.slug} value={s.slug}>{s.name}</option>)}</select></label>
          <label className="text-zinc-200">O signo da outra pessoa<select name="b" defaultValue="sagitario" className={selectCls}>{SIGNS.map((s) => <option key={s.slug} value={s.slug}>{s.name}</option>)}</select></label>
          <button className="rounded-full bg-apricot px-6 py-3 font-medium text-[#1a2042] hover:bg-[#f5c39f]">Ver a combinação</button>
        </form>
      </PageContainer>
    </SiteShell>
  );
}
