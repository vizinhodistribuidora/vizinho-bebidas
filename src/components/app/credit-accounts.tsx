import { useMemo, useState } from "react";
import { MessageCircle, Plus, Receipt, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useCreditAccounts, useRegisterCreditPayment, useSaveCreditAccount } from "@/hooks/use-physical-store";
import type { CreditAccount, CreditTransaction } from "@/hooks/use-physical-store";
import { useOrders } from "@/hooks/use-orders";
import { brl } from "@/lib/format";

const paymentLabels: Record<string, string> = { pix: "Pix", credit_card: "Crédito", debit_card: "Débito", cash: "Dinheiro" };
const balanceOf = (account: CreditAccount) => (account.credit_transactions ?? []).reduce((total, transaction) => total + (transaction.type === "debt" ? transaction.amount : -transaction.amount), 0);
const formatDate = (value: string) => new Date(value).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });

export function CreditAccounts() {
  const { data: accounts = [], isLoading } = useCreditAccounts();
  const saveAccount = useSaveCreditAccount();
  const [selected, setSelected] = useState<CreditAccount | null>(null);
  const [newOpen, setNewOpen] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [creditLimit, setCreditLimit] = useState("");
  const balances = useMemo(() => accounts.map((account) => ({ account, balance: balanceOf(account), oldestDebt: Math.min(...(account.credit_transactions ?? []).filter((entry) => entry.type === "debt").map((entry) => new Date(entry.created_at).getTime()), Infinity) })).filter((entry) => entry.balance > 0).sort((a, b) => a.oldestDebt - b.oldestDebt), [accounts]);
  const totalDue = balances.reduce((sum, entry) => sum + entry.balance, 0);

  const createAccount = async () => {
    try {
      await saveAccount.mutateAsync({ customer_name: name.trim(), customer_whatsapp: phone.replace(/\D/g, "") || null, notes: notes.trim() || null, credit_limit: creditLimit ? Number(creditLimit.replace(",", ".")) : null });
      setNewOpen(false); setName(""); setPhone(""); setNotes(""); setCreditLimit("");
    } catch { /* mutation shows its own error */ }
  };

  const whatsappMessage = (account: CreditAccount) => {
    const transactions = [...(account.credit_transactions ?? [])].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 3);
    const summary = transactions.map((item) => `${item.type === "debt" ? "Compra" : "Pagamento"} ${brl(item.amount)}${item.description ? ` — ${item.description}` : ""}`).join("; ");
    const message = `Olá, ${account.customer_name}! Tudo bem? Consta um saldo em aberto de ${brl(balanceOf(account))} na Vizinho Distribuidora.${summary ? ` Últimos lançamentos: ${summary}.` : ""} Quando puder, podemos combinar o acerto. Obrigado!`;
    const number = (account.customer_whatsapp ?? "").replace(/\D/g, "");
    window.open(`https://wa.me/${number.startsWith("55") ? number : `55${number}`}?text=${encodeURIComponent(message)}`, "_blank", "noopener,noreferrer");
  };

  if (isLoading) return <div className="rounded-[10px] border border-border bg-card p-8 text-center text-sm text-muted-foreground">Carregando contas…</div>;
  return <section className="space-y-4">
    <div className="flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-lg font-extrabold">Fiado</h2><p className="text-xs text-muted-foreground">Contas, compras e pagamentos — área exclusiva do lojista.</p></div><Button onClick={() => setNewOpen(true)}><Plus className="mr-1 size-4" /> Novo cliente</Button></div>
    <div className="rounded-[10px] border border-red-200 bg-red-50 p-4"><p className="text-xs font-semibold text-red-700">Total a receber</p><p className="text-2xl font-extrabold text-red-700">{brl(totalDue)}</p><p className="text-xs text-red-700">{balances.length} clientes com saldo em aberto</p></div>
    {!balances.length ? <div className="rounded-[10px] border border-border bg-card p-8 text-center"><UserRound className="mx-auto size-8 text-muted-foreground" /><p className="mt-2 text-sm font-semibold">Nenhum saldo em aberto</p></div> : <div className="space-y-2">{balances.map(({ account, balance, oldestDebt }) => <article key={account.id} className="flex flex-col gap-3 rounded-[10px] border border-border bg-card p-4 shadow-card sm:flex-row sm:items-center"><button type="button" onClick={() => setSelected(account)} className="min-w-0 flex-1 text-left"><p className="truncate font-bold">{account.customer_name}</p><p className="text-xs text-muted-foreground">{account.customer_whatsapp || "Sem WhatsApp"} · {account.credit_transactions?.length ?? 0} lançamentos · desde {Number.isFinite(oldestDebt) ? formatDate(new Date(oldestDebt).toISOString()) : "—"}</p></button><strong className="text-lg text-red-600">{brl(balance)}</strong><div className="flex gap-2"><Button variant="outline" size="sm" onClick={() => setSelected(account)}><Receipt className="mr-1 size-3.5" /> Extrato</Button>{account.customer_whatsapp && <Button variant="outline" size="sm" onClick={() => whatsappMessage(account)}><MessageCircle className="mr-1 size-3.5" /> Cobrar</Button>}</div></article>)}</div>}
    <Dialog open={newOpen} onOpenChange={setNewOpen}><DialogContent className="sm:max-w-md"><DialogHeader><DialogTitle>Novo cliente de confiança</DialogTitle><DialogDescription>O cadastro fica disponível somente na área administrativa.</DialogDescription></DialogHeader><div className="space-y-3"><Input placeholder="Nome" value={name} onChange={(event) => setName(event.target.value)} /><Input placeholder="WhatsApp" value={phone} onChange={(event) => setPhone(event.target.value)} /><Input placeholder="Observação opcional" value={notes} onChange={(event) => setNotes(event.target.value)} /><Input type="number" min="0" step="0.01" placeholder="Limite de crédito opcional (R$)" value={creditLimit} onChange={(event) => setCreditLimit(event.target.value)} /><Button className="w-full" onClick={() => void createAccount()} disabled={saveAccount.isPending || name.trim().length < 2}>{saveAccount.isPending ? "Salvando…" : "Cadastrar cliente"}</Button></div></DialogContent></Dialog>
    <AccountStatement account={selected} onClose={() => setSelected(null)} onWhatsapp={whatsappMessage} />
  </section>;
}

