/** Marca do Oniria: lua crescente em damasco + nome em serifa. */
export default function Logo({ className = "text-2xl" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 font-display text-zinc-50 ${className}`}>
      <svg viewBox="0 0 24 24" className="h-[0.8em] w-[0.8em] text-apricot" aria-hidden><path d="M15 3a9 9 0 1 0 6 15.5A7.5 7.5 0 0 1 15 3Z" fill="currentColor" /></svg>
      Oniria
    </span>
  );
}
