"use client";

import { useActionState } from "react";
import { addExpense, updateSettings, type FormState } from "@/app/admin/actions";

function Status({ state }: { state: FormState }) {
  if (state.error) return <p role="alert" className="text-sm text-[#f18a59]">{state.error}</p>;
  if (state.ok) return <p role="status" className="text-sm text-[#53c556]">{state.ok}</p>;
  return null;
}

export function ExpenseForm({ today }: { today: string }) {
  const [state, action, pending] = useActionState(addExpense, {});
  return (
    <form action={action} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr_1fr_auto] lg:items-end">
      <label className="text-sm text-zinc-300">Nome<input name="name" required maxLength={80} placeholder="Hospedagem, domínio, e-mail..." className="field mt-1 py-2 text-sm" /></label>
      <label className="text-sm text-zinc-300">Categoria
        <select name="category" className="field mt-1 py-2 text-sm" defaultValue="infraestrutura">
          <option value="infraestrutura">Infraestrutura</option><option value="ferramentas">Ferramentas</option><option value="marketing">Marketing</option><option value="impostos">Impostos e taxas</option><option value="outros">Outros</option>
        </select>
      </label>
      <label className="text-sm text-zinc-300">Valor (R$)<input name="amount" required inputMode="decimal" placeholder="49,90" className="field mt-1 py-2 text-sm" /></label>
      <label className="text-sm text-zinc-300">Frequência
        <select name="recurring" className="field mt-1 py-2 text-sm" defaultValue="mensal"><option value="mensal">Todo mês</option><option value="unico">Uma vez</option></select>
      </label>
      <label className="text-sm text-zinc-300">A partir de<input name="startsOn" type="date" defaultValue={today} className="field mt-1 py-2 text-sm" /></label>
      <button disabled={pending} className="rounded-full bg-apricot px-5 py-2.5 text-sm font-medium text-[#1a2042] hover:bg-[#f5c39f] disabled:opacity-60">{pending ? "Lançando..." : "Lançar custo"}</button>
      <div className="sm:col-span-2 lg:col-span-6"><Status state={state} /></div>
    </form>
  );
}

export function SettingsForm({ fields }: { fields: { key: string; label: string; hint: string; step: number; value: number }[] }) {
  const [state, action, pending] = useActionState(updateSettings, {});
  return (
    <form action={action} className="space-y-6">
      <div className="grid gap-x-8 gap-y-5 md:grid-cols-2">
        {fields.map((f) => (
          <label key={f.key} className="block text-sm text-zinc-200">
            {f.label}
            <input name={f.key} type="number" min={0} step={f.step} defaultValue={f.value} className="field mt-1.5 py-2 tabular-nums" />
            {f.hint && <span className="mt-1 block text-xs text-zinc-500">{f.hint}</span>}
          </label>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <button disabled={pending} className="rounded-full bg-apricot px-6 py-2.5 text-sm font-medium text-[#1a2042] hover:bg-[#f5c39f] disabled:opacity-60">{pending ? "Salvando..." : "Salvar premissas"}</button>
        <Status state={state} />
      </div>
    </form>
  );
}
