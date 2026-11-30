import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { motion, MotionConfig, type Transition, type Variants } from "framer-motion";
import { Check, MapPin, Smartphone } from "lucide-react";

const C = { bg: "#1f2126", red: "#ff0000", gold: "#f2b63d", white: "#ffffff" } as const;
const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const HEAVY_SPRING = { type: "spring", stiffness: 420, damping: 20, mass: 1.2 } as const;

const LOGO_SRC = "/logo-vizinho.png";
const LOGO_LAYOUT_ID = "vizinho-hero-logo";
const SEEN_KEY = "vizinho_intro_seen";

const IMPACT_AT = 1.65;
const LOGO_DROP_DELAY = 1.55;
const ACT2_AT_MS = 2700;
const ACT2_DURATION_MS = 650;

type Phase = "intro" | "drain" | "final";

const CUT_OUTER = "polygon(0 0, 100% 0, 100% calc(100% - 28px), 0 100%)";
const CUT_INNER = "polygon(0 0, 100% 0, 100% calc(100% - 31px), 0 calc(100% - 3px))";

function readSeen() {
  try {
    return window.sessionStorage.getItem(SEEN_KEY) === "1";
  } catch {
    return false;
  }
}

function markSeen() {
  try {
    window.sessionStorage.setItem(SEEN_KEY, "1");
  } catch {
    /* sessionStorage indisponível (modo privado): a intro apenas repete */
  }
}

const BANDS = [C.red, C.gold, C.bg];
const WORDS = [
  { text: "GELADA", color: C.white },
  { text: "RÁPIDA", color: C.gold },
  { text: "NO TALO", color: C.red },
];
const DISTANCES = [150, 250, 195, 290];
const PARTICLES = Array.from({ length: 16 }, (_, i) => {
  const angle = (i / 16) * Math.PI * 2 + ((i % 3) - 1) * 0.14;
  const distance = (DISTANCES[i % 4] ?? 150) + (i % 5) * 7;
  const isStroke = i % 3 === 0;
  const dot = 6 + (i % 4) * 2;
  return {
    dx: Math.round(Math.cos(angle) * distance),
    dy: Math.round(Math.sin(angle) * distance),
    rotate: Math.round((angle * 180) / Math.PI) - 90,
    width: isStroke ? 3 : dot,
    height: isStroke ? 16 + (i % 3) * 5 : dot,
    color: i % 2 === 0 ? C.gold : C.white,
    round: !isStroke,
    delay: IMPACT_AT + (i % 4) * 0.012,
  };
});

const lineReveal: Variants = {
  hidden: { y: "110%", rotate: 3 },
  show: { y: "0%", rotate: 0, transition: { duration: 0.75, ease: EASE } },
};
const fadeUp: Variants = {
  hidden: { y: 18, opacity: 0 },
  show: { y: 0, opacity: 1, transition: { duration: 0.5, ease: EASE } },
};
const FILL_TRANSITION: Transition = { duration: 0.35, ease: EASE };
const ctaVariants: Variants = { rest: { scale: 1 }, hover: { scale: 1 }, tap: { scale: 0.96 } };
const ctaFill: Variants = { rest: { y: "118%" }, hover: { y: "0%" }, tap: { y: "0%" } };
const ctaFillCounter: Variants = { rest: { y: "-118%" }, hover: { y: "0%" }, tap: { y: "0%" } };

function LogoImage({ alt }: { alt: string }) {
  return <img src={LOGO_SRC} alt={alt} draggable={false} fetchPriority="high" className="block h-auto w-auto max-h-full max-w-full object-contain p-2" />;
}

