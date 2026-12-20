import type { ReactNode } from "react";
import Header from "@/components/ui/Header";
import Footer from "@/components/ui/Footer";
import { Starfield } from "@/components/background/Starfield";
import { NightGradient } from "@/components/background/NightGradient";

export default function SiteShell({ children, stars = true, bottomNav = false }: { children: ReactNode; stars?: boolean; bottomNav?: boolean }) {
  return (
    <div className="relative min-h-screen">
      <NightGradient />
      {stars && <Starfield />}
      <Header />
      {/* no app (bottomNav) quem clareia é o app/app/template.tsx, para os menus ficarem parados */}
      <main className={`relative z-10 pt-14 ${bottomNav ? "" : "page-arrive"}`}>{children}</main>
      <Footer bottomNav={bottomNav} />
    </div>
  );
}

export function PageContainer({ children, narrow = false }: { children: ReactNode; narrow?: boolean }) {
  return <div className={`mx-auto px-4 py-12 ${narrow ? "max-w-3xl" : "max-w-6xl"}`}>{children}</div>;
}
