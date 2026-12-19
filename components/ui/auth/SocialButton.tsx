function SocialButton({ children }: { children: React.ReactNode }) {
  return (
    <button
      type="button"
      className="
        flex items-center justify-center
        h-12
        rounded-xl
        bg-[#11152d]/55
        border border-white/10
        backdrop-blur-md
        transition-all
        hover:bg-white/10
        hover:border-zinc-100/40
      "
    >
      {children}
    </button>
  );
}
export default SocialButton;