import type { Metadata } from "next";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { requireAdmin } from "@/lib/auth";
import Logo from "@/components/ui/Logo";
import AdminNav from "@/components/admin/AdminNav";

export const metadata: Metadata = { title: { default: "Painel admin", template: "%s | Admin Oniria" }, robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const user = await requireAdmin();
  return (
    <div className="min-h-screen bg-[#151a36]">
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#11152d]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 pt-3">
          <Link href="/admin" className="flex items-baseline gap-2"><Logo className="text-xl" /><span className="text-sm text-zinc-400">admin</span></Link>
          <p className="flex items-center gap-4 text-sm text-zinc-400"><span className="hidden sm:inline">{user.email}</span><Link href="/app" className="underline-offset-4 hover:text-zinc-100 hover:underline">Voltar ao app</Link></p>
        </div>
        <div className="mx-auto max-w-7xl px-4"><Suspense><AdminNav /></Suspense></div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-8">{children}</main>
    </div>
  );
}
