/** Regras do fluxo exclusivo de montagem de combos. */
export const COMBO_STEPS = [
  { id: "base", tab: "Destilado", title: "Destilado", hint: "Escolha um whisky, vodka, gin ou licor." },
  { id: "energy", tab: "Energético", title: "Energético", hint: "Escolha 5 latas Red Bull ou Monster, ou 1 energético de 2 litros." },
  { id: "ice", tab: "Gelo", title: "Gelo", hint: "Escolha 5 unidades de gelo saborizado ou 1 saco de gelo 5 kg." },
] as const;

export const COMBO_COPY = {
  title: "Monte seu Combo",
  subtitle: "Três escolhas para deixar o rolê completo.",
  cta: "Jogar Combo na Sacola",
} as const;
