/** Configuração do "Monte seu Próprio Combo". Os produtos vêm do catálogo; aqui só definimos as regras do jogo. */

export type ComboStepConfig = {
  id: "base" | "mix" | "finish";
  tab: string;
  title: string;
  hint: string;
  /** Slugs das categorias exibidas neste passo. */
  categorySlugs: string[];
  /** Passo 1 aceita só uma bebida base; os demais aceitam várias. */
  single: boolean;
};

export const COMBO_STEPS: ComboStepConfig[] = [
  { id: "base", tab: "Base", title: "A Base", hint: "Escolha a bebida principal do rolê.", categorySlugs: ["cerveja-latao", "cerveja-garrafa", "whisky", "gin", "vodka", "cachaca", "licor", "vinho"], single: true },
  { id: "mix", tab: "Mix", title: "O Acompanhamento", hint: "Energéticos, tônicas e refrigerantes que combinam.", categorySlugs: ["energetico", "refrigerante"], single: false },
  { id: "finish", tab: "Toque final", title: "O Toque Final", hint: "Gelo, carvão e o que faltar pra festa.", categorySlugs: ["gelo-e-carvao"], single: false },
];

/** Quantidade de itens para completar o combo. */
export const COMBO_REWARD_MIN_ITEMS = 3;
export const COMBO_REWARD_LABEL = "Combo completo! Seu rolê está montado.";
export const COMBO_CRATE_SLOTS = 6;

export const COMBO_COPY = {
  title: "Monte seu Combo",
  subtitle: "Escolha a base, o mix e o toque final.",
  emptyProgress: "Escolha a base para começar",
  needMix: "Adicione acompanhamentos",
  cta: "Jogar Combo na Sacola",
} as const;
