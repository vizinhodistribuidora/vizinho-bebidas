import { useMemo, useState } from "react";
import { Banknote, CalendarDays, CreditCard, QrCode } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useCreditAccounts } from "@/hooks/use-physical-store";
import type { CreditTransaction } from "@/hooks/use-physical-store";
import type { Order } from "@/lib/database.types";
import { brl } from "@/lib/format";

function periodStart(period: "today" | "week" | "month" | "date", selectedDate: string) {
  const now = new Date();
  const start = new Date(now);
  if (period === "date" && selectedDate) {
    const [year, month, day] = selectedDate.split("-").map(Number);
    return new Date(year ?? now.getFullYear(), (month ?? now.getMonth() + 1) - 1, day ?? now.getDate());
  }
  start.setHours(0, 0, 0, 0);
  if (period === "week") start.setDate(start.getDate() - 6);
  if (period === "month") start.setDate(1);
  return start;
}

export function CashSummary({ orders, period }: { orders: Order[]; period: "today" | "week" | "month" }) {
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [specificDate, setSpecificDate] = useState(false);
  const { data: accounts = [] } = useCreditAccounts();
  const effectivePeriod = specificDate ? "date" : period;
  const start = periodStart(effectivePeriod, date);
  const end = new Date(start);
  if (effectivePeriod === "date") end.setDate(end.getDate() + 1);
  else end.setTime(Date.now());
  const startTimestamp = start.getTime();
  const endTimestamp = end.getTime();

  const summary = useMemo(() => {
    const selectedOrders = orders.filter((order) => order.status !== "cancelled" && (order.channel === "app" || order.status === "completed") && new Date(order.created_at).getTime() >= startTimestamp && new Date(order.created_at).getTime() < endTimestamp);
    const totals = { pix: 0, credit: 0, debit: 0, cash: 0, fiado: 0, legacyCard: 0 };
    for (const order of selectedOrders) {
      if (order.payment_method === "pix") totals.pix += order.total;
      else if (order.payment_method === "credit_card") totals.credit += order.total;
      else if (order.payment_method === "debit_card") totals.debit += order.total;
      else if (order.payment_method === "cash" || order.payment_method === "dinheiro") totals.cash += order.total;
      else if (order.payment_method === "fiado") totals.fiado += order.total;
      else if (order.payment_method === "card" || order.payment_method === "cartao") totals.legacyCard += order.total;
    }
    const payments: CreditTransaction[] = accounts.flatMap((account) => account.credit_transactions ?? []).filter((transaction) => transaction.type === "payment" && new Date(transaction.created_at).getTime() >= startTimestamp && new Date(transaction.created_at).getTime() < endTimestamp);
    for (const payment of payments) {
      if (payment.payment_method === "pix") totals.pix += payment.amount;
      else if (payment.payment_method === "credit_card") totals.credit += payment.amount;
      else if (payment.payment_method === "debit_card") totals.debit += payment.amount;
      else if (payment.payment_method === "cash") totals.cash += payment.amount;
    }
    return { ...totals, received: totals.pix + totals.credit + totals.debit + totals.cash };
  }, [orders, accounts, startTimestamp, endTimestamp]);

  const rows = [
    { label: "Pix", amount: summary.pix, icon: QrCode },
    { label: "Cartão de crédito", amount: summary.credit, icon: CreditCard },
    { label: "Cartão de débito", amount: summary.debit, icon: CreditCard },
    { label: "Dinheiro", amount: summary.cash, icon: Banknote },
  ];
  return <section className="mt-4 rounded-[10px] border border-border bg-card p-4 shadow-card"><div className="flex flex-wrap items-center justify-between gap-2"><div><h2 className="text-sm font-extrabold">Fechamento de caixa</h2><p className="text-xs text-muted-foreground">App + balcão e pagamentos de fiado recebidos no período.</p></div><label className="flex items-center gap-2 text-xs font-semibold text-muted-foreground"><CalendarDays className="size-4"/><select className="rounded-md border border-border bg-background px-2 py-1" value={specificDate ? "date" : period} onChange={(event) => setSpecificDate(event.target.value === "date")}><option value="today">Hoje</option><option value="week">Últimos 7 dias</option><option value="month">Este mês</option><option value="date">Data específica</option></select>{specificDate && <Input type="date" className="w-auto" value={date} onChange={(event) => setDate(event.target.value)} />}</label></div><div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">{rows.map(({ label, amount, icon: Icon }) => <div key={label} className="rounded-lg border border-border bg-background p-3"><p className="flex items-center gap-1 text-[11px] text-muted-foreground"><Icon className="size-3.5"/>{label}</p><p className="mt-1 text-sm font-extrabold">{brl(amount)}</p></div>)}</div><div className="mt-3 grid gap-2 sm:grid-cols-3"><div className="rounded-lg bg-primary/10 p-3"><p className="text-[11px] font-semibold text-muted-foreground">Total recebido em caixa</p><p className="text-lg font-extrabold">{brl(summary.received)}</p></div><div className="rounded-lg border border-red-200 bg-red-50 p-3"><p className="text-[11px] font-semibold text-red-700">Vendido no fiado · a receber</p><p className="text-lg font-extrabold text-red-700">{brl(summary.fiado)}</p></div>{summary.legacyCard > 0 && <div className="rounded-lg border border-border bg-background p-3"><p className="text-[11px] font-semibold text-muted-foreground">Cartão legado · sem tipo</p><p className="text-lg font-extrabold">{brl(summary.legacyCard)}</p></div>}</div></section>;
}
