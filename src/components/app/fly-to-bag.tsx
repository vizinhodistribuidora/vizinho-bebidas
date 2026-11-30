import { createContext, useCallback, useContext, useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { animate, motion, useMotionValue, useReducedMotion } from "framer-motion";

type Point = { x: number; y: number };
type Flight = { id: number; from: Point };

const RADIUS = 9;
const ARC_HEIGHT = 90;
const FlyContext = createContext<(origin: Point) => void>(() => {});

/** Dispara a bolinha dourada do ponto de origem até a pílula da sacola. */
export const useFlyToBag = () => useContext(FlyContext);

/** Posição do toque; em cliques por teclado (sem coordenadas) usa o centro do elemento. */
export function pointFromEvent(event: MouseEvent<HTMLElement>): Point {
  const { clientX, clientY, currentTarget } = event;
  if (clientX || clientY) return { x: clientX, y: clientY };
  const rect = currentTarget.getBoundingClientRect();
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
}

function bagPoint(): Point {
  const target = document.querySelector("[data-cart-pill]");
  if (target) {
    const rect = target.getBoundingClientRect();
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  }
  return { x: window.innerWidth / 2, y: window.innerHeight - 44 };
}

function Ball({ id, from, onDone }: Flight & { onDone: (id: number) => void }) {
  const x = useMotionValue(from.x - RADIUS);
  const y = useMotionValue(from.y - RADIUS);
  const scale = useMotionValue(1);
  const done = useRef(onDone);
  done.current = onDone;

  useEffect(() => {
    // Acompanha a pílula em tempo real: pousa certo mesmo enquanto ela expande.
    const controls = animate(0, 1, {
      duration: 0.62,
      ease: [0.45, 0, 0.25, 1],
      onUpdate: (p) => {
        const to = bagPoint();
        x.set(from.x + (to.x - from.x) * p - RADIUS);
        y.set(from.y + (to.y - from.y) * p - ARC_HEIGHT * 4 * p * (1 - p) - RADIUS);
        scale.set(1 - 0.5 * p);
      },
      onComplete: () => done.current(id),
    });
    return () => controls.stop();
  }, [id, from.x, from.y, x, y, scale]);

  return (
    <motion.span
      style={{ x, y, scale }}
      className="absolute left-0 top-0 size-[18px] rounded-full bg-[#f2b63d] shadow-[0_0_0_2px_#ffffff,0_4px_10px_rgba(31,33,38,0.25)]"
    />
  );
}

export function FlyToBagProvider({ children }: { children: ReactNode }) {
  const [flights, setFlights] = useState<Flight[]>([]);
  const reduce = useReducedMotion();
  const nextId = useRef(0);

  const fly = useCallback((from: Point) => {
    if (reduce) return;
    setFlights((prev) => [...prev.slice(-5), { id: nextId.current++, from }]);
  }, [reduce]);
  const remove = useCallback((id: number) => setFlights((prev) => prev.filter((flight) => flight.id !== id)), []);

  return (
    <FlyContext.Provider value={fly}>
      {children}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[100]">
        {flights.map((flight) => <Ball key={flight.id} {...flight} onDone={remove} />)}
      </div>
    </FlyContext.Provider>
  );
}
