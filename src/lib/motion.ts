/** Física tátil do design system: toda superfície clicável usa estas props. */
export const SPRING = { type: "spring", stiffness: 420, damping: 28 } as const;

export const tap = { whileTap: { scale: 0.96 }, transition: SPRING } as const;
