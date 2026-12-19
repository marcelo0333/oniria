"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { CalendarHeart, CreditCard, Home, Moon, Orbit, WandSparkles, User, Hash, Sun, ShoppingBag, Gift, Megaphone, Ellipsis, X, ChartNoAxesColumn, Sparkles, Heart, HeartHandshake, Clover } from "lucide-react";
import { FORECAST_YEAR } from "@/lib/mystic/year";

type Item = { href: string; label: string; icon: typeof Home; exact?: boolean };

const ITEMS: Item[] = [
  { href: "/app", label: "Painel", icon: Home, exact: true },
  { href: "/app/sonhos", label: "Sonhos", icon: Moon },
  { href: "/app/seu-ano", label: `Seu ${FORECAST_YEAR}`, icon: Sparkles },
  { href: "/app/tarot-do-amor", label: "Tarot do amor", icon: Heart },
  { href: "/app/mapa-do-casal", label: "Mapa do casal", icon: HeartHandshake },
  { href: "/app/mapa-astral", label: "Mapa astral", icon: Orbit },
  { href: "/app/revolucao-solar", label: "Revolução Solar", icon: Sun },
  { href: "/app/tarot", label: "Tarot", icon: WandSparkles },
  { href: "/app/baralho-cigano", label: "Baralho cigano", icon: Clover },
  { href: "/app/compatibilidade", label: "Compatibilidade", icon: CalendarHeart },
  { href: "/app/numerologia", label: "Numerologia", icon: Hash },
  { href: "/app/consultas", label: "Consultas avulsas", icon: ShoppingBag },
  { href: "/app/indique", label: "Indique e ganhe", icon: Gift },
  { href: "/app/assinatura", label: "Assinatura", icon: CreditCard },
  { href: "/app/perfil", label: "Perfil", icon: User },
];

const ADMIN_ITEMS: Item[] = [
  { href: "/app/conteudo", label: "Conteúdo do dia", icon: Megaphone },
  { href: "/admin", label: "Painel admin", icon: ChartNoAxesColumn },
];

/** Atalhos fixos da barra inferior no celular; o resto fica em "Mais". */
const MOBILE_PRIMARY = ["/app", "/app/sonhos", "/app/tarot", "/app/mapa-astral"];

export default function AppNav({ variant, isAdmin = false }: { variant: "desktop" | "mobile"; isAdmin?: boolean }) {
  const pathname = usePathname();
  // guarda a rota em que "Mais" foi aberto: ao navegar, fecha sozinho
  const [moreAt, setMoreAt] = useState<string | null>(null);
  const more = moreAt === pathname;
  const setMore = (v: boolean | ((o: boolean) => boolean)) => setMoreAt((typeof v === "function" ? v(more) : v) ? pathname : null);

  const items = isAdmin ? [...ITEMS, ...ADMIN_ITEMS] : ITEMS;
  const active = (i: Item) => (i.exact ? pathname === i.href : pathname === i.href || pathname.startsWith(`${i.href}/`));

  if (variant === "desktop") {
    return (
      <nav aria-label="Aplicativo" className="hidden lg:flex lg:w-56 lg:shrink-0 flex-col gap-1">
        {items.map((i) => (
          <Link key={i.href} href={i.href} aria-current={active(i) ? "page" : undefined} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition ${active(i) ? "bg-white/[0.07] text-zinc-50 [&>svg]:text-apricot" : "text-zinc-400 hover:text-zinc-100"}`}>
            <i.icon className="h-4 w-4" /> {i.label}
          </Link>
        ))}
      </nav>
    );
  }

  const primary = MOBILE_PRIMARY.map((h) => items.find((i) => i.href === h)!);
  const rest = items.filter((i) => !MOBILE_PRIMARY.includes(i.href));
  const restActive = rest.some(active);
  const tab = "flex flex-1 flex-col items-center gap-0.5 rounded-lg py-1.5 text-[11px]";

  return (
    <div className="lg:hidden">
      {more && (
        <>
          <button type="button" aria-label="Fechar menu" onClick={() => setMore(false)} className="fixed inset-0 z-40 bg-black/60" />
          <nav id="app-mais" aria-label="Mais seções" className="fixed inset-x-0 bottom-0 z-50 rounded-t-2xl border-t border-white/10 bg-[#1a2042] px-4 pt-3 pb-[calc(env(safe-area-inset-bottom)+5rem)]">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-sm font-medium text-zinc-300">Mais</p>
              <button type="button" onClick={() => setMore(false)} aria-label="Fechar" className="grid h-8 w-8 place-items-center rounded-full text-zinc-400 hover:bg-white/10"><X className="h-4 w-4" /></button>
            </div>
            <ul className="grid grid-cols-3 gap-2">
              {rest.map((i) => (
                <li key={i.href}>
                  <Link href={i.href} aria-current={active(i) ? "page" : undefined} className={`flex flex-col items-center gap-1.5 rounded-xl border px-2 py-3 text-center text-xs ${active(i) ? "border-apricot/40 bg-white/[0.07] text-zinc-50" : "border-white/10 bg-white/[0.03] text-zinc-300"}`}>
                    <i.icon className="h-5 w-5" /> {i.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </>
      )}
      <nav aria-label="Aplicativo" className="fixed bottom-0 inset-x-0 z-50 border-t border-white/10 bg-[#11152d]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl">
        <ul className="flex px-2 py-1.5">
          {primary.map((i) => (
            <li key={i.href} className="flex flex-1">
              <Link href={i.href} aria-current={active(i) ? "page" : undefined} className={`${tab} ${active(i) ? "text-apricot" : "text-zinc-400"}`}>
                <i.icon className="h-5 w-5" /> {i.label}
              </Link>
            </li>
          ))}
          <li className="flex flex-1">
            <button type="button" onClick={() => setMore((v) => !v)} aria-expanded={more} aria-controls="app-mais" className={`${tab} ${more || restActive ? "text-apricot" : "text-zinc-400"}`}>
              <Ellipsis className="h-5 w-5" /> Mais
            </button>
          </li>
        </ul>
      </nav>
    </div>
  );
}
