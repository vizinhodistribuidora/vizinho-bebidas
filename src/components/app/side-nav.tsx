import * as Dialog from "@radix-ui/react-dialog";
import { Link, useRouterState } from "@tanstack/react-router";
import { AnimatePresence, motion, useAnimationControls, useReducedMotion, useScroll, useSpring, useTransform, useVelocity } from "framer-motion";
import { ChevronRight, GlassWater, Heart, History, Layers, Lock, PartyPopper, Sparkles, User, Volume2, VolumeX, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useActiveProducts } from "@/hooks/use-public-products";
import { BANG, SPRING, tap } from "@/lib/motion";
import { readLastOrder } from "@/lib/last-order";
import { getPriceDisplay, isSoldOut } from "@/lib/product-utils";
import { isSoundMuted, playBottleClink, setSoundMuted } from "@/lib/sound";
import { useCart } from "./cart-context";
import { Logo } from "./logo";
import { StoreStatusBadge } from "./store-status-badge";

const HIDDEN_BUTTON_ROUTES = ["/checkout", "/montar-combo"];
const PULSE_EVERY_MS = 6000;
const SCROLL_IDLE_MS = 180;

const container = { hidden: {}, show: { transition: { staggerChildren: 0.06, delayChildren: 0.12 } } };
const rise = { hidden: { opacity: 0, x: -18 }, show: { opacity: 1, x: 0, transition: SPRING } };

const links = [
  { to: "/copao", label: "Copão", icon: GlassWater },
  { to: "/combos", label: "Combos Prontos", icon: Layers },
  { to: "/novidades", label: "Novidades", icon: Sparkles },
] as const;

const rowClass = "flex w-full items-center gap-3 rounded-[10px] border border-border bg-card px-4 py-3.5 text-left text-sm font-bold text-[#1f2126] shadow-card transition-colors hover:border-[#f2b63d]";