function ImpactAct() {
  return (
    <>
      {BANDS.map((color, i) => (
        <motion.div key={color} className="absolute inset-y-0 left-0 w-[115%]" style={{ backgroundColor: color, skewX: -12 }} initial={{ x: "-125%" }} animate={{ x: "125%" }} transition={{ delay: i * 0.09, duration: 0.27, ease: [0.7, 0, 0.3, 1] }} />
      ))}
      <motion.div className="absolute inset-0 grid place-items-center" animate={{ x: [0, -10, 10, -7, 7, -3, 0], y: [0, 6, -6, 4, -4, 0] }} transition={{ delay: IMPACT_AT, duration: 0.25, ease: "linear" }}>
        {PARTICLES.map((p, i) => (
          <motion.span key={i} className="col-start-1 row-start-1" style={{ width: p.width, height: p.height, backgroundColor: p.color, borderRadius: p.round ? "9999px" : 0 }} initial={{ x: 0, y: 0, opacity: 0, scale: 1, rotate: p.rotate }} animate={{ x: p.dx, y: p.dy, opacity: [1, 1, 0], scale: [1, 0.4] }} transition={{ x: { delay: p.delay, duration: 0.6, ease: EASE }, y: { delay: p.delay, duration: 0.6, ease: EASE }, scale: { delay: p.delay, duration: 0.6, ease: "easeIn" }, opacity: { delay: p.delay, duration: 0.6, times: [0, 0.6, 1], ease: "linear" } }} />
        ))}
        <motion.span className="col-start-1 row-start-1 size-44 rounded-full border-4 border-[#f2b63d]" initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 2.6, opacity: [1, 0] }} transition={{ scale: { delay: IMPACT_AT, duration: 0.55, ease: EASE }, opacity: { delay: IMPACT_AT, duration: 0.55, ease: "easeIn" } }} />
        <motion.span className="col-start-1 row-start-1 size-44 rounded-full border-2 border-[#ff0000]" initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 2.6, opacity: [1, 0] }} transition={{ scale: { delay: IMPACT_AT + 0.05, duration: 0.55, ease: EASE }, opacity: { delay: IMPACT_AT + 0.05, duration: 0.55, ease: "easeIn" } }} />
        {WORDS.map((word, i) => {
          const delay = 0.25 + i * 0.52;
          return <motion.span key={word.text} className="col-start-1 row-start-1 select-none text-[clamp(2.8rem,14vw,6rem)] font-black uppercase leading-none tracking-tighter" style={{ color: word.color }} initial={{ opacity: 0, scale: 1.1 }} animate={{ opacity: [0, 1, 1, 0], scale: [1.1, 1] }} transition={{ opacity: { delay, duration: 0.42, times: [0, 0.03, 0.97, 1], ease: "linear" }, scale: { delay, duration: 0.42, ease: "linear" } }}>{word.text}</motion.span>;
        })}
        <motion.span layoutId={LOGO_LAYOUT_ID} className="relative z-10 col-start-1 row-start-1 grid size-[min(80vw,22rem)] place-items-center" initial={{ scale: 2.8, rotate: -18, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={{ scale: { ...HEAVY_SPRING, delay: LOGO_DROP_DELAY }, rotate: { ...HEAVY_SPRING, delay: LOGO_DROP_DELAY }, opacity: { duration: 0.05, delay: LOGO_DROP_DELAY }, layout: { duration: 0 } }}>
          <LogoImage alt="" />
        </motion.span>
      </motion.div>
    </>
  );
}

const WAVE_PATH = "M0 0 V40 q150 50 300 0 t300 0 t300 0 t300 0 t300 0 t300 0 t300 0 t300 0 V0 Z";
function WaveLayer({ color, delay }: { color: string; delay: number }) {
  return <motion.div className="absolute inset-x-0 top-0 h-full" style={{ backgroundColor: color }} initial={{ y: "0%" }} animate={{ y: "-125%" }} transition={{ delay, duration: 0.5, ease: [0.76, 0, 0.24, 1] }}><div className="absolute left-0 top-full -mt-px h-20 w-full overflow-hidden"><motion.div className="h-full w-[200%]" animate={{ x: ["0%", "-50%"] }} transition={{ duration: 0.6, repeat: Infinity, ease: "linear" }}><svg viewBox="0 0 2400 80" preserveAspectRatio="none" className="block h-full w-full"><path d={WAVE_PATH} fill={color} /></svg></motion.div></div></motion.div>;
}
function DrainAct() {
  return <><WaveLayer color={C.gold} delay={0.14} /><WaveLayer color={C.red} delay={0.07} /><WaveLayer color={C.bg} delay={0} /></>;
}
function IntroOverlay({ phase }: { phase: "intro" | "drain" }) {
  return <div aria-hidden="true" className={`fixed inset-0 z-50 h-[100dvh] overflow-hidden ${phase === "intro" ? "bg-[#1f2126]" : ""}`}>{phase === "intro" ? <ImpactAct /> : <DrainAct />}</div>;
}

