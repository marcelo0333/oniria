import Link from "next/link";
import Logo from "./Logo";
import { DISCLAIMER } from "@/lib/constants";
import { getSession } from "@/lib/session";

/** `bottomNav`: reserva espaço para a barra de navegação fixa do app no celular. */
export default async function Footer({ bottomNav = false }: { bottomNav?: boolean }) {
  const user = await getSession(); // só valida o JWT (sem consulta ao banco)
  return (
    <footer className={`relative z-10 mt-24 border-t border-white/10 bg-[#11152d]/80 ${bottomNav ? "pb-16 lg:pb-0" : ""}`}>
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4 text-sm">
        <div>
          <Logo />
          <p className="mt-3 text-zinc-400">Seus sonhos, seus astros, seu destino.</p>
        </div>
        <div>
          <p className="mb-3 font-display text-zinc-100">Explorar</p>
          <ul className="space-y-2 text-zinc-400">
            <li><Link className="hover:text-zinc-50" href="/signos">Signos e horóscopo</Link></li>
            <li><Link className="hover:text-zinc-50" href="/lua">Fases da Lua</Link></li>
            <li><Link className="hover:text-zinc-50" href="/simbolos">Significado dos sonhos</Link></li>
            <li><Link className="hover:text-zinc-50" href="/compatibilidade">Compatibilidade de signos</Link></li>
            <li><Link className="hover:text-zinc-50" href="/mapa-do-casal">Mapa do casal</Link></li>
            <li><Link className="hover:text-zinc-50" href="/tarot-sim-ou-nao">Tarot sim ou não</Link></li>
            <li><Link className="hover:text-zinc-50" href="/baralho-cigano">Baralho cigano</Link></li>
            <li><Link className="hover:text-zinc-50" href="/consultas">Consultas avulsas</Link></li>
            <li><Link className="hover:text-zinc-50" href="/precos">Planos e preços</Link></li>
          </ul>
        </div>
        <div>
          <p className="mb-3 font-display text-zinc-100">Conta</p>
          <ul className="space-y-2 text-zinc-400">
            {user ? (
              <>
                <li><Link className="hover:text-zinc-50" href="/app">Meu painel</Link></li>
                <li><Link className="hover:text-zinc-50" href="/app/assinatura">Assinatura</Link></li>
              </>
            ) : (
              <>
                <li><Link className="hover:text-zinc-50" href="/entrar">Entrar</Link></li>
                <li><Link className="hover:text-zinc-50" href="/cadastro">Criar conta grátis</Link></li>
              </>
            )}
            <li><Link className="hover:text-zinc-50" href="/contato">Suporte</Link></li>
          </ul>
        </div>
        <div>
          <p className="mb-3 font-display text-zinc-100">Legal</p>
          <ul className="space-y-2 text-zinc-400">
            <li><Link className="hover:text-zinc-50" href="/termos">Termos de Uso</Link></li>
            <li><Link className="hover:text-zinc-50" href="/privacidade">Política de Privacidade</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/5 px-4 py-6 text-center text-xs text-zinc-400">
        <p>{DISCLAIMER}</p>
        <p className="mt-2">© {new Date().getFullYear()} Oniria. Todos os direitos reservados.</p>
      </div>
    </footer>
  );
}
