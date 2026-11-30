import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { motion, MotionConfig, type Variants } from "framer-motion";
import { ArrowDownRight, Beer, CupSoda, Zap, Wine, Snowflake } from "lucide-react";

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

function readSeen() {
  try { return window.sessionStorage.getItem(SEEN_KEY) === "1"; } catch { return false; }
}
function markSeen() {
  try { window.sessionStorage.setItem(SEEN_KEY, "1"); } catch { /* sessionStorage indisponível */ }
}

const BANDS = [C.red, C.gold, C.bg];
const WORDS = [{ text: "GELADA", color: C.white }, { text: "RÁPIDA", color: C.gold }, { text: "NO TALO", color: C.red }];
const DISTANCES = [150, 250, 195, 290];
const PARTICLES = Array.from({ length: 16 }, (_, i) => {
  const angle = (i / 16) * Math.PI * 2 + ((i % 3) - 1) * 0.14;
  const distance = (DISTANCES[i % 4] ?? 150) + (i % 5) * 7;
  const isStroke = i % 3 === 0;
  const dot = 6 + (i % 4) * 2;
  return { dx: Math.round(Math.cos(angle) * distance), dy: Math.round(Math.sin(angle) * distance), rotate: Math.round((angle * 180) / Math.PI) - 90, width: isStroke ? 3 : dot, height: isStroke ? 16 + (i % 3) * 5 : dot, color: i % 2 === 0 ? C.gold : C.white, round: !isStroke, delay: IMPACT_AT + (i % 4) * 0.012 };
});
const lineReveal: Variants = { hidden: { y: "110%", rotate: 3 }, show: { y: "0%", rotate: 0, transition: { duration: 0.75, ease: EASE } } };
const fadeUp: Variants = { hidden: { y: 18, opacity: 0 }, show: { y: 0, opacity: 1, transition: { duration: 0.5, ease: EASE } } };
const HERO_ICONS = [Beer, CupSoda, Zap, Wine, Snowflake];

function LogoImage({ alt }: { alt: string }) {
  return <img src={LOGO_SRC} alt={alt} draggable={false} fetchPriority="high" className="block h-auto w-auto max-h-full max-w-full object-contain p-2" />;
}

