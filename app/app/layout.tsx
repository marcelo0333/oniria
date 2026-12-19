import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { requireUser } from "@/lib/auth";
import { effectivePlan, PLANS } from "@/lib/plans";
import SiteShell from "@/components/layout/SiteShell";
import AppNav from "@/components/app/AppNav";
import VerifyBanner from "@/components/app/VerifyBanner";
import PaymentNotice from "@/components/app/PaymentNotice";
import { touchActivity } from "@/lib/activity";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await requireUser();
  await touchActivity(user);
  const plan = effectivePlan(user);
  return (
    <SiteShell bottomNav>
      <div className="mx-auto flex max-w-6xl gap-8 px-4 py-8 pb-24 lg:pb-12">
        <aside className="hidden lg:block">
          <div className="sticky top-20 space-y-4">
            <div className="px-3 text-sm">
              <p className="truncate font-display text-lg text-zinc-50">{user.name}</p>
              <p className="text-zinc-400">Plano {PLANS[plan].name}{plan === "FREE" && <>, <Link href="/precos" className="text-apricot hover:underline">fazer upgrade</Link></>}</p>
            </div>
            <AppNav variant="desktop" isAdmin={user.role === "ADMIN"} />
          </div>
        </aside>
        <div className="min-w-0 flex-1">
          <AppNav variant="mobile" isAdmin={user.role === "ADMIN"} />
          {!user.emailVerifiedAt && <VerifyBanner />}
          <PaymentNotice />
          {children}
        </div>
      </div>
    </SiteShell>
  );
}
