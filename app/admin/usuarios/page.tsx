import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getSettings } from "@/lib/admin/settings";
import { revenueByUser, usdToCents } from "@/lib/admin/metrics";
import { statusLabel } from "@/lib/admin/format";
import { PageHead, Panel, brl, int } from "@/components/admin/ui";

export const metadata = { title: "Usuários" };

const PAGE = 50;

const FILTERS = {
  todos: { label: "Todos", where: {} },
  pagantes: { label: "Pagantes", where: { plan: "MISTICO", subscriptionStatus: "active" } },
  teste: { label: "Em teste", where: { plan: "MISTICO", subscriptionStatus: "trialing" } },
  pendente: { label: "Pagamento pendente", where: { subscriptionStatus: "past_due" } },
  cancelados: { label: "Cancelaram", where: { canceledAt: { not: null }, plan: "FREE" } },
  gratis: { label: "Grátis", where: { plan: "FREE" } },
} satisfies Record<string, { label: string; where: Prisma.UserWhereInput }>;
type FilterKey = keyof typeof FILTERS;

const SORTS = { recentes: { label: "Cadastro mais recente", orderBy: { createdAt: "desc" } }, ativos: { label: "Acesso mais recente", orderBy: { lastSeenAt: { sort: "desc", nulls: "last" } } } } satisfies Record<string, { label: string; orderBy: Prisma.UserOrderByWithRelationInput }>;
type SortKey = keyof typeof SORTS;