function FloatingButton({ onOpen, drawerOpen }: { onOpen: () => void; drawerOpen: boolean }) {
  const reduce = useReducedMotion();
  const [scrolling, setScrolling] = useState(false);
  const scrollingRef = useRef(false);
  const pulse = useAnimationControls();
  const tilt = useAnimationControls();
  const { scrollY } = useScroll();
  const velocity = useVelocity(scrollY);
  const drift = useSpring(useTransform(velocity, [-2400, 0, 2400], [10, 0, -10]), { stiffness: 90, damping: 18 });

  useEffect(() => {
    let timer: number | undefined;
    const onScroll = () => {
      scrollingRef.current = true;
      setScrolling(true);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => { scrollingRef.current = false; setScrolling(false); }, SCROLL_IDLE_MS);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => { window.removeEventListener("scroll", onScroll); window.clearTimeout(timer); };
  }, []);

  useEffect(() => {
    if (reduce || drawerOpen) return;
    const id = window.setInterval(() => {
      if (scrollingRef.current) return;
      void pulse.start({ scale: [1, 1.1, 1], transition: { duration: 0.5, ease: "easeInOut" } });
      void tilt.start({ rotate: [0, -10, 10, 0], transition: { duration: 0.5, ease: "easeInOut" } });
    }, PULSE_EVERY_MS);
    return () => window.clearInterval(id);
  }, [reduce, drawerOpen, pulse, tilt]);

  return (
    <motion.div
      animate={{ scale: scrolling && !reduce ? 0.85 : 1, opacity: scrolling && !reduce ? 0.65 : 1 }}
      transition={{ type: "spring", stiffness: 140, damping: 18 }}
      style={{ y: reduce ? 0 : drift }}
      className="fixed bottom-[calc(6rem+env(safe-area-inset-bottom))] left-3 z-40"
    >
      <motion.button
        type="button"
        aria-label="Abrir menu"
        onClick={onOpen}
        animate={pulse}
        {...tap}
        className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-[#1f2126] bg-[#f2b63d] shadow-[3px_3px_0px_#1f2126] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1f2126] focus-visible:ring-offset-2"
      >
        <motion.span animate={tilt} className="relative block size-7 overflow-hidden">
          <img src="/beer-mug-icon.jpg" alt="" className="absolute left-1/2 top-1/2 size-14 max-w-none -translate-x-1/2 -translate-y-1/2 object-cover mix-blend-multiply" />
        </motion.span>
      </motion.button>
    </motion.div>
  );
}

export function SideNav() {
  const [open, setOpen] = useState(false);
  const [muted, setMuted] = useState(false);
  const [hasHistory, setHasHistory] = useState(false);
  const reduce = useReducedMotion();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { add, setOpen: setCartOpen } = useCart();
  const products = useActiveProducts();
  const cartTimer = useRef<number | undefined>(undefined);

  useEffect(() => { setMuted(isSoundMuted()); }, []);
  useEffect(() => { if (open) setHasHistory(readLastOrder().length > 0); }, [open]);
  useEffect(() => () => window.clearTimeout(cartTimer.current), []);

  const openDrawer = () => {
    setOpen(true);
    playBottleClink();
  };

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    setSoundMuted(next);
    if (!next) playBottleClink();
  };

  const repeatLastOrder = () => {
    const catalog = products.data;
    if (!catalog) { toast.error("Aguarde o catálogo carregar e tente novamente."); return; }
    let added = 0;
    for (const line of readLastOrder()) {
      const product = catalog.find((row) => row.id === line.id);
      if (!product || isSoldOut(product)) continue;
      const temperature = product.temperature_mode === "always_cold" ? "cold" : product.temperature_mode === "none" ? "none" : line.temperature === "ambient" ? "ambient" : product.stock_cold > 0 ? "cold" : "ambient";
      const stock = temperature === "cold" ? product.stock_cold : product.stock_ambient;
      const quantity = Math.min(line.quantity, stock);
      if (quantity <= 0) continue;
      const hasBottle = product.is_returnable ? line.has_bottle : true;
      const flavorAvailable = !line.flavor || product.flavors.some((option) => option.name === line.flavor && option.available);
      if (product.flavor_mode === "multiple" && (!line.flavor || !flavorAvailable)) continue;
      const deposit = product.is_returnable && !hasBottle ? product.bottle_deposit_price ?? 0 : 0;
      const ok = add({ id: product.id, name: product.name, price: getPriceDisplay(product).price + deposit, temperature, is_returnable: product.is_returnable, has_bottle: hasBottle, ...(line.flavor ? { flavor: line.flavor } : {}) }, quantity);
      if (ok) added += 1;
    }
    setOpen(false);
    if (added === 0) { toast.error("Os itens do último pedido não estão disponíveis agora."); return; }
    toast.success("Último pedido adicionado à sacola.");
    window.clearTimeout(cartTimer.current);
    cartTimer.current = window.setTimeout(() => setCartOpen(true), 220);
  };

  return (
    <>
      {!HIDDEN_BUTTON_ROUTES.includes(pathname) && <FloatingButton onOpen={openDrawer} drawerOpen={open} />}
      <Dialog.Root open={open} onOpenChange={setOpen}>
        <AnimatePresence>
          {open && (
            <Dialog.Portal forceMount>
              <Dialog.Overlay asChild forceMount>
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.18 }}
                  className="fixed inset-0 z-50 bg-[#1f2126]/70"
                />
              </Dialog.Overlay>
              <Dialog.Content asChild forceMount>
                <motion.div
                  initial={{ x: "-100%" }}
                  animate={{ x: 0 }}
                  exit={{ x: "-100%", transition: { duration: 0.2, ease: "easeIn" } }}
                  transition={reduce ? { duration: 0 } : BANG}
                  style={{ width: "calc(min(82vw, 20rem) + 24px)" }}
                  className="fixed inset-y-0 left-[-24px] z-50 flex flex-col bg-background pl-6 outline-none"
                >
                  <Dialog.Title className="sr-only">Menu</Dialog.Title>
                  <Dialog.Description className="sr-only">Navegação do app</Dialog.Description>

                  <header className="bg-[#1f2126] px-5 pb-4 pt-5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="rounded-[10px] bg-white"><Logo onClick={() => setOpen(false)} /></div>
                      <div className="flex items-center gap-1.5">
                        <motion.button type="button" {...tap} onClick={toggleMute} aria-label={muted ? "Ativar som" : "Desativar som"} aria-pressed={muted} className="flex size-9 items-center justify-center rounded-[8px] border border-white/20 text-white hover:bg-white/10">
                          {muted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
                        </motion.button>
                        <Dialog.Close asChild>
                          <motion.button type="button" {...tap} aria-label="Fechar menu" className="flex size-9 items-center justify-center rounded-[8px] border border-white/20 text-white hover:bg-white/10">
                            <X className="size-5" />
                          </motion.button>
                        </Dialog.Close>
                      </div>
                    </div>
                    <div className="mt-3 flex"><StoreStatusBadge /></div>
                  </header>

                  <motion.nav variants={container} initial={reduce ? false : "hidden"} animate="show" className="flex flex-1 flex-col gap-3 overflow-y-auto p-4">
                    <motion.div variants={rise}>
                      <motion.div {...tap}>
                        <Link to="/montar-combo" onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-[10px] border-2 border-[#1f2126] bg-[#f2b63d] p-4 shadow-[4px_4px_0px_#1f2126]">
                          <span className="flex size-11 shrink-0 items-center justify-center rounded-[10px] bg-[#1f2126] text-[#f2b63d]"><PartyPopper className="size-6" /></span>
                          <span className="min-w-0 flex-1">
                            <span className="block text-lg font-black leading-tight text-[#1f2126]">Monte seu Combo</span>
                            <span className="mt-0.5 block text-xs font-semibold leading-snug text-[#1f2126]/80">Destilado, energético e gelo em três etapas</span>
                          </span>
                          <ChevronRight className="size-5 shrink-0 text-[#1f2126]" />
                        </Link>
                      </motion.div>
                    </motion.div>

                    <div className="mt-1 flex flex-col gap-2">
                      {links.map(({ to, label, icon: Icon }) => (
                        <motion.div key={to} variants={rise}>
                          <Link to={to} onClick={() => setOpen(false)} className={rowClass}>
                            <Icon className="size-5 text-[#1f2126]" /><span className="flex-1">{label}</span><ChevronRight className="size-4 text-muted-foreground" />
                          </Link>
                        </motion.div>
                      ))}
                      {hasHistory && (
                        <motion.div variants={rise}>
                          <button type="button" onClick={repeatLastOrder} className={rowClass}>
                            <History className="size-5 text-[#1f2126]" /><span className="flex-1">Repetir Último Pedido</span><ChevronRight className="size-4 text-muted-foreground" />
                          </button>
                        </motion.div>
                      )}
                      <motion.div variants={rise}>
                        <Link to="/curtidos" onClick={() => setOpen(false)} className={rowClass}>
                          <Heart className="size-5 text-[#1f2126]" /><span className="flex-1">Produtos curtidos</span><ChevronRight className="size-4 text-muted-foreground" />
                        </Link>
                      </motion.div>
                      <motion.div variants={rise}>
                        <Link to="/perfil" onClick={() => setOpen(false)} className={rowClass}>
                          <User className="size-5 text-[#1f2126]" /><span className="flex-1">Meus Dados</span><ChevronRight className="size-4 text-muted-foreground" />
                        </Link>
                      </motion.div>
                    </div>
                  </motion.nav>

                  <footer className="border-t border-border p-3">
                    <Link to="/admin" onClick={() => setOpen(false)} className="flex items-center gap-2 rounded-[8px] px-3 py-2.5 text-xs font-semibold text-muted-foreground hover:text-foreground">
                      <Lock className="size-3.5" /> Área do Lojista
                    </Link>
                  </footer>
                </motion.div>
              </Dialog.Content>
            </Dialog.Portal>
          )}
        </AnimatePresence>
      </Dialog.Root>
    </>
  );
}
