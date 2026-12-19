"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";

/** Menu do cabeçalho em telas < md (onde a navegação principal fica escondida). */
export default function MobileMenu({ items, loggedIn }: { items: { href: string; label: string }[]; loggedIn: boolean }) {
  const pathname = usePathname();
  // guarda a rota em que o menu foi aberto: ao navegar, ele fecha sozinho
  const [openAt, setOpenAt] = useState<string | null>(null);
  const open = openAt === pathname;
  const setOpen = (v: boolean | ((o: boolean) => boolean)) => setOpenAt((typeof v === "function" ? v(open) : v) ? pathname : null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpenAt(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="md:hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="menu-movel"
        aria-label={open ? "Fechar menu" : "Abrir menu"}
        className="grid h-9 w-9 place-items-center rounded-full text-zinc-300 hover:bg-white/10 hover:text-white"
      >
        {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </button>
      {open && (
        <nav id="menu-movel" aria-label="Principal" className="absolute inset-x-0 top-14 border-b border-white/10 bg-[#11152d] shadow-2xl shadow-black/60">
          <ul className="mx-auto max-w-6xl px-4 py-2">
            {items.map((i) => (
              <li key={i.href}>
                <Link href={i.href} aria-current={pathname.startsWith(i.href) ? "page" : undefined} className="block rounded-lg px-3 py-3 text-zinc-200 hover:bg-white/5 aria-[current=page]:text-apricot">
                  {i.label}
                </Link>
              </li>
            ))}
            <li className="mt-1 border-t border-white/10 pt-1">
              {loggedIn
                ? <Link href="/app" className="block rounded-lg px-3 py-3 font-medium text-apricot hover:bg-white/5">Meu painel</Link>
                : <Link href="/entrar" className="block rounded-lg px-3 py-3 font-medium text-apricot hover:bg-white/5">Entrar</Link>}
            </li>
          </ul>
        </nav>
      )}
    </div>
  );
}
