import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, ArrowUpDown, Beer, ChevronRight, MapPin, Search, Flame, Sparkles, Wine, Zap, ShoppingBasket } from "lucide-react";
import { ProductCard } from "@/components/app/product-card";
import { ProductModal } from "@/components/app/product-modal";
import { ComboCard } from "@/components/app/combo-card";
import { Logo } from "@/components/app/logo";
import { ProductImage } from "@/components/app/product-image";
import { StoreStatusBadge } from "@/components/app/store-status-badge";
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
  "Cerveja Garrafa": Beer,
  Refrigerante: Beer,
  Energético: Zap,
  "Gelo e Carvão": ShoppingBasket,
  Whisky: Wine,
  Gin: Wine,
  Vodka: Wine,
  Licor: Wine,
  Vinho: Wine,
  Cachaça: Wine,
  Cigarro: ShoppingBasket,
};

function Index() {
  const [selected, setSelected] = useState<Product | null>(null);
  const [active, setActive] = useState<string>("");
  const [query, setQuery] = useState("");
  const [sortPrice, setSortPrice] = useState(false);
  const refs = useRef<Partial<Record<string, HTMLElement | null>>>({});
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

  const normalizedQuery = query.trim().toLocaleLowerCase("pt-BR");

  const visibleProducts = (category: Category) => {
    const matching = (products ?? []).filter(
      (p) =>
        p.category_id === category.id &&
        (!normalizedQuery || `${p.name} ${p.description ?? ""} ${p.volume_label ?? ""}`.toLocaleLowerCase("pt-BR").includes(normalizedQuery)),
    );
    return sortPrice ? [...matching].sort((a, b) => a.price - b.price) : matching;
  };

  const hasResults = (categories ?? []).some((category) => visibleProducts(category).length > 0);

  const formatBrl = (value: number) => value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  return (
    <main className="mx-auto min-h-screen max-w-2xl pb-32">
      <header className="px-3 pb-4 pt-3 sm:px-4">
        <section className="relative isolate overflow-hidden rounded-[18px] border border-white/10 bg-[#211013] px-5 pb-6 pt-4 text-white shadow-[0_18px_50px_-24px_rgba(53,12,21,0.55)] sm:px-7 sm:pb-8">
          <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-24 -z-10 size-72 rounded-full bg-[radial-gradient(circle,rgba(221,165,76,0.30)_0%,rgba(137,54,39,0.14)_38%,transparent_72%)] blur-2xl" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-40 -left-24 -z-10 size-80 rounded-full bg-[radial-gradient(circle,rgba(116,30,42,0.65)_0%,transparent_70%)] blur-2xl" />
          <div className="flex items-center justify-between gap-3">
            <div className="rounded-[10px] bg-card p-1 shadow-[0_6px_20px_-10px_rgba(0,0,0,0.5)]"><Logo /></div>
            <div className="flex flex-col items-end gap-2">
              <StoreStatusBadge />
              <span className="flex min-w-0 items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.06] px-3 py-2 text-[11px] font-semibold text-white/80 backdrop-blur-md">
                <MapPin className="size-3.5 shrink-0 text-[#e6bd75]" /><span className="truncate">Rua das Flores, 120</span>
              </span>
            </div>
          </div>
          <div className="mt-6 max-w-lg">
            <p className="inline-flex items-center gap-2 rounded-full border border-[#e6bd75]/25 bg-[#e6bd75]/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-[#f0d39d]">
              <Sparkles className="size-3" /> Seu bairro, do seu jeito
            </p>
            <h1 className="mt-4 text-[2rem] font-extrabold leading-[1.08] tracking-[-0.045em] text-white sm:text-[2.75rem]">
              O brinde perfeito para <span className="bg-gradient-to-r from-[#f5dcae] via-[#e8bd72] to-[#c9934c] bg-clip-text text-transparent">o seu momento.</span>
            </h1>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-white/65 sm:text-[15px]">Bebidas geladas e conveniência, entregues com rapidez aí na sua porta.</p>
            <div className="mt-5 flex flex-wrap gap-2.5">
              <button type="button" onClick={() => navigateToSection("ofertas-da-semana", 24)} className="spring-tactile group inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#f0d39d] to-[#d9ad65] px-5 py-3 text-xs font-extrabold text-[#291912] shadow-[0_8px_24px_-10px_rgba(230,189,117,0.8)] transition hover:shadow-[0_12px_28px_-10px_rgba(230,189,117,0.8)]">
                Ver ofertas <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
              </button>
              <button type="button" onClick={() => navigateToSection("categorias-de-produtos", 24)} className="spring-tactile rounded-full border border-white/15 bg-white/[0.06] px-5 py-3 text-xs font-bold text-white/90 backdrop-blur-md hover:border-white/30 hover:bg-white/10">
                Explorar categorias
              </button>
            </div>
          </div>
          <div aria-hidden="true" className="pointer-events-none absolute bottom-4 right-5 hidden h-28 w-28 items-center justify-center rounded-full border border-[#e6bd75]/10 sm:flex">
            <div className="absolute inset-2 rounded-full border border-[#e6bd75]/15" />
            <div className="absolute inset-5 rounded-full border border-[#e6bd75]/20" />
            <div className="size-3 rounded-full bg-[#e6bd75] shadow-[0_0_24px_8px_rgba(230,189,117,0.35)]" />
          </div>
        </section>
        <div className="mt-4 flex gap-2">
          <label className="flex min-w-0 flex-1 items-center gap-2 rounded-[10px] border border-border bg-card px-3.5 py-3 shadow-card focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/30">
            <Search className="size-4 shrink-0 text-muted-foreground" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Buscar bebidas, gelo, snacks..."
              aria-label="Buscar produtos"
              className="w-full bg-transparent text-sm text-foreground outline-hidden placeholder:text-muted-foreground"
            />
          </label>
          <button
            type="button"
            aria-label={sortPrice ? "Ordenar por destaque" : "Ordenar por menor preço"}
            onClick={() => setSortPrice((current) => !current)}
            className={`flex size-12 shrink-0 items-center justify-center rounded-[10px] border font-bold shadow-card transition-colors ${
              sortPrice ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-foreground"
            }`}
          >
            <ArrowUpDown className="size-4" />
          </button>
        </div>
        {sortPrice && <p className="mt-2 px-1 text-xs font-semibold text-muted-foreground">Produtos ordenados pelo menor preço.</p>}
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
                  <button
                    key={p.id}
                    style={{ animationDelay: `${index * 65}ms` }}
                    onClick={() => setSelected(p)}
                    className="spring-tactile animate-spring-card relative h-44 w-[82%] shrink-0 snap-start overflow-hidden rounded-[10px] border border-border bg-card text-left shadow-float sm:w-80"
                  >
                    <ProductImage
                      src={p.image_url}
                      alt={p.name}
                      className="absolute right-0 top-0 h-full w-[56%]"
                      imgClassName="absolute right-0 top-0 h-full w-[56%] object-cover"
                      rounded="rounded-none"
                    />
                    <div className="absolute inset-0 bg-linear-to-r from-card via-card/95 via-45% to-transparent" />
                    <div className="relative flex h-full flex-col justify-between p-4">
                      <span className="flex w-fit items-center gap-1 rounded-[6px] bg-accent-red px-2.5 py-1 text-[10px] font-bold uppercase text-accent-red-foreground">
                        <Sparkles className="size-3" /> Promo
                      </span>
                      <div className="max-w-[65%]">
                        <p className="text-sm font-bold leading-tight text-foreground">{p.name}</p>
                        <p className="mt-1 text-xs text-muted-foreground line-through">{formatBrl(p.price)}</p>
                        <span className="flex items-center justify-between">
                          <span className="text-xl font-extrabold text-foreground">{formatBrl(p.promo_price!)}</span>
                          <span className="flex size-8 items-center justify-center rounded-[8px] bg-primary text-primary-foreground">
                            <ChevronRight className="size-4" />
                          </span>
                        </span>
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
                <h2 className="mt-1 text-lg font-extrabold text-foreground">
                  <span key={activeSection === "categorias-de-produtos" ? `categorias-${pulseKey}` : "categorias"} className={activeSection === "categorias-de-produtos" ? "inline-block animate-section-spring-pulse" : "inline-block"}>Encontre o seu favorito</span>
                </h2>
              </div>
            </div>
            <div className="no-scrollbar mt-3 flex gap-2.5 overflow-x-auto px-5 pb-2">
              {categories?.map((category) => {
                const Icon = categoryIcons[category.name] ?? Beer;
                const isActive = active === category.name;
                return (
                  <button
                    key={category.id}
                    aria-pressed={isActive}
                    onClick={() => navigateToSection(`categoria-${category.id}`, 88)}
                    className={`spring-tactile flex min-w-[108px] flex-col items-center gap-2 rounded-[10px] border px-4 py-3 shadow-card ${
                      isActive ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-foreground hover:border-primary/70"
                    }`}
                  >
                    <Icon className="size-5" />
                    <span className="whitespace-nowrap text-xs font-bold">{category.name}</span>
                  </button>
                );
              })}
            </div>
            </div>
          </section>

          <section className="mt-7">
                      <div className="flex items-end justify-between px-5">
                        <div>
                          <p className="text-xs font-bold uppercase tracking-[0.14em] text-muted-foreground">Para aproveitar mais</p>
                          <h2 className="mt-1 text-lg font-extrabold text-foreground">Combos prontos</h2>
                        </div>
                        <span className="pb-0.5 text-xs font-semibold text-muted-foreground">Deslize para ver</span>
                      </div>
                      <div className="no-scrollbar mt-3 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-2">
                        {heroCombos?.map((c) => <ComboCard key={c.id} combo={c} className="w-[min(88vw,380px)] shrink-0 snap-start shadow-float" />)}
                      </div>
                    </section>
        </>
      )}

      <nav className="sticky top-0 z-20 mt-6 border-y border-border bg-card/95 shadow-card backdrop-blur-xl">
        <div className="no-scrollbar flex gap-2 overflow-x-auto px-5 py-3 pl-14">
          {categories?.map((c) => (
            <button
              key={c.id}
              aria-pressed={active === c.name}
              onClick={() => navigateToSection(`categoria-${c.id}`, 88)}
              className="spring-tactile relative shrink-0 rounded-[8px] border border-border bg-background px-4 py-2 text-xs font-bold text-muted-foreground aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground"
            >
              {c.name}
            </button>
          ))}
        </div>
      </nav>

      <div className="space-y-8 px-5 pt-5">
        {loading ? (
          <div className="space-y-8">
            {(categories ?? []).map((c) => (
              <section key={c.id} id={`categoria-${c.id}`} data-cat={c.name} ref={(el) => { refs.current[c.name] = el; }} className="scroll-mt-20">
                <div className="mb-3 flex items-baseline justify-between">
                  <Skeleton className="h-5 w-32" />
                  <Skeleton className="h-4 w-20" />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <Skeleton key={i} className="h-48 w-full rounded-[10px]" />
                  ))}
                </div>
              </section>
            ))}
          </div>
        ) : (
          <>
            {(categories ?? []).map((c) => {
              const items = visibleProducts(c);
              if (!items.length) return null;
              return (
                <section key={c.id} id={`categoria-${c.id}`} data-cat={c.name} ref={(el) => { refs.current[c.name] = el; }} className="scroll-mt-20">
                  <div className="mb-3 flex items-baseline justify-between">
                    <h2 className="text-base font-extrabold text-foreground">
                      <span key={activeSection === `categoria-${c.id}` ? `${c.id}-${pulseKey}` : c.id} className={activeSection === `categoria-${c.id}` ? "inline-block animate-section-spring-pulse" : "inline-block"}>{c.name}</span>
                    </h2>
                    <span className="text-xs text-muted-foreground">{items.length} {items.length === 1 ? "produto" : "produtos"}</span>
                  </div>
                  <div key={`${c.id}-${query}-${sortPrice}`} className="grid gap-3 sm:grid-cols-2">
                    {items.map((p, index) => <ProductCard key={p.id} product={p} onOpen={() => setSelected(p)} animationIndex={index} />)}
                  </div>
                </section>
              );
            })}
            {!hasResults && (
              <div className="rounded-[10px] border border-border bg-card px-5 py-10 text-center shadow-card">
                <Search className="mx-auto size-6 text-muted-foreground" />
                <p className="mt-3 font-bold text-foreground">Nenhum item encontrado por aqui</p>
                <p className="mt-1 text-sm text-muted-foreground">Tente buscar por outro nome ou categoria.</p>
                {normalizedQuery && (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    className="mt-3 inline-flex items-center gap-1.5 rounded-[8px] border border-border bg-background px-3 py-2 text-xs font-semibold text-foreground"
                  >
                    Limpar busca
                  </button>
                )}
              </div>
            )}
          </>
        )}
      </div>

      <ProductModal product={selected} onClose={() => setSelected(null)} onSelect={setSelected} />
    </main>
  );
}