function ImpactAct() {
  return <>
    {BANDS.map((color, i) => <motion.div key={color} className="absolute inset-y-0 left-0 w-[115%]" style={{ backgroundColor: color, skewX: -12 }} initial={{ x: "-125%" }} animate={{ x: "125%" }} transition={{ delay: i * 0.09, duration: 0.27, ease: [0.7, 0, 0.3, 1] }} />)}
    <motion.div className="absolute inset-0 grid place-items-center" animate={{ x: [0, -10, 10, -7, 7, -3, 0], y: [0, 6, -6, 4, -4, 0] }} transition={{ delay: IMPACT_AT, duration: 0.25, ease: "linear" }}>
      {PARTICLES.map((p, i) => <motion.span key={i} className="col-start-1 row-start-1" style={{ width: p.width, height: p.height, backgroundColor: p.color, borderRadius: p.round ? "9999px" : 0 }} initial={{ x: 0, y: 0, opacity: 0, scale: 1, rotate: p.rotate }} animate={{ x: p.dx, y: p.dy, opacity: [1, 1, 0], scale: [1, 0.4] }} transition={{ x: { delay: p.delay, duration: 0.6, ease: EASE }, y: { delay: p.delay, duration: 0.6, ease: EASE }, scale: { delay: p.delay, duration: 0.6, ease: "easeIn" }, opacity: { delay: p.delay, duration: 0.6, times: [0, 0.6, 1], ease: "linear" } }} />)}
      <motion.span className="col-start-1 row-start-1 size-44 rounded-full border-4 border-[#f2b63d]" initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 2.6, opacity: [1, 0] }} transition={{ scale: { delay: IMPACT_AT, duration: 0.55, ease: EASE }, opacity: { delay: IMPACT_AT, duration: 0.55, ease: "easeIn" } }} />
      <motion.span className="col-start-1 row-start-1 size-44 rounded-full border-2 border-[#ff0000]" initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 2.6, opacity: [1, 0] }} transition={{ scale: { delay: IMPACT_AT + 0.05, duration: 0.55, ease: EASE }, opacity: { delay: IMPACT_AT + 0.05, duration: 0.55, ease: "easeIn" } }} />
      {WORDS.map((word, i) => { const delay = 0.25 + i * 0.52; return <motion.span key={word.text} className="col-start-1 row-start-1 select-none text-[clamp(2.8rem,14vw,6rem)] font-black uppercase leading-none tracking-tighter" style={{ color: word.color }} initial={{ opacity: 0, scale: 1.1 }} animate={{ opacity: [0, 1, 1, 0], scale: [1.1, 1] }} transition={{ opacity: { delay, duration: 0.42, times: [0, 0.03, 0.97, 1], ease: "linear" }, scale: { delay, duration: 0.42, ease: "linear" } }}>{word.text}</motion.span>; })}
      <motion.span layoutId={LOGO_LAYOUT_ID} className="relative z-10 col-start-1 row-start-1 grid size-[min(80vw,22rem)] place-items-center" initial={{ scale: 2.8, rotate: -18, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={{ scale: { ...HEAVY_SPRING, delay: LOGO_DROP_DELAY }, rotate: { ...HEAVY_SPRING, delay: LOGO_DROP_DELAY }, opacity: { duration: 0.05, delay: LOGO_DROP_DELAY }, layout: { duration: 0 } }}><LogoImage alt="" /></motion.span>
    </motion.div>
  </>;
}

const WAVE_PATH = "M0 0 V40 q150 50 300 0 t300 0 t300 0 t300 0 t300 0 t300 0 t300 0 t300 0 V0 Z";
function WaveLayer({ color, delay }: { color: string; delay: number }) {
  return <motion.div className="absolute inset-x-0 top-0 h-full" style={{ backgroundColor: color }} initial={{ y: "0%" }} animate={{ y: "-125%" }} transition={{ delay, duration: 0.5, ease: [0.76, 0, 0.24, 1] }}><div className="absolute left-0 top-full -mt-px h-20 w-full overflow-hidden"><motion.div className="h-full w-[200%]" animate={{ x: ["0%", "-50%"] }} transition={{ duration: 0.6, repeat: Infinity, ease: "linear" }}><svg viewBox="0 0 2400 80" preserveAspectRatio="none" className="block h-full w-full"><path d={WAVE_PATH} fill={color} /></svg></motion.div></div></motion.div>;
}
function DrainAct() { return <><WaveLayer color={C.gold} delay={0.14} /><WaveLayer color={C.red} delay={0.07} /><WaveLayer color={C.bg} delay={0} /></>; }
function IntroOverlay({ phase }: { phase: "intro" | "drain" }) {
  return <div aria-hidden="true" className={`fixed inset-0 z-50 h-[100dvh] overflow-hidden ${phase === "intro" ? "bg-[#1f2126]" : ""}`}>{phase === "intro" ? <ImpactAct /> : <DrainAct />}</div>;
}

const bubbles = [
  { left: "6%", size: 9, delay: "0s", duration: "10s" }, { left: "18%", size: 5, delay: "4s", duration: "12s" },
  { left: "31%", size: 7, delay: "2s", duration: "11s" }, { left: "46%", size: 4, delay: "6s", duration: "13s" },
  { left: "62%", size: 8, delay: "1s", duration: "12s" }, { left: "76%", size: 5, delay: "5s", duration: "10s" },
  { left: "91%", size: 7, delay: "3s", duration: "14s" },
];

export function HeroMotion({ onCtaClick }: { onCtaClick?: () => void }) {
  const [phase, setPhase] = useState<Phase>("intro");
  useLayoutEffect(() => { if (readSeen() || window.matchMedia("(prefers-reduced-motion: reduce)").matches) setPhase("final"); }, []);
  useEffect(() => { if (phase !== "intro") return; const id = window.setTimeout(() => setPhase("drain"), ACT2_AT_MS); return () => window.clearTimeout(id); }, [phase]);
  useEffect(() => { if (phase !== "drain") return; markSeen(); const id = window.setTimeout(() => setPhase("final"), ACT2_DURATION_MS); return () => window.clearTimeout(id); }, [phase]);
  const introActive = phase !== "final";
  useEffect(() => { if (!introActive) return; const previous = document.body.style.overflow; document.body.style.overflow = "hidden"; return () => { document.body.style.overflow = previous; }; }, [introActive]);
  const ready = phase !== "intro";
  const container = useMemo<Variants>(() => ({ hidden: {}, show: { transition: { delayChildren: phase === "drain" ? 0.45 : 0.05, staggerChildren: 0.11 } } }), [phase]);
  const replayIntro = () => { if (phase !== "final") return; window.scrollTo({ top: 0 }); setPhase("intro"); };
  const handleCta = () => { if (onCtaClick) { onCtaClick(); return; } document.getElementById("categorias-de-produtos")?.scrollIntoView({ behavior: "smooth", block: "start" }); };

  return <MotionConfig reducedMotion="user">
    <section aria-label="Vizinho Distribuidora" className="relative w-full overflow-hidden bg-[#1f2126] text-white">
      <div aria-hidden="true" className="absolute inset-0 overflow-hidden">
        <div className="absolute inset-0 bg-[#1f2126]" />
        <div className="absolute -right-20 top-12 h-72 w-72 rounded-full border border-[#f2b63d]/10" />
        <div className="absolute -right-10 top-24 h-52 w-52 rounded-full border border-white/[0.06]" />
        <div className="absolute bottom-0 left-0 h-1 w-full bg-[#f2b63d]" />
        {bubbles.map((bubble, index) => <span key={index} className="hero-bubble absolute bottom-[-24px] rounded-full border border-white/25 bg-white/10" style={{ left: bubble.left, width: bubble.size, height: bubble.size, animationDelay: bubble.delay, animationDuration: bubble.duration }} />)}
        <div className="hero-marquee absolute bottom-8 left-0 flex w-max whitespace-nowrap font-display text-[11px] font-bold uppercase tracking-[0.32em] text-white/[0.15]" aria-hidden="true"><span>GELADA NO PONTO&nbsp; · &nbsp;O VIZINHO CHEGA JUNTO&nbsp; · &nbsp;GELADA NO PONTO&nbsp; · &nbsp;O VIZINHO CHEGA JUNTO&nbsp; · &nbsp;</span><span>GELADA NO PONTO&nbsp; · &nbsp;O VIZINHO CHEGA JUNTO&nbsp; · &nbsp;GELADA NO PONTO&nbsp; · &nbsp;O VIZINHO CHEGA JUNTO&nbsp; · &nbsp;</span></div>
      </div>
      <motion.div className="relative mx-auto flex min-h-[min(100dvh,880px)] max-w-2xl flex-col items-center px-5 pb-12 pt-5 text-center sm:px-8" variants={container} initial="hidden" animate={ready ? "show" : "hidden"}>
        <div className="relative z-10 size-[min(80vw,22rem)] shrink-0 sm:size-96">
          {phase !== "intro" && <button type="button" onClick={replayIntro} aria-label="Vizinho Distribuidora — rever abertura" className="grid size-full place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#f2b63d]"><motion.span layoutId={LOGO_LAYOUT_ID} transition={{ layout: { duration: 0.65, ease: EASE } }} className="relative z-10 grid size-full place-items-center"><LogoImage alt="Vizinho Distribuidora" /></motion.span></button>}
        </div>
        <div className="my-auto flex w-full flex-col items-center pt-2">
          <motion.p variants={fadeUp} className="mb-3 font-display text-[11px] font-bold uppercase tracking-[0.3em] text-[#f2b63d]">Sua distribuidora no bairro</motion.p>
          <h1 className="max-w-full font-display font-black uppercase leading-[0.88] tracking-[-0.065em]">
            <span className="block overflow-hidden"><motion.span variants={lineReveal} className="block whitespace-nowrap text-[clamp(2.55rem,12vw,5.35rem)] text-white">BATEU A SEDE?</motion.span></span>
            <span className="mt-2 block overflow-hidden"><motion.span variants={lineReveal} className="block whitespace-nowrap text-[clamp(2.55rem,12vw,5.35rem)] text-[#f2b63d]">O VIZINHO RESOLVE.</motion.span></span>
          </h1>
          <motion.p variants={fadeUp} className="mt-5 max-w-[32ch] text-base font-medium leading-relaxed text-white/75 sm:text-lg">Cerveja, bebidas e conveniência com entrega no seu bairro.</motion.p>
          <motion.div variants={fadeUp} className="mt-6 flex items-center justify-center gap-2.5" aria-label="Categorias da loja">
            {HERO_ICONS.map((Icon, index) => <motion.span key={index} initial={{ opacity: 0, y: 10, scale: 0.75 }} animate={ready ? { opacity: 1, y: 0, scale: 1 } : { opacity: 0, y: 10, scale: 0.75 }} transition={{ duration: 0.38, delay: ready ? 0.38 + index * 0.09 : 0, ease: EASE }} className="grid size-9 place-items-center text-[#f2b63d]"><Icon className="size-4" strokeWidth={1.8} /></motion.span>)}
          </motion.div>
          <motion.div variants={fadeUp} className="mt-6 pb-3">
            <motion.button type="button" onClick={handleCta} whileTap={{ scale: 0.97 }} className="group inline-flex h-[58px] items-center gap-8 rounded-full border border-[#f2b63d]/70 bg-[#f2b63d] px-7 text-[13px] font-extrabold uppercase tracking-[0.12em] text-[#1f2126] shadow-[0_4px_0_#9d6420] transition-[transform,box-shadow,background-color] duration-300 hover:-translate-y-0.5 hover:bg-[#ffca57] hover:shadow-[0_6px_0_#9d6420] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">
              <span>Escolher bebidas</span><span className="grid size-8 place-items-center rounded-full bg-[#1f2126] text-[#f2b63d] transition-transform duration-300 group-hover:translate-x-1"><ArrowDownRight className="size-4" /></span>
            </motion.button>
          </motion.div>
          <motion.div variants={fadeUp} className="mt-3 flex items-center gap-3 text-[10px] font-bold uppercase tracking-[0.2em] text-white/55"><span className="h-px w-8 bg-[#f2b63d]/60" />Entrega no bairro<span className="h-px w-8 bg-[#f2b63d]/60" /></motion.div>
        </div>
      </motion.div>
      {introActive && <IntroOverlay phase={phase === "intro" ? "intro" : "drain"} />}
    </section>
  </MotionConfig>;
}
