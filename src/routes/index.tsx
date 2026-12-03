import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Beer, ChevronRight, Search, Flame, Zap, Wine, CupSoda, Snowflake, Martini, Cigarette, GlassWater } from "lucide-react";
import { ProductCard } from "@/components/app/product-card";
import { ProductModal } from "@/components/app/product-modal";
import { ComboCard } from "@/components/app/combo-card";
import { HeroMotion } from "@/components/HeroMotion";
import { ProductImage } from "@/components/app/product-image";
import { StoreStatusBadge } from "@/components/app/store-status-badge";
import { DeliveryAddressPill } from "@/components/app/delivery-address-pill";
import { useCategories, useActiveProducts, type Category, type Product } from "@/hooks/use-public-products";
import { usePublicCombos } from "@/hooks/use-public-combos";
import { useSpringNavigation } from "@/hooks/use-spring-navigation";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Vizinho Distribuidora — Bebidas geladas no seu bairro" },
      { name: "description", content: "Peça cerveja, energético, destilados e conveniência com entrega rápida." },
      { property: "og:title", content: "Vizinho Distribuidora — Bebidas geladas no seu bairro" },
      { property: "og:description", content: "Peça cerveja, energético, destilados e conveniência com entrega rápida." },
      { property: "og:image", content: "/vizinho-logo.jpg" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const categoryIcons: Record<string, typeof Beer> = {
  "Cerveja Latão": Beer,
  "Cerveja 600ml": Beer,
  "Cerveja 600cml": Beer,
  "Long Neck": Beer,
  Refrigerante: CupSoda,
  Energético: Zap,
  "Gelo e Carvão": Snowflake,
  Whisky: Wine,
  Gin: Martini,
  Vodka: Martini,
  Licor: Martini,
  Vinho: Wine,
  Cachaça: Wine,
  Cigarro: Cigarette,
};

function Index() {
  const [selected, setSelected] = useState<Product | null>(null);
  const [active, setActive] = useState<string>("");
  const [query, setQuery] = useState("");
  const refs = useRef<Partial<Record<string, HTMLElement | null>>>({});
  const navigate = useNavigate();
  const { activeSection, pulseKey, navigateToSection } = useSpringNavigation();

  const { data: categories, isLoading: categoriesLoading } = useCategories();
  const { data: products, isLoading: productsLoading } = useActiveProducts();
  const { data: combos, isLoading: combosLoading } = usePublicCombos();
  const loading = categoriesLoading || productsLoading;

  const heroCombos = (combos ?? []).filter((c) => c.show_in_hero);

  useEffect(() => {
    const obs = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.getAttribute("data-cat") as string)),
      { rootMargin: "-30% 0px -60% 0px" },
    );
    Object.values(refs.current).forEach((el) => el && obs.observe(el));
    return () => obs.disconnect();
  }, []);

  const resetHome = useCallback(() => {
    setQuery("");
    setActive("");
    setSelected(null);
    void navigate({ to: "/" });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [navigate]);

  const goToShowcase = (sectionId: string) => {
    setQuery("");
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => navigateToSection(sectionId, 24));
    });
  };

  useEffect(() => {
    window.addEventListener("vizinho-home-reset", resetHome);
    return () => window.removeEventListener("vizinho-home-reset", resetHome);
  }, [resetHome]);

  const normalizedQuery = query.trim().toLocaleLowerCase("pt-BR");

  const visibleProducts = (category: Category) => {
    const matching = (products ?? []).filter(
      (p) =>
        p.category_id === category.id &&
        !(category.slug === "energetico" && ["bally 2l", "red bull", "red bull energy drink", "monster", "monster energy"].includes(p.name.trim().toLocaleLowerCase("pt-BR"))) &&
        !(category.slug === "cerveja-latao" && ["busca brisa", "skol beats", "skol beats pink lata"].includes(p.name.trim().toLocaleLowerCase("pt-BR"))) &&
        (!normalizedQuery || `${p.name} ${p.description ?? ""} ${p.volume_label ?? ""}`.toLocaleLowerCase("pt-BR").includes(normalizedQuery)),
    );
    return matching;
  };

  const visibleCategories = (categories ?? []).filter((category) => category.slug !== "energetico" || visibleProducts(category).length > 0);
  const hasResults = visibleCategories.some((category) => visibleProducts(category).length > 0);

  const formatBrl = (value: number) => value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  return (
    <main className="mx-auto min-h-screen max-w-2xl pb-32">
      <header className="bg-[#F6F5F2]">
        <HeroMotion onCtaClick={() => goToShowcase("categorias-de-produtos")} />
        <div className="mx-3 mt-3 flex flex-wrap items-center justify-between gap-2 rounded-[1.25rem] border border-[#1f2126]/[0.07] bg-white/80 px-3 py-2.5 shadow-[0_5px_18px_rgba(31,33,38,0.05)] sm:mx-4 sm:px-4">
          <StoreStatusBadge />
          <DeliveryAddressPill />
        </div>
        <div className="mt-4 px-3 pb-4 sm:px-4">
          <label className="flex min-w-0 items-center gap-2 rounded-full border border-[#1f2126]/[0.08] bg-white px-4 py-3 shadow-[0_5px_18px_rgba(31,33,38,0.05)] transition focus-within:border-[#f2b63d] focus-within:ring-2 focus-within:ring-[#f2b63d]/30">
            <Search className="size-4 shrink-0 text-muted-foreground" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Buscar bebidas, gelo, snacks..."
              aria-label="Buscar produtos"
              className="w-full bg-transparent text-sm text-foreground outline-hidden placeholder:text-muted-foreground"
            />
          </label>
        </div>
      </header>

      {!normalizedQuery && (
        <>
          <section id="ofertas-da-semana" className="mt-3 scroll-mt-4">
            <div key={activeSection === "ofertas-da-semana" ? `ofertas-${pulseKey}` : "ofertas-static"} className={activeSection === "ofertas-da-semana" ? "animate-spring-land" : ""}>
              <div className="flex items-end justify-between px-5">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.14em] text-accent-red">Ofertas especiais</p>
                  <h2 className="mt-1 flex items-center gap-2 text-lg font-extrabold text-foreground">
                    <Flame className="size-4 text-accent-red" />
                    <span key={activeSection === "ofertas-da-semana" ? `ofertas-${pulseKey}` : "ofertas"} className={activeSection === "ofertas-da-semana" ? "inline-block animate-section-spring-pulse" : "inline-block"}>Promoção da semana</span>
                  </h2>
                </div>
                <span className="pb-0.5 text-xs font-semibold text-muted-foreground">Deslize para ver</span>
              </div>
              <div className="no-scrollbar mt-3 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-2">
                {(products ?? [])
                  .filter((p) => p.promo_price !== null && p.promo_price > 0 && p.promo_price < p.price)
                  .slice(0, 6)
                  .map((p, index) => (
                    <button key={p.id} style={{ animationDelay: `${index * 65}ms` }} onClick={() => setSelected(p)} className="spring-tactile animate-spring-card relative h-44 w-[82%] shrink-0 snap-start overflow-hidden rounded-[10px] border border-border bg-card text-left shadow-float sm:w-80">
                      <ProductImage src={p.image_url} alt={p.name} className="absolute right-0 top-0 h-full w-[48%]" imgClassName="absolute right-0 top-0 h-full w-[48%] object-cover" rounded="rounded-none" />
                      
                      <div className="relative flex h-full flex-col justify-between p-4">
                        <span className="flex w-fit items-center gap-1 rounded-[6px] bg-accent-red px-2.5 py-1 text-[10px] font-bold uppercase text-accent-red-foreground"><Flame className="size-3" /> Promo</span>
                        <div className="max-w-[50%]">
                          <p className="text-sm font-bold leading-tight text-foreground">{p.name}</p>
                          <p className="mt-1 text-xs font-extrabold tabular-nums text-muted-foreground line-through">{formatBrl(p.price)}</p>
                          <span className="flex items-center justify-between"><span className="text-xl font-extrabold tabular-nums text-foreground">{formatBrl(p.promo_price!)}</span><span className="flex size-8 items-center justify-center rounded-[8px] bg-primary text-primary-foreground"><ChevronRight className="size-4" /></span></span>
                        </div>
                      </div>
                    </button>
                  ))}
              </div>
            </div>
          </section>

          <section id="categorias-de-produtos" className="mt-6 scroll-mt-4">
            <div key={activeSection === "categorias-de-produtos" ? `categorias-${pulseKey}` : "categorias-static"} className={activeSection === "categorias-de-produtos" ? "animate-spring-land" : ""}>
              <div className="flex items-end justify-between px-5">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.14em] text-muted-foreground">Escolha uma categoria</p>
                  <h2 className="mt-1 text-lg font-extrabold text-foreground"><span key={activeSection === "categorias-de-produtos" ? `categorias-${pulseKey}` : "categorias"} className={activeSection === "categorias-de-produtos" ? "inline-block animate-section-spring-pulse" : "inline-block"}>Encontre o seu favorito</span></h2>
                </div>
              </div>
              <div className="no-scrollbar mt-3 flex gap-2.5 overflow-x-auto px-5 pb-2">
                <button type="button" onClick={() => navigate({ to: "/copao" })} className="spring-tactile flex min-w-[116px] flex-col items-center gap-2.5 rounded-[1.1rem] border border-[#1f2126]/[0.08] bg-white px-4 py-3.5 text-foreground shadow-[0_4px_14px_rgba(31,33,38,0.06)] transition-[transform,border-color,background-color] duration-200 hover:-translate-y-0.5 hover:border-[#f2b63d]"><span className="grid size-10 place-items-center rounded-full bg-[#f6f5f2] text-[#8d241d]"><GlassWater className="size-[18px]" strokeWidth={2.2} /></span><span className="whitespace-nowrap text-xs font-bold">Copão</span></button>
                {visibleCategories.filter((category) => category.name !== "Cerveja Garrafa").map((category) => {
                  const Icon = categoryIcons[category.name] ?? Beer;
                  const isActive = active === category.name;
                  return <button key={category.id} aria-pressed={isActive} onClick={() => navigateToSection(`categoria-${category.id}`, 88)} className={`spring-tactile flex min-w-[116px] flex-col items-center gap-2.5 rounded-[1.1rem] border px-4 py-3.5 shadow-[0_4px_14px_rgba(31,33,38,0.06)] transition-[transform,border-color,background-color] duration-200 ${isActive ? "border-[#1f2126] bg-[#1f2126] text-white" : "border-[#1f2126]/[0.08] bg-white text-foreground hover:-translate-y-0.5 hover:border-[#f2b63d]"}`}><span className={`grid size-10 place-items-center rounded-full ${isActive ? "bg-[#f2b63d] text-[#1f2126]" : "bg-[#f6f5f2] text-[#8d241d]"}`}><Icon className="size-[18px]" strokeWidth={2.2} /></span><span className="whitespace-nowrap text-xs font-bold">{category.name}</span></button>;
                })}
              </div>
            </div>
          </section>

          <section id="combos-prontos" className="mt-7 scroll-mt-4">
            <div className="flex items-end justify-between px-5">
              <div><p className="text-xs font-bold uppercase tracking-[0.14em] text-muted-foreground">Para aproveitar mais</p><h2 className="mt-1 text-lg font-extrabold text-foreground">Combos prontos</h2></div>
              <span className="pb-0.5 text-xs font-semibold text-muted-foreground">Deslize para ver</span>
            </div>
            <div className="no-scrollbar mt-3 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-2">
              {combosLoading ? <Skeleton className="h-44 w-[min(88vw,380px)] shrink-0 rounded-[10px]" /> : heroCombos.map((combo) => <ComboCard key={combo.id} combo={combo} className="w-[min(88vw,380px)] shrink-0 snap-start shadow-float" />)}
            </div>
          </section>
        </>
      )}

      <nav className="sticky top-0 z-20 mt-6 border-y border-border bg-card/95 shadow-card backdrop-blur-xl">
        <div className="no-scrollbar flex gap-2 overflow-x-auto px-5 py-3 pl-14">
          <button type="button" onClick={() => navigate({ to: "/copao" })} className="spring-tactile relative shrink-0 rounded-[8px] border border-primary bg-primary px-4 py-2 text-xs font-bold text-primary-foreground">Copão</button>
          {visibleCategories.filter((category) => category.name !== "Cerveja Garrafa").map((c) => (
              <button key={c.id} aria-pressed={active === c.name} onClick={() => navigateToSection(`categoria-${c.id}`, 88)} className="spring-tactile relative shrink-0 rounded-[8px] border border-border bg-background px-4 py-2 text-xs font-bold text-muted-foreground aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground">{c.name}</button>
            ))}
        </div>
      </nav>

      <div className="space-y-8 px-5 pt-5">
        {loading ? (
          <div className="space-y-8">
            {(categories ?? []).map((c) => <section key={c.id} id={`categoria-${c.id}`} data-cat={c.name} ref={(el) => { refs.current[c.name] = el; }} className="scroll-mt-20"><div className="mb-3 flex items-baseline justify-between"><Skeleton className="h-5 w-32" /><Skeleton className="h-4 w-20" /></div><div className="grid gap-3 sm:grid-cols-2">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-48 w-full rounded-[10px]" />)}</div></section>)}
          </div>
        ) : (
          <>
            {visibleCategories.map((c) => {
              const items = visibleProducts(c);
              if (!items.length) return null;
              return <section key={c.id} id={`categoria-${c.id}`} data-cat={c.name} ref={(el) => { refs.current[c.name] = el; }} className="scroll-mt-20"><div className="mb-3 flex items-baseline justify-between"><h2 className="text-base font-extrabold text-foreground"><span key={activeSection === `categoria-${c.id}` ? `${c.id}-${pulseKey}` : c.id} className={activeSection === `categoria-${c.id}` ? "inline-block animate-section-spring-pulse" : "inline-block"}>{c.name}</span></h2><span className="text-xs text-muted-foreground">{items.length} {items.length === 1 ? "produto" : "produtos"}</span></div><div key={`${c.id}-${query}`} className="grid gap-3 sm:grid-cols-2">{items.map((p) => <ProductCard key={p.id} product={p} onOpen={() => setSelected(p)} />)}</div></section>;
            })}
            {!hasResults && <div className="rounded-[10px] border border-border bg-card px-5 py-10 text-center shadow-card"><Search className="mx-auto size-6 text-muted-foreground" /><p className="mt-3 font-bold text-foreground">Nenhum item encontrado por aqui</p><p className="mt-1 text-sm text-muted-foreground">Tente buscar por outro nome ou categoria.</p>{normalizedQuery && <button type="button" onClick={() => setQuery("")} className="mt-3 inline-flex items-center gap-1.5 rounded-[8px] border border-border bg-background px-3 py-2 text-xs font-semibold text-foreground">Limpar busca</button>}</div>}
          </>
        )}
      </div>
      <ProductModal product={selected} onClose={() => setSelected(null)} onSelect={setSelected} />
    </main>
  );
}
