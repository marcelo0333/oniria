function Input({
  type = "text",
  placeholder,
  value,
  onChange,
  name,
  id,
}: {
  type?: string;
  placeholder: string;
  value?: string;
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  name?: string;
  id?: string;
}) {
  return (
    <input
      type={type}
      placeholder={placeholder}
      value={value}
      onChange={onChange}
      id={id}
      name={name}
      className="
        w-full
        rounded-xl
        bg-[#11152d]/55
        border border-zinc-100/20
        px-4 py-3
        text-sm text-zinc-200
        placeholder:text-zinc-500
        backdrop-blur-md
        transition
        focus:outline-none
        focus:border-apricot
        
      "
    />
  );
}
export default Input;