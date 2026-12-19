"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

const ITEMS = [
  { href: "/admin", label: "Visão geral", exact: true },
  { href: "/admin/financeiro", label: "Financeiro" },
  { href: "/admin/usuarios", label: "Usuários" },
  { href: "/admin/uso", label: "Uso" },
  { href: "/admin/ia", label: "Custos de IA" },
  { href: "/admin/compartilhamentos", label: "Compartilhamentos" },
  { href: "/admin/custos", label: "Custos fixos" },
  { href: "/admin/premissas", label: "Premissas" },
];

/** Abas do painel; mantém o período escolhido ao trocar de aba. */
export default function AdminNav() {
  const pathname = usePathname();
  const p = useSearchParams().get("p");
  const q = p ? `?p=${p}` : "";
  return (
    <nav aria-label="Painel admin" className="-mb-px flex gap-1 overflow-x-auto">
      {ITEMS.map((i) => {
        const active = i.exact ? pathname === i.href : pathname.startsWith(i.href);
        return (
          <Link key={i.href} href={`${i.href}${q}`} aria-current={active ? "page" : undefined}
            className={`whitespace-nowrap border-b-2 px-3 py-3 text-sm transition ${active ? "border-apricot text-zinc-50" : "border-transparent text-zinc-400 hover:text-zinc-100"}`}>
            {i.label}
          </Link>
        );
      })}
    </nav>
  );
}