const when = (d: Date | null) => (d ? d.toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", year: "2-digit" }) : "—");

export default async function Usuarios({ searchParams }: { searchParams: Promise<{ q?: string; plano?: string; ordem?: string; pagina?: string }> }) {
  const sp = await searchParams;
  const filter = (sp.plano && sp.plano in FILTERS ? sp.plano : "todos") as FilterKey;
  const sort = (sp.ordem && sp.ordem in SORTS ? sp.ordem : "recentes") as SortKey;
  const page = Math.max(1, Number(sp.pagina) || 1);
  const q = (sp.q ?? "").trim().slice(0, 100);
  const where: Prisma.UserWhereInput = { ...FILTERS[filter].where, ...(q ? { OR: [{ email: { contains: q, mode: "insensitive" } }, { name: { contains: q, mode: "insensitive" } }] } : {}) };

  const [total, users, counts] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where, orderBy: SORTS[sort].orderBy, skip: (page - 1) * PAGE, take: PAGE,
      select: { id: true, name: true, email: true, role: true, plan: true, subscriptionStatus: true, cancelAtPeriodEnd: true, canceledAt: true, createdAt: true, lastSeenAt: true, emailVerifiedAt: true, _count: { select: { dreams: true, usage: true, shares: true, referrals: true } } },
    }),
    Promise.all((Object.keys(FILTERS) as FilterKey[]).map(async (k) => [k, await prisma.user.count({ where: FILTERS[k].where })] as const)),
  ]);
  const ids = users.map((u) => u.id);
  const [s, ai, revenue] = await Promise.all([
    getSettings(),
    ids.length ? prisma.aiCall.groupBy({ by: ["userId"], where: { userId: { in: ids } }, _sum: { costUsd: true } }) : [],
    revenueByUser(ids),
  ]);
  const aiMap = new Map(ai.map((a) => [a.userId, usdToCents(a._sum.costUsd ?? 0, s)]));
  const href = (o: Record<string, string | number | undefined>) => {
    const p = new URLSearchParams();
    const merged = { q: q || undefined, plano: filter === "todos" ? undefined : filter, ordem: sort === "recentes" ? undefined : sort, ...o };
    for (const [k, v] of Object.entries(merged)) if (v !== undefined && v !== "") p.set(k, String(v));
    const str = p.toString();
    return `/admin/usuarios${str ? `?${str}` : ""}`;
  };
  const pages = Math.max(1, Math.ceil(total / PAGE));

  return (
    <>
      <PageHead title="Usuários" sub="Cada conta com seu uso, custo de IA e quanto já pagou. Clique para ver a ficha completa." />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <form className="flex gap-2" action="/admin/usuarios">
          {filter !== "todos" && <input type="hidden" name="plano" value={filter} />}
          {sort !== "recentes" && <input type="hidden" name="ordem" value={sort} />}
          <label className="sr-only" htmlFor="q">Buscar por nome ou e-mail</label>
          <input id="q" name="q" defaultValue={q} placeholder="Buscar por nome ou e-mail" className="field w-72 py-2 text-sm" />
          <button className="rounded-full border border-white/20 px-4 text-sm text-zinc-100 hover:border-white/50">Buscar</button>
        </form>
        <nav aria-label="Filtrar por plano" className="flex flex-wrap gap-1.5">
          {counts.map(([k, n]) => (
            <Link key={k} href={href({ plano: k === "todos" ? undefined : k, pagina: undefined })} aria-current={k === filter ? "page" : undefined}
              className={`rounded-full border px-3 py-1.5 text-sm ${k === filter ? "border-zinc-100 bg-zinc-100 text-[#1a2042]" : "border-white/15 text-zinc-300 hover:border-white/40"}`}>
              {FILTERS[k].label} <span className="tabular-nums opacity-70">{int(n)}</span>
            </Link>
          ))}
        </nav>
      </div>

      <Panel action={
        <p className="text-sm text-zinc-400">Ordenar: {(Object.keys(SORTS) as SortKey[]).map((k, i) => <span key={k}>{i > 0 && ", "}{k === sort ? <span className="text-zinc-100">{SORTS[k].label.toLowerCase()}</span> : <Link href={href({ ordem: k === "recentes" ? undefined : k, pagina: undefined })} className="underline underline-offset-4 hover:text-zinc-100">{SORTS[k].label.toLowerCase()}</Link>}</span>)}</p>
      } title={`${int(total)} ${total === 1 ? "conta" : "contas"}${q ? ` para "${q}"` : ""}`}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-sm tabular-nums">
            <thead className="text-xs text-zinc-400">
              <tr>{["Pessoa", "Plano", "Cadastro", "Último acesso", "Sonhos", "Consultas", "Compartilhou", "Custo de IA", "Já pagou"].map((h, i) => <th key={h} className={`pb-2 font-normal ${i > 3 ? "text-right" : "text-left"}`}>{h}</th>)}</tr>
            </thead>
            <tbody>
              {users.map((u) => {
                const cost = aiMap.get(u.id) ?? 0;
                const paid = revenue.get(u.id) ?? 0;
                return (
                  <tr key={u.id} className="border-t border-white/5 text-zinc-200 hover:bg-white/[0.03]">
                    <td className="py-2 pr-3"><Link href={`/admin/usuarios/${u.id}`} className="hover:text-apricot">{u.name}</Link>{u.role === "ADMIN" && <span className="ml-2 text-xs text-apricot">admin</span>}<span className="block text-xs text-zinc-500">{u.email}{!u.emailVerifiedAt && ", e-mail não confirmado"}</span></td>
                    <td className="py-2 text-zinc-300">{statusLabel(u)}</td>
                    <td className="py-2 text-zinc-400">{when(u.createdAt)}</td>
                    <td className="py-2 text-zinc-400">{when(u.lastSeenAt)}</td>
                    <td className="py-2 text-right">{int(u._count.dreams)}</td>
                    <td className="py-2 text-right">{int(u._count.usage)}</td>
                    <td className="py-2 text-right">{int(u._count.shares)}</td>
                    <td className="py-2 text-right">{brl(cost)}</td>
                    <td className={`py-2 text-right ${paid > 0 && cost > paid ? "text-[#f18a59]" : ""}`}>{brl(paid)}</td>
                  </tr>
                );
              })}
              {!users.length && <tr><td colSpan={9} className="py-6 text-zinc-400">Nenhuma conta encontrada.</td></tr>}
            </tbody>
          </table>
        </div>
        {pages > 1 && (
          <nav aria-label="Páginas" className="mt-4 flex items-center justify-between text-sm text-zinc-400">
            <span>Página {page} de {pages}</span>
            <span className="flex gap-3">
              {page > 1 && <Link href={href({ pagina: page - 1 })} className="underline underline-offset-4 hover:text-zinc-100">Anterior</Link>}
              {page < pages && <Link href={href({ pagina: page + 1 })} className="underline underline-offset-4 hover:text-zinc-100">Próxima</Link>}
            </span>
          </nav>
        )}
        <p className="mt-3 text-xs text-zinc-500">“Já pagou” soma assinaturas e consultas avulsas, sem reembolsos. Em laranja: pagante cujo custo de IA já passou do que pagou. Quem nunca pagou custa só a degustação grátis.</p>
      </Panel>
    </>
  );
}
