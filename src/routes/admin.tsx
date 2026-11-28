import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeft, Package, ClipboardList, Palette, Settings, TrendingUp, LogOut, Home, Sparkles, Store, ShoppingCart } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { AdminLogin } from "@/components/app/admin-login";
import { InventoryList } from "@/components/app/inventory-list";
import { AdminCombos } from "@/components/app/admin-combos";
import { PhysicalStore } from "@/components/app/physical-store";
import { useAdminSession } from "@/hooks/use-admin-session";
import { usePhysicalSalesToday } from "@/hooks/use-physical-store";
import { brl } from "@/lib/format";
import { HoursModeModal } from "@/components/app/admin-settings/hours-mode-modal";
import { DeliveryAreaModal } from "@/components/app/admin-settings/delivery-area-modal";
import { DeliveryFeeModal } from "@/components/app/admin-settings/delivery-fee-modal";
import { PaymentMethodsModal } from "@/components/app/admin-settings/payment-methods-modal";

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

const mockOrders = [
  { id: "#1042", client: "João S.", items: 4, total: 54.6, status: "Novo" },
  { id: "#1041", client: "Mariana L.", items: 2, total: 139.9, status: "Em preparo" },
  { id: "#1040", client: "Carlos P.", items: 6, total: 88.4, status: "Saiu p/ entrega" },
  { id: "#1039", client: "Ana R.", items: 1, total: 189.9, status: "Entregue" },
];

const tabs = [
  { v: "pedidos", label: "Pedidos", icon: ClipboardList },
  { v: "estoque", label: "Estoque", icon: Package },
  { v: "combos", label: "Combos", icon: Sparkles },
  { v: "loja-fisica", label: "Loja Física", icon: Store },
  { v: "curadoria", label: "Curadoria de Imagens", icon: Palette },
  { v: "config", label: "Configurações", icon: Settings },
] as const;

function Admin() {
  const [activeTab, setActiveTab] = useState("pedidos");
  const [configModals, setConfigModals] = useState<{
    hours: boolean;
    delivery: boolean;
    fee: boolean;
    payment: boolean;
  }>({ hours: false, delivery: false, fee: false, payment: false });

  const { session, isAuthorized, isLoading, logout } = useAdminSession();
  const { data: physicalSales, isLoading: physicalLoading } = usePhysicalSalesToday();

  const physicalCount = physicalSales?.length ?? 0;
  const physicalTotal = physicalSales?.reduce((sum, s) => sum + s.total, 0) ?? 0;
  const mockOrdersCount = 28;
  const mockRevenue = 2384.5;
  const totalOrders = mockOrdersCount + physicalCount;
  const totalRevenue = mockRevenue + physicalTotal;
  const avgTicket = totalOrders > 0 ? totalRevenue / totalOrders : 0;

  const stats = [
    { label: "Pedidos hoje", value: totalOrders.toString() },
    { label: "Faturamento", value: brl(totalRevenue) },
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
        <Tabs value={activeTab} onValueChange={setActiveTab} className="mt-6">
          <TabsList className="no-scrollbar h-auto w-full justify-start gap-1 overflow-x-auto rounded-[10px] border border-border bg-card p-1 shadow-card">
            {tabs.map(({ v, label, icon: Icon }) => (
              <TabsTrigger key={v} value={v} className="shrink-0 gap-1.5 rounded-[8px] px-3 py-2 text-xs font-bold text-muted-foreground data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                <Icon className="size-4" /> {label}
              </TabsTrigger>
            ))}
          </TabsList>
          <TabsContent value="pedidos" className="mt-4 space-y-2">
            {mockOrders.map((o) => (
              <div key={o.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-[10px] border border-border bg-card p-4 shadow-card">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-foreground">{o.id} · {o.client}</p>
                  <p className="text-xs text-muted-foreground">{o.items} itens · R$ {o.total.toFixed(2).replace(".", ",")}</p>
                </div>
                <span className={`rounded-[6px] px-2.5 py-1 text-[10px] font-bold ${
                  o.status === "Novo" ? "bg-accent-red text-accent-red-foreground" :
                  o.status === "Entregue" ? "bg-muted text-muted-foreground" :
                  "bg-primary text-primary-foreground"
                }`}>{o.status}</span>
              </div>
            ))}
          </TabsContent>
          <TabsContent value="estoque" className="mt-4"><InventoryList /></TabsContent>
          <TabsContent value="combos" className="mt-4"><AdminCombos /></TabsContent>
          <TabsContent value="loja-fisica" className="mt-4"><PhysicalStore /></TabsContent>
          <TabsContent value="curadoria" className="mt-4">
            <p className="mb-3 text-sm text-muted-foreground">Escolha o que aparece em destaque na vitrine.</p>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {mockOrders.map((c) => (
                <div key={c.id} className="overflow-hidden rounded-[10px] border border-dashed border-primary/60 bg-card shadow-card">
                  <div className="aspect-square w-full rounded-t-[10px] bg-muted flex items-center justify-center">
                    <Package className="size-8 text-muted-foreground" />
                  </div>
                  <p className="truncate p-2 text-xs font-semibold text-foreground">{c.id}</p>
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