"use client";

import { useState, type CSSProperties } from "react";
import type { Option } from "@/lib/about-you";

type Props = {
  legend: string;
  name: string;
  options: Option[];
  /** várias escolhas (caixas de marcar); sem isso, só uma (botões de opção) */
  multiple?: boolean;
  /** limite de escolhas quando `multiple`: as outras ficam apagadas até desmarcar uma */
  max?: number;
  defaultValue?: string[];
  onChange?: (values: string[]) => void;
  hint?: string;
  error?: string[];
};

/** Opções em pílulas, fáceis de tocar no celular. O formulário recebe os valores marcados com `name`. */
export default function ChoiceChips({ legend, name, options, multiple = false, max, defaultValue = [], onChange, hint, error }: Props) {
  const [selected, setSelected] = useState(defaultValue);
  const full = multiple && max !== undefined && selected.length >= max;

  function toggle(value: string) {
    const next = !multiple ? [value] : selected.includes(value) ? selected.filter((v) => v !== value) : [...selected, value];
    setSelected(next);
    onChange?.(next);
  }

  return (
    <fieldset>
      <legend className="mb-3 text-zinc-200">{legend}</legend>
      <div className="flex flex-wrap gap-2.5">
        {options.map((o, i) => {
          const checked = selected.includes(o.value);
          const disabled = full && !checked;
          return (
            <label
              key={o.value}
              style={{ "--i": i } as CSSProperties}
              className={`chip cursor-pointer rounded-full border px-4 py-2.5 transition has-focus-visible:ring-2 has-focus-visible:ring-apricot/60 ${
                checked ? "border-apricot/70 bg-apricot/15 text-apricot" : "border-white/12 bg-white/[0.03] text-zinc-300 hover:border-white/25"
              } ${disabled ? "cursor-not-allowed opacity-40" : ""}`}
            >
              <input type={multiple ? "checkbox" : "radio"} name={name} value={o.value} checked={checked} disabled={disabled} onChange={() => toggle(o.value)} className="sr-only" />
              {o.label}
            </label>
          );
        })}
      </div>
      {hint && !error && <p className="mt-2 text-sm text-zinc-400">{hint}</p>}
      {error && <p className="mt-2 text-xs text-red-400" role="alert">{error[0]}</p>}
    </fieldset>
  );
}
