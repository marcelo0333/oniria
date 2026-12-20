import Link from "next/link";
import { getSession } from "@/lib/session";
import UserComponent from "./auth/UserComponent";
import { ButtonLink } from "./Button";
import MobileMenu from "./MobileMenu";
import Logo from "./Logo";

const NAV = [
  { href: "/signos", label: "Signos" },
  { href: "/lua", label: "Lua" },
  { href: "/simbolos", label: "Símbolos de sonhos" },
  { href: "/consultas", label: "Consultas" },
  { href: "/precos", label: "Planos" },
];

export default async function Header() {
  const user = await getSession(); // só valida o JWT (sem consulta ao banco)
  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-white/[0.08] bg-[#11152d]/75 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4">
        <Link href="/" aria-label="Oniria, página inicial"><Logo /></Link>
        <nav aria-label="Principal" className="hidden md:flex items-center gap-6 text-sm text-zinc-400">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="transition-colors hover:text-zinc-50">{n.label}</Link>
          ))}
        </nav>
        <div className="flex items-center gap-1 sm:gap-2">
          {user ? (
            <>
              {/* wrapper: o `hidden` direto no ButtonLink perdia para o inline-flex do próprio botão */}
              <span className="hidden md:block"><ButtonLink href="/app" size="sm" variant="outline">Meu painel</ButtonLink></span>
              <UserComponent user={{ name: user.name, email: user.email }} />
            </>
          ) : (
            <>
              <Link href="/entrar" className="hidden px-3 py-1.5 text-sm text-zinc-300 hover:text-white sm:block">Entrar</Link>
              <ButtonLink href="/descobrir" size="sm">Começar grátis</ButtonLink>
            </>
          )}
          <MobileMenu items={NAV} loggedIn={!!user} />
        </div>
      </div>
    </header>
  );
}
