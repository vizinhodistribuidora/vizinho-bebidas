import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { ArrowLeft, Package, ClipboardList, Palette, Settings, LogOut, Sparkles, Store, ShoppingCart, ReceiptText, Tags } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { AdminLogin } from "@/components/app/admin-login";
import { InventoryList } from "@/components/app/inventory-list";
import { CategoryManagement } from "@/components/app/category-management";
import { AdminCombos } from "@/components/app/admin-combos";
import { PhysicalStore } from "@/components/app/physical-store";
import { CreditAccounts } from "@/components/app/credit-accounts";
import { SupplierBills } from "@/components/app/supplier-bills";
import { CashSummary } from "@/components/app/cash-summary";
import { AdminOrders } from "@/components/app/admin-orders";
import { useAdminSession } from "@/hooks/use-admin-session";
import { useOrders } from "@/hooks/use-orders";
import { useStoreSettings } from "@/hooks/use-store-settings";
import { brl } from "@/lib/format";
import { HoursModeModal } from "@/components/app/admin-settings/hours-mode-modal";
import { DeliveryAreaModal } from "@/components/app/admin-settings/delivery-area-modal";
import { DeliveryFeeModal } from "@/components/app/admin-settings/delivery-fee-modal";
import { PaymentMethodsModal } from "@/components/app/admin-settings/payment-methods-modal";
import { EnergeticoSaboresAdmin } from "@/components/app/energetico-sabores-admin";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Vizinho Distribuidora — Área do Lojista" },
      { name: "description", content: "Painel de pedidos, estoque, combos, loja física e vitrine da Vizinho Distribuidora." },
      { property: "og:title", content: "Vizinho Distribuidora — Área do Lojista" },
      { property: "og:description", content: "Painel de pedidos, estoque, combos, loja física e vitrine da Vizinho Distribuidora." },
      { property: "og:image", content: "/vizinho-logo.jpg" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Admin,
});

const tabs = [
  { v: "pedidos", label: "Pedidos", icon: ClipboardList },
  { v: "estoque", label: "Estoque", icon: Package },
  { v: "categorias", label: "Categorias", icon: Tags },
  { v: "sabores-energeticos", label: "Sabores", icon: Sparkles },
  { v: "combos", label: "Combos", icon: Sparkles },
  { v: "loja-fisica", label: "Loja Física", icon: Store },
  { v: "fiado", label: "Fiado", icon: ShoppingCart },
  { v: "contas", label: "Contas", icon: ReceiptText },
  { v: "curadoria", label: "Curadoria de Imagens", icon: Palette },
  { v: "config", label: "Configurações", icon: Settings },
] as const;

