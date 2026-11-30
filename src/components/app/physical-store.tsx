import { useMemo, useState } from "react";
import { Search, Plus, Minus, Trash2, ShoppingCart, Snowflake, ThermometerSun, Package, CreditCard, Banknote, QrCode, Receipt, Mic, MicOff, UserRound, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useCreditAccounts, usePhysicalStoreProducts, useRegisterPhysicalSale, usePhysicalSalesToday, useSaveCreditAccount } from "@/hooks/use-physical-store";
import { supabaseConfigured } from "@/lib/supabase";
import { brl } from "@/lib/format";
import type { Product } from "@/lib/database.types";

type CartItem = { product: Product; quantity: number; temperature: "cold" | "ambient" | "none"; unit_price: number; flavor?: string };
type PaymentMethod = "pix" | "credit_card" | "debit_card" | "cash" | "fiado";
const numberWords: Record<string, number> = { um: 1, uma: 1, dois: 2, duas: 2, três: 3, tres: 3, quatro: 4, cinco: 5, seis: 6, dez: 10, doze: 12 };
const normalized = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
function availableStock(product: Product, temperature: "cold" | "ambient" | "none"): number { return temperature === "cold" ? product.stock_cold : product.stock_ambient; }
function defaultTemperature(product: Product): "cold" | "ambient" | "none" {
  if (product.temperature_mode === "always_cold") return "cold";
  if (product.temperature_mode === "none") return "none";
  return "cold";
}
function parseSale(transcript: string, products: Product[]) {
  const text = normalized(transcript);
  let payment: PaymentMethod | null = null;
  if (/\bfiado\b/.test(text)) payment = "fiado";
  else if (/\bpix\b/.test(text)) payment = "pix";
  else if (/\bcredito\b/.test(text)) payment = "credit_card";
  else if (/\bdebito\b/.test(text)) payment = "debit_card";
  else if (/\bdinheiro\b/.test(text)) payment = "cash";
  const temperature = /\bgelad[oa]s?\b|\btrincando\b/.test(text) ? "cold" : /\b(natural|quente)\b/.test(text) ? "ambient" : null;
  const matches: { product: Product; quantity: number; temperature: "cold" | "ambient" | "none" }[] = [];
  const sorted = [...products].sort((a, b) => normalized(b.name).length - normalized(a.name).length);
  const claimed = new Set<string>();
  for (const product of sorted) {
    const name = normalized(product.name); const index = text.indexOf(name);
    if (index < 0 || claimed.has(product.id)) continue;
    const before = text.slice(Math.max(0, index - 24), index);
    const qtyMatch = before.match(/(?:^|\s)(\d{1,2}|um|uma|dois|duas|tres|quatro|cinco|seis|dez|doze)\s*$/);
    const token = qtyMatch?.[1] ?? "1"; const quantity = Number(token) || numberWords[token] || 1;
    const temp = temperature ?? defaultTemperature(product);
    if ((temp === "ambient" && product.temperature_mode === "always_cold") || (temp === "ambient" && product.temperature_mode === "none")) continue;
    matches.push({ product, quantity, temperature: product.temperature_mode === "always_cold" ? "cold" : product.temperature_mode === "none" ? "none" : temp }); claimed.add(product.id);
  }
  return { matches, payment };
}