function AccountStatement({ account, onClose, onWhatsapp }: { account: CreditAccount | null; onClose: () => void; onWhatsapp: (account: CreditAccount) => void }) {
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<"pix" | "credit_card" | "debit_card" | "cash">("pix");
  const payment = useRegisterCreditPayment();
  if (!account) return null;
  const balance = balanceOf(account);
  const transactions = [...(account.credit_transactions ?? [])].sort((a, b) => b.created_at.localeCompare(a.created_at));
  const registerPayment = async () => {
    try {
      await payment.mutateAsync({ accountId: account.id, amount: Number(amount.replace(",", ".")), paymentMethod: method, description: "Pagamento de fiado" });
      setAmount(""); setPaymentOpen(false); onClose();
    } catch { /* mutation shows its own error */ }
  };
  return <><Dialog open={!!account} onOpenChange={(open) => { if (!open) onClose(); }}><DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto"><DialogHeader><DialogTitle>{account.customer_name}</DialogTitle><DialogDescription>Saldo em aberto: {brl(balance)}</DialogDescription></DialogHeader><div className="flex flex-wrap gap-2"><Button onClick={() => setPaymentOpen(true)} disabled={balance <= 0}><Plus className="mr-1 size-4" /> Abater / Quitar</Button>{account.customer_whatsapp && <Button variant="outline" onClick={() => onWhatsapp(account)}><MessageCircle className="mr-1 size-4" /> WhatsApp</Button>}</div>{account.notes && <p className="rounded-lg bg-background p-3 text-sm text-muted-foreground">{account.notes}</p>}<div className="space-y-2">{transactions.map((transaction) => <TransactionRow key={transaction.id} transaction={transaction} />)}{!transactions.length && <p className="py-5 text-center text-sm text-muted-foreground">Nenhum lançamento nesta conta.</p>}</div></DialogContent></Dialog>
    <Dialog open={paymentOpen} onOpenChange={setPaymentOpen}><DialogContent className="sm:max-w-sm"><DialogHeader><DialogTitle>Registrar pagamento</DialogTitle><DialogDescription>Saldo atual: {brl(balance)}. O estoque não será alterado.</DialogDescription></DialogHeader><div className="space-y-3"><Input type="number" min="0.01" max={balance} step="0.01" placeholder="Valor pago" value={amount} onChange={(event) => setAmount(event.target.value)} /><Select value={method} onValueChange={(value) => setMethod(value as typeof method)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{Object.entries(paymentLabels).map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}</SelectContent></Select><Button className="w-full" onClick={() => void registerPayment()} disabled={payment.isPending || Number(amount.replace(",", ".")) <= 0 || Number(amount.replace(",", ".")) > balance}>{payment.isPending ? "Registrando…" : "Confirmar pagamento"}</Button></div></DialogContent></Dialog></>;
}

function TransactionRow({ transaction }: { transaction: CreditTransaction }) {
  return <div className="rounded-lg border border-border bg-card p-3"><div className="flex items-start justify-between gap-3"><div><p className="text-sm font-bold">{transaction.type === "debt" ? "Compra fiada" : `Pagamento${transaction.payment_method ? ` · ${paymentLabels[transaction.payment_method]}` : ""}`}</p><p className="text-xs text-muted-foreground">{formatDate(transaction.created_at)}</p>{transaction.description && <p className="mt-1 text-xs text-muted-foreground">{transaction.description}</p>}{transaction.order_id && <OrderItemsSummary orderId={transaction.order_id} />}</div><strong className={transaction.type === "debt" ? "text-red-600" : "text-green-700"}>{transaction.type === "debt" ? "+" : "−"}{brl(transaction.amount)}</strong></div></div>;
}

function OrderItemsSummary({ orderId }: { orderId: string }) {
  const { data: orders } = useOrders();
  const order = orders?.find((item) => item.id === orderId);
  if (!order?.order_items?.length) return null;
  return <p className="mt-1 text-[11px] text-muted-foreground">Itens: {order.order_items.map((item) => `${item.quantity}x ${item.product_name}`).join(", ")}</p>;
}
