"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

/** Quanto a página atual leva para se apagar antes de a nova ser pedida (o mesmo tempo de `data-leaving` no CSS). */
const FADE_OUT_MS = 280;
/** Se a página nova não chegar (a rede caiu), a atual volta a aparecer depois disto. */
const GIVE_UP_MS = 6000;

/** O endereço interno para onde o clique leva, ou null se o navegador deve cuidar dele sozinho. */
function pageBehind(event: MouseEvent): string | null {
  const link = (event.target as Element | null)?.closest?.("a");
  const opensElsewhere = event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
  if (!link?.href || link.target || link.hasAttribute("download") || opensElsewhere || event.defaultPrevented) return null;

  const url = new URL(link.href);
  const samePage = url.pathname === location.pathname && url.search === location.search;
  if (url.origin !== location.origin || url.pathname.startsWith("/api/") || samePage) return null;
  return url.pathname + url.search + url.hash;
}

/**
 * Suaviza a troca de página no site inteiro. Não desenha nada: marca o <html>, e o CSS
 * ("Troca de página", em globals.css) faz o conteúdo (.page-arrive) se apagar e clarear.
 *
 * - toque num link → `data-leaving`: a página atual se apaga, e só então a nova é aberta
 *   (as páginas já vêm pré-carregadas: sem essa espera, a antiga sumia de estalo);
 * - página nova na tela → `data-soft`: ela clareia.
 */
export default function SoftNavigation() {
  const router = useRouter();
  const address = `${usePathname()}?${useSearchParams()}`;
  const previous = useRef(address);

  useLayoutEffect(() => {
    if (previous.current === address) return;
    previous.current = address;
    const html = document.documentElement;
    html.dataset.soft = "";
    delete html.dataset.leaving;
  }, [address]);

  useEffect(() => {
    const html = document.documentElement;
    let opening: ReturnType<typeof setTimeout>;
    let givingUp: ReturnType<typeof setTimeout>;

    function onClick(event: MouseEvent) {
      const page = pageBehind(event);
      if (!page || !document.querySelector(".page-arrive")) return; // o painel admin troca direto

      event.preventDefault(); // o <Link> vê que o clique já tem dono e não navega por conta própria
      html.dataset.leaving = "";
      clearTimeout(opening);
      clearTimeout(givingUp);
      opening = setTimeout(() => router.push(page), FADE_OUT_MS);
      givingUp = setTimeout(() => delete html.dataset.leaving, GIVE_UP_MS);
    }

    // captura: chega antes do <Link>
    window.addEventListener("click", onClick, { capture: true });
    return () => {
      clearTimeout(opening);
      clearTimeout(givingUp);
      window.removeEventListener("click", onClick, { capture: true });
    };
  }, [router]);

  return null;
}
