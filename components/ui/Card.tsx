import type { ReactNode } from "react";

export default function Card({ children, className = "", as: Tag = "div" }: { children: ReactNode; className?: string; as?: "div" | "section" | "article" }) {
  return <Tag className={`surface rounded-2xl p-6 ${className}`}>{children}</Tag>;
}

export function SectionTitle({ children, sub }: { children: ReactNode; sub?: ReactNode }) {
  return (
    <div className="mb-4">
      <h2 className="text-2xl font-semibold text-zinc-50">{children}</h2>
      {sub && <p className="text-sm text-zinc-400 mt-1">{sub}</p>}
    </div>
  );
}

export function Badge({ children, tone = "purple" }: { children: ReactNode; tone?: "purple" | "green" | "amber" | "zinc" }) {
  // hora azul: "green" = em dia (damasco discreto), "amber" = pede atenção, "purple"/"zinc" = neutros
  const tones = { purple: "border-zinc-100/20 text-zinc-300", green: "border-apricot/45 bg-apricot/10 text-apricot", amber: "border-[#f18a59]/50 bg-[#f18a59]/10 text-[#f6b08f]", zinc: "border-white/10 text-zinc-400" };
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 align-middle font-sans text-xs font-medium ${tones[tone]}`} style={{ fontFamily: "var(--font-body)" }}>
      {tone === "green" && <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-apricot" />}
      {children}
    </span>
  );
}
