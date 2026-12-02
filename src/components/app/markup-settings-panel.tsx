import { useEffect, useState } from "react";
import { ChevronDown, ChevronUp, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DEFAULT_MARKUP_SETTINGS, useMarkupSettings, useSaveMarkupSettings, type MarkupSettingsValues } from "@/hooks/use-markup-settings";
import { brl } from "@/lib/format";

const fields: { key: keyof MarkupSettingsValues; label: string; suffix: string; min: string; step: string }[] = [
  { key: "monthly_fixed_costs", label: "Custos Fixos Mensais", suffix: "R$", min: "0", step: "0.01" },
  { key: "rj_trip_extra_cost", label: "Custo Extra Viagem RJ", suffix: "R$", min: "0", step: "0.01" },
  { key: "average_monthly_revenue", label: "Faturamento Médio Mensal", suffix: "R$", min: "0.01", step: "0.01" },
  { key: "average_card_fee_percent", label: "Taxa Média Cartão", suffix: "%", min: "0", step: "0.01" },
  { key: "net_profit_target_percent", label: "Meta de Lucro Líquido", suffix: "%", min: "0", step: "0.01" },
];

export function calculateMarkups(values: MarkupSettingsValues) {
  const fixedWeightJf = values.monthly_fixed_costs / values.average_monthly_revenue * 100;
  const fixedWeightRj = (values.monthly_fixed_costs + values.rj_trip_extra_cost) / values.average_monthly_revenue * 100;
  const denominatorJf = 100 - fixedWeightJf - values.average_card_fee_percent - values.net_profit_target_percent;
  const denominatorRj = 100 - fixedWeightRj - values.average_card_fee_percent - values.net_profit_target_percent;
  return {
    fixedWeightJf,
    fixedWeightRj,
    markupJf: denominatorJf > 0 ? 100 / denominatorJf : null,
    markupRj: denominatorRj > 0 ? 100 / denominatorRj : null,
  };
}

export function MarkupSettingsPanel() {
  const settings = useMarkupSettings();
  const save = useSaveMarkupSettings();
  const [expanded, setExpanded] = useState(false);
  const [draft, setDraft] = useState<MarkupSettingsValues>(DEFAULT_MARKUP_SETTINGS);

  useEffect(() => {
    if (!settings.data) return;
    const { monthly_fixed_costs, rj_trip_extra_cost, average_monthly_revenue, average_card_fee_percent, net_profit_target_percent } = settings.data;
    setDraft({ monthly_fixed_costs, rj_trip_extra_cost, average_monthly_revenue, average_card_fee_percent, net_profit_target_percent });
  }, [settings.data]);

  const calculations = calculateMarkups(draft);
  const draftIsValid = Object.values(draft).every(Number.isFinite)
    && draft.monthly_fixed_costs >= 0
    && draft.rj_trip_extra_cost >= 0
    && draft.average_monthly_revenue > 0
    && draft.average_card_fee_percent >= 0
    && draft.net_profit_target_percent >= 0
    && draft.average_card_fee_percent < 100
    && draft.net_profit_target_percent < 100;
  const update = (key: keyof MarkupSettingsValues, value: string) => {
    setDraft((current) => ({ ...current, [key]: Number(value) }));
  };

  return <section className="mb-4 rounded-xl border border-border/50 bg-card/55 shadow-card backdrop-blur-xl">
    <button type="button" aria-expanded={expanded} onClick={() => setExpanded((value) => !value)} className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left">
      <span><span className="block text-sm font-bold">Parâmetros de Markup e Margem</span><span className="mt-0.5 block text-xs text-muted-foreground">{calculations.markupJf ? `JF ${calculations.markupJf.toFixed(2)}×` : "JF —"} · {calculations.markupRj ? `RJ ${calculations.markupRj.toFixed(2)}×` : "RJ —"}</span></span>
      {expanded ? <ChevronUp className="size-4 text-muted-foreground" /> : <ChevronDown className="size-4 text-muted-foreground" />}
    </button>
    {expanded && <div className="space-y-4 border-t border-border/40 p-4">
      {settings.isError && <p className="text-xs text-accent-red">Não foi possível carregar os parâmetros salvos.</p>}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">{fields.map((field) => <label key={field.key} className="space-y-1 text-xs font-semibold">{field.label} ({field.suffix})<Input type="number" min={field.min} step={field.step} value={draft[field.key]} onChange={(event) => update(field.key, event.target.value)} /></label>)}</div>
      <div className="grid gap-2 sm:grid-cols-2">
        <MarkupCard label="Markup JF" markup={calculations.markupJf} weight={calculations.fixedWeightJf} />
        <MarkupCard label="Markup RJ" markup={calculations.markupRj} weight={calculations.fixedWeightRj} />
      </div>
      <div className="flex justify-end"><Button size="sm" onClick={() => save.mutate(draft)} disabled={save.isPending || !draftIsValid || calculations.markupJf === null || calculations.markupRj === null}><Save className="mr-1 size-4" />{save.isPending ? "Salvando…" : "Salvar parâmetros"}</Button></div>
    </div>}
  </section>;
}

function MarkupCard({ label, markup, weight }: { label: string; markup: number | null; weight: number }) {
  return <div className="rounded-lg bg-background/45 p-3 backdrop-blur-sm"><div className="flex items-baseline justify-between gap-2"><span className="text-xs text-muted-foreground">Peso Fixo {label.slice(-2)}</span><span className="text-xs font-semibold">{weight.toFixed(2)}%</span></div><div className="mt-1 flex items-baseline justify-between gap-2"><span className="text-xs text-muted-foreground">{label}</span><span className="text-lg font-extrabold text-primary">{markup ? `${markup.toFixed(2)}×` : "Indisponível"}</span></div><p className="mt-0.5 text-[10px] text-muted-foreground">{markup ? `Ex.: custo ${brl(10)} → venda ${brl(10 * markup)}` : "A soma de encargos deve ser menor que 100%."}</p></div>;
}