function Admin() {
  const [activeTab, setActiveTab] = useState("pedidos");
  const [metricsPeriod, setMetricsPeriod] = useState<"today" | "week" | "month">("today");
  const [configModals, setConfigModals] = useState<{
    hours: boolean;
    delivery: boolean;
    fee: boolean;
    payment: boolean;
  }>({ hours: false, delivery: false, fee: false, payment: false });

  const { session, isAuthorized, isLoading, logout } = useAdminSession();
  const { data: orders, isLoading: ordersLoading } = useOrders();
  const { data: storeSettings } = useStoreSettings();

  // Real orders metrics (exclude cancelled)
  const validOrders = useMemo(() => {
    if (!orders) return [];
    return orders.filter((o) => o.status !== "cancelled");
  }, [orders]);

  const periodOrders = useMemo(() => {
    const now = new Date();
    const start = new Date(now);
    start.setHours(0, 0, 0, 0);
    if (metricsPeriod === "week") {
      start.setDate(start.getDate() - 6);
    } else if (metricsPeriod === "month") {
      start.setDate(1);
    }
    return validOrders.filter((order) => new Date(order.created_at) >= start && new Date(order.created_at) <= now);
  }, [validOrders, metricsPeriod]);

  const periodRevenue = periodOrders.reduce((sum, order) => sum + order.total, 0);
  const periodCount = periodOrders.length;
  const avgTicket = periodCount > 0 ? periodRevenue / periodCount : 0;
  const periodLabel = metricsPeriod === "today" ? "hoje" : metricsPeriod === "week" ? "últimos 7 dias" : "este mês";

  const stats = [
    { label: `Pedidos ${periodLabel}`, value: periodCount.toString() },
    { label: "Faturamento", value: brl(periodRevenue) },
    { label: "Ticket médio", value: brl(avgTicket) },
  ];

  if (isLoading) {
    return <main className="flex min-h-screen items-center justify-center bg-background p-5"><p className="text-sm text-muted-foreground">Verificando acesso…</p></main>;
  }
  if (session && !isAuthorized) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background p-5">
        <section className="w-full max-w-md space-y-4 rounded-[10px] border border-border bg-card p-6 text-center shadow-float">
          <h1 className="text-lg font-extrabold text-foreground">Acesso não autorizado</h1>
          <p className="text-sm text-muted-foreground">Esta conta não pertence aos lojistas aprovados.</p>
          <Button onClick={() => logout.mutate()} disabled={logout.isPending}>
            {logout.isPending ? "Saindo…" : "Sair"}
          </Button>
        </section>
      </main>
    );
  }
  if (!isAuthorized) return <AdminLogin />;

  return (
    <main className="min-h-screen bg-background pb-10">
      <header className="flex items-center justify-between gap-3 border-b border-white/10 bg-primary-dark px-5 py-4 pl-14 text-white shadow-card">
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-primary">Área do Lojista</p>
          <h1 className="truncate text-lg font-extrabold text-white">Vizinho Distribuidora</h1>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" className="border-white/20 bg-white/10 text-white hover:bg-white/20" onClick={() => logout.mutate()} disabled={logout.isPending}>
            <LogOut className="size-3.5" /> {logout.isPending ? "Saindo…" : "Sair"}
          </Button>
          <Link to="/" className="flex shrink-0 items-center gap-1 rounded-[8px] bg-white/10 px-3 py-2 text-xs font-semibold text-white">
            <ArrowLeft className="size-3.5" /> Loja
          </Link>
        </div>
      </header>
      <div className="mx-auto max-w-5xl p-5 pl-14 sm:pl-5">
        <div className="grid grid-cols-3 gap-3">
          {stats.map((s) => (
            <div key={s.label} className="rounded-[10px] border border-border bg-card p-3 shadow-card">
              <p className="text-[11px] text-muted-foreground">{s.label}</p>
              <p className="mt-1 truncate text-base font-extrabold text-foreground sm:text-xl">{s.value}</p>
            </div>
          ))}
        </div>

        {/* Period selector */}
        <div className="mt-4 flex items-center gap-2">
          <span className="text-xs font-semibold text-muted-foreground">Período:</span>
          <div className="flex gap-1 rounded-[8px] border border-border bg-card p-1 shadow-card">
            {([
              { value: "today", label: "Hoje" },
              { value: "week", label: "Últimos 7 dias" },
              { value: "month", label: "Este mês" },
            ] as const).map(({ value, label }) => (
              <button
                key={value}
                type="button"
                onClick={() => setMetricsPeriod(value)}
                aria-pressed={metricsPeriod === value}
                className={`shrink-0 rounded-[6px] px-3 py-1.5 text-xs font-bold transition-colors ${metricsPeriod === value ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent"}`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        {orders && <CashSummary orders={orders} period={metricsPeriod} />}

        <Tabs value={activeTab} onValueChange={setActiveTab} className="mt-6">
          <TabsList className="no-scrollbar h-auto w-full justify-start gap-1 overflow-x-auto rounded-[10px] border border-border bg-card p-1 shadow-card">
            {tabs.map(({ v, label, icon: Icon }) => (
              <TabsTrigger key={v} value={v} className="shrink-0 gap-1.5 rounded-[8px] px-3 py-2 text-xs font-bold text-muted-foreground data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                <Icon className="size-4" /> {label}
              </TabsTrigger>
            ))}
          </TabsList>
          <TabsContent value="pedidos" className="mt-4">
            {ordersLoading ? (
              <div className="rounded-[10px] border border-border bg-card p-8 text-center shadow-card">
                <p className="text-sm text-muted-foreground">Carregando pedidos…</p>
              </div>
            ) : (
              <AdminOrders />
            )}
          </TabsContent>
          <TabsContent value="estoque" className="mt-4"><InventoryList /></TabsContent>
          <TabsContent value="categorias" className="mt-4"><CategoryManagement /></TabsContent>
          <TabsContent value="sabores-energeticos" className="mt-4"><EnergeticoSaboresAdmin /></TabsContent>
          <TabsContent value="combos" className="mt-4"><AdminCombos /></TabsContent>
          <TabsContent value="loja-fisica" className="mt-4"><PhysicalStore /></TabsContent>
          <TabsContent value="fiado" className="mt-4"><CreditAccounts /></TabsContent>
          <TabsContent value="contas" className="mt-4"><SupplierBills /></TabsContent>
          <TabsContent value="curadoria" className="mt-4">
            <p className="mb-3 text-sm text-muted-foreground">Escolha o que aparece em destaque na vitrine.</p>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="overflow-hidden rounded-[10px] border border-dashed border-primary/60 bg-card shadow-card">
                  <div className="aspect-square w-full rounded-t-[10px] bg-muted flex items-center justify-center">
                    <Package className="size-8 text-muted-foreground" />
                  </div>
                  <p className="truncate p-2 text-xs font-semibold text-foreground">#{1040 + i}</p>
                </div>
              ))}
            </div>
          </TabsContent>
          <TabsContent value="config" className="mt-4 space-y-2">
            <div className="grid gap-3 sm:grid-cols-2">
              <Button
                variant="outline"
                className="h-24 flex flex-col items-start justify-center gap-2 text-left rounded-[10px] border border-border bg-card shadow-card hover:border-primary/60"
                onClick={() => setConfigModals((prev) => ({ ...prev, hours: true }))}
              >
                <Settings className="size-5 text-primary" />
                <span className="text-sm font-semibold text-foreground">Horário de funcionamento</span>
                <span className="text-xs text-muted-foreground">Modo, agenda semanal, mensagem</span>
              </Button>
              <Button
                variant="outline"
                className="h-24 flex flex-col items-start justify-center gap-2 text-left rounded-[10px] border border-border bg-card shadow-card hover:border-primary/60"
                onClick={() => setConfigModals((prev) => ({ ...prev, delivery: true }))}
              >
                <Store className="size-5 text-primary" />
                <span className="text-sm font-semibold text-foreground">Área de entrega</span>
                <span className="text-xs text-muted-foreground">CEP, raio, bairros, retirada</span>
              </Button>
              <Button
                variant="outline"
                className="h-24 flex flex-col items-start justify-center gap-2 text-left rounded-[10px] border border-border bg-card shadow-card hover:border-primary/60"
                onClick={() => setConfigModals((prev) => ({ ...prev, fee: true }))}
              >
                <ShoppingCart className="size-5 text-primary" />
                <span className="text-sm font-semibold text-foreground">Taxa de entrega</span>
                <span className="text-xs text-muted-foreground">Faixas por km, frete grátis</span>
              </Button>
              <Button
                variant="outline"
                className="h-24 flex flex-col items-start justify-center gap-2 text-left rounded-[10px] border border-border bg-card shadow-card hover:border-primary/60"
                onClick={() => setConfigModals((prev) => ({ ...prev, payment: true }))}
              >
                <Sparkles className="size-5 text-primary" />
                <span className="text-sm font-semibold text-foreground">Formas de pagamento</span>
                <span className="text-xs text-muted-foreground">Pix, Cartão, Dinheiro</span>
              </Button>
            </div>
          </TabsContent>
        </Tabs>
        {session && <span className="sr-only">Sessão de {session.user.email}</span>}

        {/* Modais de Configurações */}
        <HoursModeModal open={configModals.hours} onOpenChange={(open) => setConfigModals((prev) => ({ ...prev, hours: open }))} />
        <DeliveryAreaModal open={configModals.delivery} onOpenChange={(open) => setConfigModals((prev) => ({ ...prev, delivery: open }))} />
        <DeliveryFeeModal open={configModals.fee} onOpenChange={(open) => setConfigModals((prev) => ({ ...prev, fee: open }))} />
        <PaymentMethodsModal open={configModals.payment} onOpenChange={(open) => setConfigModals((prev) => ({ ...prev, payment: open }))} />
      </div>
    </main>
  );
}