import { SETTING_DEFS, getSettings, type SettingKey } from "@/lib/admin/settings";
import { SettingsForm } from "@/components/admin/Forms";
import { PageHead, Panel } from "@/components/admin/ui";

export const metadata = { title: "Premissas" };

export default async function Premissas() {
  const s = await getSettings(true);
  const fields = (Object.keys(SETTING_DEFS) as SettingKey[]).map((key) => ({ key, label: SETTING_DEFS[key].label, hint: SETTING_DEFS[key].hint, step: SETTING_DEFS[key].step, value: s[key] }));
  return (
    <>
      <PageHead title="Premissas" sub="Os números que o painel usa para estimar taxas, impostos e o custo da IA em reais." />
      <Panel>
        <SettingsForm fields={fields} />
      </Panel>
      <p className="mt-4 max-w-3xl text-sm text-zinc-400">
        O custo de cada chamada de IA é calculado e guardado no momento em que ela acontece, com os preços desta página. Mudar o preço vale para as próximas chamadas; o câmbio, as taxas e o imposto valem para todos os relatórios na hora.
        As taxas do Stripe são estimativas pela tabela padrão; o valor exato de cada cobrança fica no painel do Stripe.
      </p>
    </>
  );
}
