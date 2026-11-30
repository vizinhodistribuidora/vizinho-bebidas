import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { motion, MotionConfig, type Variants } from "framer-motion";
import { ArrowDown, Check, MapPin, Smartphone } from "lucide-react";
import { StoreStatusBadge } from "@/components/app/store-status-badge";

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const HEAVY_SPRING = { type: "spring", stiffness: 420, damping: 28, mass: 1.1 } as const;
const LOGO_SRC = "/logo-vizinho.png";
const LOGO_LAYOUT_ID = "vizinho-hero-logo";
const SEEN_KEY = "vizinho_intro_seen";
const ACT2_AT_MS = 1450;
const ACT2_DURATION_MS = 250;

type Phase = "intro" | "drain" | "final";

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
    // A abertura continua funcionando sem sessionStorage.
  }
}

const reveal: Variants = {
  hidden: { y: 18, opacity: 0 },
  show: { y: 0, opacity: 1, transition: { duration: 0.42, ease: EASE } },
};

function LogoImage({ alt }: { alt: string }) {
  return <img src={LOGO_SRC} alt={alt} draggable={false} fetchPriority="high" className="block h-auto w-full object-contain" />;
}

function IntroOverlay() {
  return (
    <motion.div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 grid place-items-center overflow-hidden bg-[#1f2126]"
      initial={{ opacity: 1 }}
      animate={{ opacity: [1, 1, 0] }}
      transition={{ delay: 0, duration: 1.5, times: [0, 0.84, 1], ease: EASE }}
      onAnimationComplete={() => markSeen()}
    >
      <motion.span
        layoutId={LOGO_LAYOUT_ID}
        className="relative z-10 block w-[min(66vw,18rem)]"
        initial={{ scale: 1.35, rotate: -7 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={HEAVY_SPRING}
      >
        <LogoImage alt="" />
      </motion.span>
      <motion.span
        className="absolute left-1/2 top-1/2 h-1.5 w-[min(72vw,24rem)] -translate-x-1/2 -translate-y-1/2 -rotate-12 bg-[#f2b63d]"
        initial={{ scaleX: 0, opacity: 0 }}
        animate={{ scaleX: [0, 1, 1, 0], opacity: [0, 1, 1, 0] }}
        transition={{ duration: 1.15, times: [0, 0.25, 0.8, 1], ease: EASE }}
      />
      <motion.span
        className="absolute left-1/2 top-1/2 h-1.5 w-[min(72vw,24rem)] -translate-x-1/2 -translate-y-1/2 rotate-12 bg-[#ff0000]"
        initial={{ scaleX: 0, opacity: 0 }}
        animate={{ scaleX: [0, 1, 1, 0], opacity: [0, 1, 1, 0] }}
        transition={{ delay: 0.12, duration: 1.15, times: [0, 0.25, 0.8, 1], ease: EASE }}
      />
    </motion.div>
  );
}

export function HeroMotion({ onCtaClick }: { onCtaClick?: () => void }) {
  const [phase, setPhase] = useState<Phase>("intro");

  useLayoutEffect(() => {
    if (readSeen() || window.matchMedia("(prefers-reduced-motion: reduce)").matches) setPhase("final");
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
  const container = useMemo<Variants>(() => ({
    hidden: {},
    show: { transition: { delayChildren: phase === "drain" ? 0.12 : 0.04, staggerChildren: 0.08 } },
  }), [phase]);

  const replayIntro = () => {
    if (phase !== "final") return;
    window.scrollTo({ top: 0, behavior: "smooth" });
    setPhase("intro");
  };

  const handleCta = () => {
    if (onCtaClick) {
      onCtaClick();
      return;
    }
    document.getElementById("categorias-de-produtos")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <MotionConfig reducedMotion="user">
      <section aria-label="Vizinho Distribuidora" className="relative isolate overflow-hidden bg-[#1f2126] text-white">
        <motion.div aria-hidden="true" initial={{ x: "22%" }} animate={{ x: 0 }} transition={{ duration: 0.8, ease: EASE }} className="pointer-events-none absolute -right-16 top-12 h-28 w-[72%] -rotate-12 border-y-[10px] border-[#ff0000] opacity-90 sm:right-[-8%] sm:w-[62%]" />
        <motion.div aria-hidden="true" initial={{ x: "-24%" }} animate={{ x: 0 }} transition={{ delay: 0.12, duration: 0.75, ease: EASE }} className="pointer-events-none absolute -left-24 bottom-20 h-20 w-[70%] rotate-[-12deg] bg-[#f2b63d] sm:-left-20 sm:w-[54%]" />
        <motion.div aria-hidden="true" initial={{ rotate: 34, scale: 0.8 }} animate={{ rotate: 12, scale: 1 }} transition={{ delay: 0.18, ...HEAVY_SPRING }} className="pointer-events-none absolute right-7 top-8 size-16 border-[5px] border-[#f2b63d] sm:right-12 sm:top-10 sm:size-20" />

        <motion.div
          className="relative mx-auto flex min-h-[590px] max-w-2xl flex-col px-6 pb-8 pt-7 sm:min-h-[620px] sm:px-10 sm:pb-10 sm:pt-8"
          variants={container}
          initial="hidden"
          animate={ready ? "show" : "hidden"}
        >
          <div className="relative z-10 flex justify-center">
            {phase !== "intro" && (
              <motion.button
                type="button"
                onClick={replayIntro}
                aria-label="Rever abertura da Vizinho Distribuidora"
                className="block w-[min(52vw,13rem)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#f2b63d] sm:w-[14rem]"
                whileTap={{ scale: 0.96 }}
                transition={HEAVY_SPRING}
              >
                <LogoImage alt="Vizinho Distribuidora" />
              </motion.button>
            )}
          </div>

          <div className="relative z-10 mt-auto pt-14">
            <motion.div variants={reveal} className="mb-4 flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.16em] text-[#f2b63d] sm:text-sm">
              <span aria-hidden="true" className="h-1 w-8 bg-[#ff0000]" />
              Vizinho, pode chegar
            </motion.div>
            <h1 className="max-w-[13ch] text-balance text-[clamp(2.6rem,11vw,5.2rem)] font-black uppercase leading-[0.88] tracking-[-0.055em]">
              <motion.span variants={reveal} className="block">Bateu a sede?</motion.span>
              <motion.span variants={reveal} className="mt-2 block text-[#f2b63d]">Chama o Vizinho.</motion.span>
            </h1>

            <motion.p variants={reveal} className="mt-5 max-w-[35ch] text-base font-semibold leading-relaxed text-white/90 sm:text-lg">
              Sua próxima bebida favorita está mais perto do que parece.
            </motion.p>

            <motion.ul variants={reveal} className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-xs font-bold text-white sm:text-sm">
              <li className="inline-flex items-center gap-1.5"><Check className="size-4 text-[#f2b63d]" />Bebidas e conveniência</li>
              <li className="inline-flex items-center gap-1.5"><MapPin className="size-4 text-[#f2b63d]" />Entrega no seu bairro</li>
              <li className="inline-flex items-center gap-1.5"><Smartphone className="size-4 text-[#f2b63d]" />Pedido pelo celular</li>
            </motion.ul>

            <motion.div variants={reveal} className="mt-7 flex flex-wrap items-end justify-between gap-4">
              <motion.button
                type="button"
                onClick={handleCta}
                whileTap={{ scale: 0.96 }}
                transition={HEAVY_SPRING}
                className="group inline-flex min-h-14 items-center gap-4 bg-[#f2b63d] px-5 py-3 text-sm font-black uppercase tracking-wide text-[#1f2126] shadow-[5px_5px_0_#ff0000] transition-[translate,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-[7px_7px_0_#ff0000] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white sm:px-7 sm:text-base"
              >
                Escolher minha bebida
                <ArrowDown className="size-4 transition-transform duration-200 group-hover:translate-y-1" />
              </motion.button>
              <StoreStatusBadge variant="hero" />
            </motion.div>
          </div>
        </motion.div>
        {introActive && <IntroOverlay />}
      </section>
    </MotionConfig>
  );
}
