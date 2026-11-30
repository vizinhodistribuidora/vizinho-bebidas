/** Física tátil do design system: toda superfície clicável usa estas props. */
export const SPRING = { type: "spring", stiffness: 420, damping: 28 } as const;

/** "Bang" do Drawer: gaveta firme chegando no batente, com leve repique. */
export const BANG = { type: "spring", stiffness: 420, damping: 24, mass: 0.9 } as const;

export const tap = { whileTap: { scale: 0.96 }, transition: SPRING } as const;
