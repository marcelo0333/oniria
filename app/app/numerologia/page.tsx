import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { findReading } from "@/lib/services/reading-queries";
import type { NumerologyOutput } from "@/lib/services/readings";
import { usageSummary } from "@/lib/usage";
import { isPaid } from "@/lib/plans";
import { numerology, NUMBER_MEANING, type NumerologyProfile } from "@/lib/mystic/numerology";
import Button from "@/components/ui/Button";
import UsageMeter from "@/components/app/UsageMeter";
import { NumerologyReadingButton } from "@/components/app/ReadingForms";
import Paywall from "@/components/sections/Paywall";
import ShareButton from "@/components/share/ShareButton";

export const metadata: Metadata = { title: "Numerologia" };

const ITEMS: { key: keyof NumerologyProfile; label: string; hint: string; text: "lifePath" | "expression" | "soul" | "personality" | "year" }[] = [
  { key: "lifePath", label: "Caminho de vida", hint: "da data de nascimento", text: "lifePath" },
  { key: "expression", label: "Expressão", hint: "de todas as letras do nome", text: "expression" },
  { key: "soul", label: "Alma", hint: "das vogais do nome", text: "soul" },
  { key: "personality", label: "Personalidade", hint: "das consoantes do nome", text: "personality" },
  { key: "personalYear", label: "Ano pessoal", hint: "do aniversário deste ano", text: "year" },
];

export default async function Page({ searchParams }: { searchParams: Promise<{ r?: string; nome?: string; data?: string }> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const reading = sp.r ? await findReading(user.id, "NUMEROLOGY", sp.r) : null;
  const out = reading?.output as unknown as NumerologyOutput | undefined;
  const input = out ? (reading!.input as { fullName: string; birthDate: string }) : null;
  const name = (input?.fullName ?? sp.nome ?? "").trim().slice(0, 120);
  const date = input?.birthDate ?? sp.data ?? "";
  const valid = name.length >= 3 && /^\d{4}-\d{2}-\d{2}$/.test(date);
  // números calculados (sem IA): prévia gratuita
  const profile = out?.profile ?? (valid ? numerology(name, date) : null);
  const quota = (await usageSummary(user)).find((u) => u.kind === "NUMEROLOGY")!;

  return (
    <div className="space-y-12">
      <header className="max-w-2xl">
        <h1 className="text-5xl">Numerologia</h1>
        <p className="mt-3 text-lg text-zinc-300">Os números escondidos no seu nome de nascimento e na sua data, pelo sistema pitagórico.</p>
      </header>

      <form className="grid max-w-3xl gap-4 sm:grid-cols-[2fr_1fr_auto] sm:items-end">
        <label className="text-zinc-200">Nome completo de nascimento<input name="nome" defaultValue={name || user.fullName || user.name} maxLength={120} required className="field mt-1.5" /></label>
        <label className="text-zinc-200">Data de nascimento<input name="data" type="date" defaultValue={date || user.birthDate || ""} required className="field mt-1.5" /></label>
        <Button type="submit">Calcular</Button>
      </form>

      {profile && (
        <div className="space-y-10">
          {out && reading && (
            <section className="max-w-2xl">
              <p className="text-xl leading-relaxed text-zinc-50">{out.reading.summary}</p>
              <div className="mt-5"><ShareButton kind="numerology" params={{ id: reading.id }} user={user} label="Postar meu número" /></div>
            </section>
          )}
          <ul className="max-w-4xl divide-y divide-white/[0.08] border-y border-white/[0.08]">
            {ITEMS.map((it) => (
              <li key={it.key} className="grid gap-x-8 gap-y-2 py-6 sm:grid-cols-[5rem_14rem_1fr]">
                <p className="font-display text-6xl leading-none text-apricot">{profile[it.key]}</p>
                <p>
                  <span className="font-display text-2xl text-zinc-50">{it.label}</span>
                  <span className="block text-sm text-zinc-400">{it.hint}</span>
                  <span className="mt-1 block italic text-zinc-300">{NUMBER_MEANING[profile[it.key]]}</span>
                </p>
                {out && <p className="leading-relaxed text-zinc-300">{out.reading[it.text]}</p>}
              </li>
            ))}
          </ul>
          {!out && (quota.available > 0 ? (
            <div className="max-w-md space-y-4">
              {isPaid(user) && <UsageMeter label={quota.label} used={quota.used} limit={quota.limit} credits={quota.credits} period={quota.period} />}
              <NumerologyReadingButton name={name} date={date} />
            </div>
          ) : (
            <div className="max-w-2xl">
              <Paywall
                user={user}
                kind="NUMEROLOGY"
                next={`/app/numerologia?nome=${encodeURIComponent(name)}&data=${date}`}
                title="O que os seus números dizem"
                subtitle="A leitura de cada número: talentos, desejos da alma, como os outros te veem e o tema do seu ano."
                preview={<div className="space-y-4">{ITEMS.slice(0, 3).map((it) => <div key={it.key}><p className="font-display text-zinc-100">{it.label} {profile[it.key]}</p><div className="mt-2 space-y-2">{[1, 2].map((i) => <div key={i} className="h-3 rounded bg-zinc-500/40" style={{ width: `${90 - i * 12}%` }} />)}</div></div>)}</div>}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