export function PhysicalStore() {
  const { data: products, isLoading: productsLoading, isError: productsError, refetch: refetchProducts } = usePhysicalStoreProducts();
  const { data: accounts } = useCreditAccounts(); const registerSale = useRegisterPhysicalSale(); const saveAccount = useSaveCreditAccount();
  const { data: salesToday, isLoading: salesLoading } = usePhysicalSalesToday();
  const [search, setSearch] = useState(""); const [cart, setCart] = useState<CartItem[]>([]); const [discount, setDiscount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("pix"); const [accountId, setAccountId] = useState(""); const [note, setNote] = useState("");
  const [tempProduct, setTempProduct] = useState<Product | null>(null); const [selectedFlavor, setSelectedFlavor] = useState("");
  const [listening, setListening] = useState(false); const [voiceSupported, setVoiceSupported] = useState(true); const [transcript, setTranscript] = useState("");
  const [newCustomerOpen, setNewCustomerOpen] = useState(false); const [customerName, setCustomerName] = useState(""); const [customerPhone, setCustomerPhone] = useState(""); const [customerNotes, setCustomerNotes] = useState(""); const [customerCreditLimit, setCustomerCreditLimit] = useState("");
  const filtered = useMemo(() => { if (!products) return []; const q = normalized(search.trim()); return q ? products.filter((p) => normalized(p.name).includes(q)) : products; }, [products, search]);
  const subtotal = useMemo(() => cart.reduce((sum, item) => sum + item.unit_price * item.quantity, 0), [cart]);
  const discountValue = Math.min(Math.max(0, Number(discount.replace(",", ".")) || 0), subtotal); const total = Math.max(0, subtotal - discountValue);
  const popular = (products ?? []).filter((product) => product.is_active).slice(0, 6);

  const addToCart = (product: Product, temperature: "cold" | "ambient" | "none", quantity = 1, flavor?: string) => {
    const maxStock = availableStock(product, temperature); const existing = cart.find((item) => item.product.id === product.id && item.temperature === temperature && item.flavor === flavor);
    const already = existing?.quantity ?? 0; if (maxStock <= already) return; const amount = Math.min(quantity, maxStock - already);
    setCart((prev) => { const item = prev.find((entry) => entry.product.id === product.id && entry.temperature === temperature && entry.flavor === flavor); if (item) return prev.map((entry) => entry === item ? { ...entry, quantity: entry.quantity + amount } : entry); return [...prev, { product, quantity: amount, temperature, unit_price: product.promo_price ?? product.price, ...(flavor ? { flavor } : {}) }]; });
  };
  const selectProduct = (product: Product) => { if (product.temperature_mode === "dual" || product.flavor_mode === "multiple") { setTempProduct(product); setSelectedFlavor(""); return; } addToCart(product, defaultTemperature(product)); };
  const changeQuantity = (index: number, delta: number) => setCart((prev) => prev.map((item, i) => i === index ? { ...item, quantity: Math.max(1, Math.min(item.quantity + delta, availableStock(item.product, item.temperature))) } : item));
  const clearCart = () => { setCart([]); setDiscount(""); setNote(""); setAccountId(""); setTranscript(""); };
  const startVoice = () => {
    const SpeechRecognition = (window as Window & { SpeechRecognition?: new () => SpeechRecognitionLike; webkitSpeechRecognition?: new () => SpeechRecognitionLike }).SpeechRecognition ?? (window as Window & { webkitSpeechRecognition?: new () => SpeechRecognitionLike }).webkitSpeechRecognition;
    if (!SpeechRecognition) { setVoiceSupported(false); return; }
    const recognition = new SpeechRecognition(); recognition.lang = "pt-BR"; recognition.interimResults = true; recognition.continuous = false; setListening(true); setTranscript("");
    recognition.onresult = (event) => {
      const text = Array.from(event.results).map((result) => result[0]?.transcript ?? "").join(" "); setTranscript(text);
      if (event.results[event.results.length - 1]?.isFinal && products) {
        const parsed = parseSale(text, products);
        if (parsed.matches.length) setCart((prev) => { const next = [...prev]; for (const match of parsed.matches) { const found = next.find((item) => item.product.id === match.product.id && item.temperature === match.temperature && !item.flavor); const available = availableStock(match.product, match.temperature); if (found) found.quantity = Math.min(available, found.quantity + match.quantity); else next.push({ product: match.product, quantity: Math.min(match.quantity, available), temperature: match.temperature, unit_price: match.product.promo_price ?? match.product.price }); } return next.filter((item) => item.quantity > 0); });
        if (parsed.payment) setPaymentMethod(parsed.payment);
      }
    };
    recognition.onerror = () => { setListening(false); }; recognition.onend = () => setListening(false); recognition.start();
  };
  const handleRegister = async () => {
    if (!cart.length || (paymentMethod === "fiado" && !accountId)) return;
    try { await registerSale.mutateAsync({ items: cart.map((item) => ({ product_id: item.product.id, quantity: item.quantity, temperature: item.temperature, unit_price: item.unit_price, flavor: item.flavor ?? null })), discount: discountValue, paymentMethod, note: note.trim() || null, accountId: paymentMethod === "fiado" ? accountId : null }); clearCart(); } catch { /* mutation shows its own error */ }
  };
  const createCustomer = async () => {
    try { const account = await saveAccount.mutateAsync({ customer_name: customerName.trim(), customer_whatsapp: customerPhone.replace(/\D/g, "") || null, notes: customerNotes.trim() || null, credit_limit: customerCreditLimit ? Number(customerCreditLimit.replace(",", ".")) : null }); setAccountId(account.id); setNewCustomerOpen(false); setCustomerName(""); setCustomerPhone(""); setCustomerNotes(""); setCustomerCreditLimit(""); } catch { /* mutation shows its own error */ }
  };

  if (!supabaseConfigured) return <p className="rounded-[10px] border border-border bg-card p-5 text-sm">Configure o Supabase para registrar vendas físicas.</p>;
  if (productsLoading) return <p className="rounded-[10px] border border-border bg-card p-5 text-sm text-muted-foreground">Carregando produtos…</p>;
  if (productsError) return <div className="rounded-[10px] border border-border bg-card p-5 text-sm"><p className="font-bold">Não foi possível carregar os produtos.</p><Button className="mt-3" variant="outline" onClick={() => void refetchProducts()}>Tentar novamente</Button></div>;

  return <section className="space-y-4">
    <div><h2 className="text-lg font-extrabold">Loja Física</h2><p className="text-xs text-muted-foreground">Vendas rápidas, com voz ou toque no balcão.</p></div>
    <div className="flex flex-wrap items-center gap-2"><Button onClick={startVoice} disabled={listening} className="bg-primary text-primary-foreground"><Mic className="mr-1 size-4" />{listening ? "Ouvindo…" : "Falar Venda (Voz)"}</Button>{listening && <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-600"><MicOff className="size-3 animate-pulse" /> Pode falar</span>}{!voiceSupported && <span className="text-xs text-muted-foreground">Voz indisponível neste navegador. Use a busca e os atalhos.</span>}{transcript && <span className="basis-full rounded-lg bg-card p-2 text-xs text-muted-foreground">“{transcript}”</span>}</div>
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]"><div className="space-y-3">
      <label className="relative block"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input className="pl-9" aria-label="Buscar produto" placeholder="Buscar produto por nome…" value={search} onChange={(event) => setSearch(event.target.value)} /></label>
      {!search && <div className="rounded-[10px] border border-border bg-card p-3"><p className="mb-2 flex items-center gap-1 text-xs font-bold"><Sparkles className="size-3.5 text-primary" /> Atalhos rápidos</p><div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{popular.map((product) => <button key={product.id} onClick={() => selectProduct(product)} type="button" className="truncate rounded-lg border border-border bg-background p-2 text-left text-xs font-semibold hover:border-primary">{product.name}<span className="block text-[10px] text-muted-foreground">{brl(product.promo_price ?? product.price)}</span></button>)}</div></div>}
      <div className="max-h-[360px] space-y-2 overflow-y-auto pr-1">{filtered.length === 0 ? <div className="rounded-[10px] border border-border bg-card p-6 text-center"><Package className="mx-auto mb-2 size-6 text-muted-foreground" /><p className="text-sm font-semibold">Nenhum produto encontrado</p></div> : filtered.map((product) => { const soldOut = product.temperature_mode === "dual" ? product.stock_cold <= 0 && product.stock_ambient <= 0 : availableStock(product, defaultTemperature(product)) <= 0; return <button key={product.id} type="button" onClick={() => selectProduct(product)} disabled={soldOut} className="flex w-full items-center gap-3 rounded-[10px] border border-border bg-card p-3 text-left shadow-card hover:border-primary/60 disabled:opacity-50">{product.image_url ? <img src={product.image_url} alt="" loading="lazy" className="size-11 rounded-[8px] object-cover" /> : <div className="flex size-11 items-center justify-center rounded-[8px] bg-muted"><Package className="size-4" /></div>}<div className="min-w-0 flex-1"><p className="truncate text-sm font-bold">{product.name}</p><p className="text-xs text-muted-foreground">{brl(product.promo_price ?? product.price)}{product.temperature_mode === "dual" && " · Gelada/Natural"}{product.flavor_mode === "multiple" && " · Sabores"}</p></div><span className="flex size-8 items-center justify-center rounded-[8px] bg-primary text-primary-foreground"><Plus className="size-4" /></span></button>; })}</div>
    </div><div className="space-y-3">
      <div className="rounded-[10px] border border-border bg-card p-3 shadow-card"><div className="mb-2 flex items-center justify-between"><h3 className="flex items-center gap-1.5 text-sm font-bold"><ShoppingCart className="size-4" /> Cesta ({cart.length})</h3>{cart.length > 0 && <button type="button" onClick={clearCart} className="text-xs font-semibold text-red-600">Limpar</button>}</div>{cart.length === 0 ? <p className="py-6 text-center text-xs text-muted-foreground">Busque, fale ou adicione produtos.</p> : <div className="space-y-2">{cart.map((item, index) => <div key={`${item.product.id}-${item.temperature}-${item.flavor ?? ""}`} className="flex items-center gap-2 rounded-[8px] border border-border bg-background p-2"><div className="min-w-0 flex-1"><p className="truncate text-xs font-bold">{item.product.name}</p><p className="text-[10px] text-muted-foreground">{item.flavor ? `${item.flavor} · ` : ""}{item.temperature === "cold" ? "Gelada" : item.temperature === "ambient" ? "Natural" : "Sem temperatura"} · {brl(item.unit_price)}</p></div><Button size="icon" variant="outline" className="size-7" aria-label="Diminuir" onClick={() => changeQuantity(index, -1)} disabled={item.quantity <= 1}><Minus className="size-3" /></Button><span className="w-6 text-center text-xs font-extrabold">{item.quantity}</span><Button size="icon" variant="outline" className="size-7" aria-label="Aumentar" onClick={() => changeQuantity(index, 1)}><Plus className="size-3" /></Button><Button size="icon" variant="ghost" className="size-7 text-red-600" aria-label="Remover" onClick={() => setCart((prev) => prev.filter((_, i) => i !== index))}><Trash2 className="size-3.5" /></Button></div>)}</div>}</div>
      <div className="space-y-3 rounded-[10px] border border-border bg-card p-3 shadow-card"><div className="flex items-center justify-between text-sm"><span className="text-muted-foreground">Subtotal</span><span className="font-bold">{brl(subtotal)}</span></div><label className="flex items-center justify-between gap-2 text-sm"><span className="text-muted-foreground">Desconto</span><Input type="number" min="0" step="0.01" className="w-28 text-right" value={discount} onChange={(event) => setDiscount(event.target.value)} placeholder="0,00" /></label><div className="flex items-center justify-between gap-2 text-sm"><span className="text-muted-foreground">Pagamento</span><Select value={paymentMethod} onValueChange={(value) => setPaymentMethod(value as PaymentMethod)}><SelectTrigger className="w-44"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="pix"><span className="flex items-center gap-1.5"><QrCode className="size-3.5" /> Pix</span></SelectItem><SelectItem value="credit_card"><span className="flex items-center gap-1.5"><CreditCard className="size-3.5" /> Crédito</span></SelectItem><SelectItem value="debit_card"><span className="flex items-center gap-1.5"><CreditCard className="size-3.5" /> Débito</span></SelectItem><SelectItem value="cash"><span className="flex items-center gap-1.5"><Banknote className="size-3.5" /> Dinheiro</span></SelectItem><SelectItem value="fiado"><span className="flex items-center gap-1.5"><UserRound className="size-3.5" /> Fiado</span></SelectItem></SelectContent></Select></div>{paymentMethod === "fiado" && <div className="flex gap-2"><Select value={accountId} onValueChange={setAccountId}><SelectTrigger className="flex-1"><SelectValue placeholder="Selecione o cliente" /></SelectTrigger><SelectContent>{(accounts ?? []).map((account) => <SelectItem key={account.id} value={account.id}>{account.customer_name}</SelectItem>)}</SelectContent></Select><Button variant="outline" onClick={() => setNewCustomerOpen(true)}>Novo</Button></div>}<Input placeholder="Observação opcional" value={note} onChange={(event) => setNote(event.target.value)} /><div className="flex items-center justify-between border-t border-border pt-3"><span className="text-sm font-bold">Total</span><span className="text-xl font-extrabold">{brl(total)}</span></div><Button className="w-full" onClick={() => void handleRegister()} disabled={cart.length === 0 || registerSale.isPending || (paymentMethod === "fiado" && !accountId)}><Receipt className="size-4" />{registerSale.isPending ? "Registrando…" : "Confirmar Baixa"}</Button></div>
    </div></div>
    <div className="rounded-[10px] border border-border bg-card p-3 shadow-card"><h3 className="mb-2 text-sm font-bold">Vendas de hoje</h3>{salesLoading ? <p className="py-4 text-center text-xs text-muted-foreground">Carregando…</p> : !salesToday?.length ? <p className="py-4 text-center text-xs text-muted-foreground">Nenhuma venda física registrada hoje.</p> : <div className="space-y-2">{salesToday.map((sale) => <div key={sale.id} className="flex items-center justify-between gap-3 rounded-[8px] border border-border bg-background p-2"><div className="min-w-0"><p className="text-xs font-bold">{new Date(sale.created_at).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })} · {sale.order_items?.map((item) => `${item.quantity}x ${item.product_name}${item.flavor ? ` (${item.flavor})` : ""}`).join(", ")}</p><p className="text-[10px] text-muted-foreground">{sale.payment_method ?? "—"}{sale.note ? ` · ${sale.note}` : ""}</p></div><span className="shrink-0 text-sm font-extrabold">{brl(sale.total)}</span></div>)}</div>}</div>
    <Dialog open={!!tempProduct} onOpenChange={(open) => { if (!open) setTempProduct(null); }}><DialogContent className="sm:max-w-sm"><DialogHeader><DialogTitle>{tempProduct?.name}</DialogTitle><DialogDescription>Escolha as opções do produto.</DialogDescription></DialogHeader>{tempProduct?.flavor_mode === "multiple" && <div className="space-y-2"><p className="text-xs font-bold">Sabor</p><div className="grid grid-cols-2 gap-2">{tempProduct.flavors.filter((flavor) => flavor.available).map((flavor) => <button key={flavor.name} type="button" aria-pressed={selectedFlavor === flavor.name} onClick={() => setSelectedFlavor(flavor.name)} className={`rounded-[8px] border p-2 text-xs font-semibold ${selectedFlavor === flavor.name ? "border-primary bg-primary/10" : "border-border"}`}>{flavor.name}</button>)}</div></div>}{tempProduct?.temperature_mode === "dual" && <div className="grid grid-cols-2 gap-2">{(["cold", "ambient"] as const).map((temperature) => { const Icon = temperature === "cold" ? Snowflake : ThermometerSun; const available = tempProduct ? availableStock(tempProduct, temperature) : 0; return <button key={temperature} type="button" disabled={available <= 0} onClick={() => { if (tempProduct && (tempProduct.flavor_mode !== "multiple" || selectedFlavor)) addToCart(tempProduct, temperature, 1, selectedFlavor || undefined); if (tempProduct?.flavor_mode !== "multiple" || selectedFlavor) setTempProduct(null); }} className="flex flex-col items-center gap-1 rounded-[8px] border border-border py-3 text-sm font-bold disabled:opacity-50"><Icon className="size-4" />{temperature === "cold" ? "Gelada" : "Natural"}<span className="text-[10px] font-normal text-muted-foreground">{available} un.</span></button>; })}</div>}{tempProduct && tempProduct.temperature_mode !== "dual" && <Button className="w-full" disabled={tempProduct.flavor_mode === "multiple" && !selectedFlavor} onClick={() => { addToCart(tempProduct, defaultTemperature(tempProduct), 1, selectedFlavor || undefined); setTempProduct(null); }}>Adicionar</Button>}</DialogContent></Dialog>
    <Dialog open={newCustomerOpen} onOpenChange={setNewCustomerOpen}><DialogContent className="sm:max-w-md"><DialogHeader><DialogTitle>Novo cliente fiado</DialogTitle><DialogDescription>Cadastro restrito à área do lojista.</DialogDescription></DialogHeader><div className="space-y-3"><Input placeholder="Nome" value={customerName} onChange={(event) => setCustomerName(event.target.value)} /><Input placeholder="WhatsApp" value={customerPhone} onChange={(event) => setCustomerPhone(event.target.value)} /><Input placeholder="Observação opcional" value={customerNotes} onChange={(event) => setCustomerNotes(event.target.value)} /><Input type="number" min="0" step="0.01" placeholder="Limite opcional (R$)" value={customerCreditLimit} onChange={(event) => setCustomerCreditLimit(event.target.value)} /><Button className="w-full" onClick={() => void createCustomer()} disabled={saveAccount.isPending || customerName.trim().length < 2}>{saveAccount.isPending ? "Salvando…" : "Salvar cliente"}</Button></div></DialogContent></Dialog>
  </section>;
}

interface SpeechRecognitionLike { lang: string; interimResults: boolean; continuous: boolean; onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null; onerror: (() => void) | null; onend: (() => void) | null; start: () => void; }