export function HeroMotion({ onCtaClick }: { onCtaClick?: () => void }) {
  const [phase, setPhase] = useState<Phase>("intro");

  useLayoutEffect(() => {
    const shouldSkipIntro = readSeen() || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (shouldSkipIntro) setPhase("final");
  }, []);
  useEffect(() => {
    if (phase !== "intro") return;
    const id = window.setTimeout(() => setPhase("drain"), ACT2_AT_MS);
    return () => window.clearTimeout(id);
  }, [phase]);
  useEffect(() => {
    if (phase !== "drain") return;
    markSeen();
    const id = window.setTimeout(() => setPhase("final"), ACT2_DURATION_MS);
    return () => window.clearTimeout(id);
  }, [phase]);

  const introActive = phase !== "final";
  useEffect(() => {
    if (!introActive) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previous; };
  }, [introActive]);

  const ready = phase !== "intro";
  const container = useMemo<Variants>(() => ({ hidden: {}, show: { transition: { delayChildren: phase === "drain" ? 0.45 : 0.05, staggerChildren: 0.11 } } }), [phase]);
  const replayIntro = () => {
    if (phase !== "final") return;
    window.scrollTo({ top: 0 });
    setPhase("intro");
  };
  const handleCta = () => {
    if (onCtaClick) { onCtaClick(); return; }
    document.getElementById("categorias-de-produtos")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <MotionConfig reducedMotion="user">
      <section aria-label="Vizinho Distribuidora" className="relative w-full overflow-x-hidden bg-[#F6F5F2] text-[#1F2126]">
        <div aria-hidden="true" className="absolute inset-0 bg-[#f2b63d]" style={{ clipPath: CUT_OUTER }} />
        <div aria-hidden="true" className="absolute inset-0 overflow-hidden bg-[#FAF9F6]" style={{ clipPath: CUT_INNER }} />
        <motion.div className="relative flex min-h-[min(100dvh,680px)] flex-col items-center px-5 pb-14 pt-7 text-center sm:px-8" variants={container} initial="hidden" animate={ready ? "show" : "hidden"}>
          <div className="relative z-10 size-32 shrink-0 sm:size-36">
            {phase !== "intro" && <button type="button" onClick={replayIntro} aria-label="Vizinho Distribuidora — rever abertura" className="grid size-full place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#f2b63d]"><motion.span layoutId={LOGO_LAYOUT_ID} transition={{ layout: { duration: 0.65, ease: EASE } }} className="relative z-10 grid size-full place-items-center"><LogoImage alt="Vizinho Distribuidora" /></motion.span></button>}
          </div>

          <div className="my-auto flex w-full flex-col items-center pt-6">
            <motion.p variants={fadeUp} className="mb-3 text-[11px] font-black uppercase tracking-[0.24em] text-[#8d241d]">Bebida boa, conversa melhor</motion.p>
            <h1 className="max-w-full font-black uppercase tracking-[-0.075em]">
              <span className="block overflow-hidden"><motion.span variants={lineReveal} className="block whitespace-nowrap text-[clamp(2.4rem,13vw,5.5rem)] leading-[0.92] text-[#1f2126]">CHAMA O</motion.span></span>
              <span className="mt-2 inline-block max-w-full overflow-hidden rounded-[0.35em] bg-[#f2b63d] px-4 py-2"><motion.span variants={lineReveal} className="block whitespace-nowrap text-[clamp(2.4rem,12vw,5.1rem)] leading-none text-[#1f2126]">VIZINHO.</motion.span></span>
            </h1>
            <motion.p variants={fadeUp} className="mt-4 max-w-[34ch] text-base font-semibold text-[#1F2126]/80 sm:text-lg">O Vizinho chega junto com a gelada.</motion.p>
            <motion.ul variants={fadeUp} className="mt-5 flex flex-wrap justify-center gap-2 text-xs font-bold text-[#1F2126] sm:text-sm">
              <li className="inline-flex items-center gap-1.5 rounded-full border border-[#1F2126]/10 bg-white/80 px-3 py-2"><Check className="size-4 text-[#ff0000]" />Bebida gelada</li>
              <li className="inline-flex items-center gap-1.5 rounded-full border border-[#1F2126]/10 bg-white/80 px-3 py-2"><MapPin className="size-4 text-[#ff0000]" />Entrega no bairro</li>
              <li className="inline-flex items-center gap-1.5 rounded-full border border-[#1F2126]/10 bg-white/80 px-3 py-2"><Smartphone className="size-4 text-[#ff0000]" />Peça em poucos toques</li>
            </motion.ul>
            <motion.div variants={fadeUp} className="mt-6 pb-3">
              <motion.button type="button" onClick={handleCta} variants={ctaVariants} initial="rest" animate="rest" whileHover="hover" whileTap="tap" className="relative inline-flex h-14 items-center justify-center overflow-hidden rounded-full bg-[#1f2126] px-9 text-sm font-black uppercase tracking-[0.12em] text-white shadow-[0_5px_0px_#f2b63d] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1f2126]">
                <span className="relative">VER BEBIDAS</span>
                <motion.span aria-hidden="true" variants={ctaFill} transition={FILL_TRANSITION} className="absolute inset-0 bg-[#ff0000]"><svg viewBox="0 0 120 8" preserveAspectRatio="none" className="absolute bottom-full left-0 block h-2 w-full"><path d="M0 8 V4 q15 -8 30 0 t30 0 t30 0 t30 0 V8 Z" fill={C.red} /></svg><span className="absolute inset-0 overflow-hidden"><motion.span variants={ctaFillCounter} transition={FILL_TRANSITION} className="absolute inset-0 grid place-items-center text-white">VER BEBIDAS</motion.span></span></motion.span>
              </motion.button>
            </motion.div>
          </div>
        </motion.div>
        {introActive && <IntroOverlay phase={phase === "intro" ? "intro" : "drain"} />}
      </section>
    </MotionConfig>
  );
}
