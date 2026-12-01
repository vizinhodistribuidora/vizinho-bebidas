import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { AlertTriangle, Check, Pencil, Plus, RotateCcw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/lib/supabase";
import { brl } from "@/lib/format";

type SupplierBill = { id: string; supplier_name: string; description: string | null; amount: number; due_date: string; status: "pending" | "paid"; paid_at: string | null; created_at: string };
type BillDraft = { supplier_name: string; description: string; amount: string; due_date: string; status: "pending" | "paid" };
const blankDraft = (): BillDraft => ({ supplier_name: "", description: "", amount: "", due_date: "", status: "pending" });
const today = () => format(new Date(), "yyyy-MM-dd");
const monthKey = (date: Date) => format(date, "yyyy-MM");
const draftFromBill = (bill: SupplierBill): BillDraft => ({ supplier_name: bill.supplier_name, description: bill.description ?? "", amount: String(bill.amount), due_date: bill.due_date, status: bill.status });
const moneyValue = (input: string) => Number(input.trim().replace(",", "."));

export function SupplierBills() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState("all");
  const [monthFilter, setMonthFilter] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<SupplierBill | null>(null);
  const [draft, setDraft] = useState<BillDraft>(blankDraft);
  const [deleteTarget, setDeleteTarget] = useState<SupplierBill | null>(null);
  const bills = useQuery({
    queryKey: ["supplier-bills"],
    enabled: Boolean(supabase),
    queryFn: async (): Promise<SupplierBill[]> => {
      if (!supabase) throw new Error("Supabase não configurado");
      const { data, error } = await supabase.from("supplier_bills").select("*").order("due_date").order("created_at");
      if (error) throw error;
      return data as SupplierBill[];
    },
  });
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["supplier-bills"] });
  const saveBill = useMutation({
    mutationFn: async () => {
      if (!supabase) throw new Error("Supabase não configurado");
      const amount = moneyValue(draft.amount);
      if (!draft.supplier_name.trim() || !draft.due_date || !Number.isFinite(amount) || amount <= 0) throw new Error("Preencha fornecedor, valor positivo e vencimento.");
      const paidAt = draft.status === "paid" ? editing?.paid_at ?? new Date().toISOString() : null;
      const payload = { supplier_name: draft.supplier_name.trim(), description: draft.description.trim() || null, amount, due_date: draft.due_date, status: draft.status, paid_at: paidAt };
      const result = editing
        ? await supabase.from("supplier_bills").update(payload).eq("id", editing.id)
        : await supabase.from("supplier_bills").insert(payload);
      if (result.error) throw result.error;
    },
    onSuccess: () => { void refresh(); setDialogOpen(false); toast.success(editing ? "Boleto atualizado." : "Boleto cadastrado."); },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Não foi possível salvar o boleto."),
  });
  const togglePaid = useMutation({
    mutationFn: async (bill: SupplierBill) => {
      if (!supabase) throw new Error("Supabase não configurado");
      const status = bill.status === "paid" ? "pending" : "paid";
      const { error } = await supabase.from("supplier_bills").update({ status, paid_at: status === "paid" ? new Date().toISOString() : null }).eq("id", bill.id);
      if (error) throw error;
    },
    onSuccess: () => { void refresh(); toast.success("Status do boleto atualizado."); },
    onError: () => toast.error("Não foi possível atualizar o boleto."),
  });
  const removeBill = useMutation({
    mutationFn: async (bill: SupplierBill) => {
      if (!supabase) throw new Error("Supabase não configurado");
      const { error } = await supabase.from("supplier_bills").delete().eq("id", bill.id);
      if (error) throw error;
    },
    onSuccess: () => { void refresh(); setDeleteTarget(null); toast.success("Boleto excluído."); },
    onError: () => toast.error("Não foi possível excluir o boleto."),
  });

  const rows = bills.data ?? [];
  const currentMonth = monthKey(new Date());
  const pendingTotal = rows.filter((bill) => bill.status === "pending").reduce((sum, bill) => sum + Number(bill.amount), 0);
  const overdueTotal = rows.filter((bill) => bill.status === "pending" && bill.due_date <= today()).reduce((sum, bill) => sum + Number(bill.amount), 0);
  const paidMonthTotal = rows.filter((bill) => bill.status === "paid" && bill.paid_at && monthKey(new Date(bill.paid_at)) === currentMonth).reduce((sum, bill) => sum + Number(bill.amount), 0);
  const visible = useMemo(() => rows.filter((bill) => {
    const overdue = bill.status === "pending" && bill.due_date < today();
    const statusMatch = statusFilter === "all" || statusFilter === "pending" && bill.status === "pending" || statusFilter === "overdue" && overdue || statusFilter === "paid" && bill.status === "paid";
    return statusMatch && (!monthFilter || bill.due_date.startsWith(monthFilter));
  }), [rows, statusFilter, monthFilter]);
  const openNew = () => { setEditing(null); setDraft(blankDraft()); setDialogOpen(true); };
  const openEdit = (bill: SupplierBill) => { setEditing(bill); setDraft(draftFromBill(bill)); setDialogOpen(true); };

  if (!supabase) return <p className="rounded-[10px] border border-border bg-card p-5 text-sm">Configure o Supabase para gerenciar boletos.</p>;
  if (bills.isLoading) return <p className="rounded-[10px] border border-border bg-card p-5 text-sm text-muted-foreground">Carregando contas…</p>;
  if (bills.isError) return <div className="rounded-[10px] border border-border bg-card p-5 text-sm"><p className="font-bold">Não foi possível carregar as contas.</p><Button className="mt-3" variant="outline" onClick={() => void bills.refetch()}>Tentar novamente</Button></div>;

  return <section className="space-y-4">
    <div className="flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-lg font-extrabold">Contas de fornecedores</h2><p className="text-xs text-muted-foreground">Acompanhe boletos, vencimentos e pagamentos.</p></div><Button onClick={openNew}><Plus className="mr-1 size-4" /> Novo boleto</Button></div>
    <div className="grid gap-3 sm:grid-cols-3"><SummaryCard label="Total a pagar" amount={pendingTotal} /><SummaryCard label="Vencendo hoje / vencidos" amount={overdueTotal} alert /><SummaryCard label="Total pago no mês" amount={paidMonthTotal} paid /></div>
    <div className="grid gap-2 sm:grid-cols-[1fr_200px]"><Select value={statusFilter} onValueChange={setStatusFilter}><SelectTrigger aria-label="Filtrar status"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">Todos os status</SelectItem><SelectItem value="pending">Pendentes</SelectItem><SelectItem value="overdue">Vencidos</SelectItem><SelectItem value="paid">Pagos</SelectItem></SelectContent></Select><label className="flex items-center gap-2 rounded-md border border-input px-3 text-xs text-muted-foreground">Mês<Input aria-label="Filtrar mês de vencimento" type="month" className="border-0 p-0 text-foreground shadow-none" value={monthFilter} onChange={(event) => setMonthFilter(event.target.value)} /></label></div>
    {!visible.length ? <div className="rounded-[10px] border border-border bg-card p-8 text-center text-sm text-muted-foreground">Nenhum boleto corresponde aos filtros.</div> : <div className="space-y-2">{visible.map((bill) => {
      const overdue = bill.status === "pending" && bill.due_date < today();
      return <article key={bill.id} className="grid gap-3 rounded-[10px] border border-border bg-card p-3 shadow-card sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:items-center"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><p className="truncate text-sm font-bold">{bill.supplier_name}</p><span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${overdue ? "bg-red-500/15 text-red-600" : bill.status === "paid" ? "bg-emerald-500/15 text-emerald-700" : "bg-amber-500/15 text-amber-700"}`}>{overdue ? "Vencido" : bill.status === "paid" ? "Pago" : "Pendente"}</span></div><p className="text-xs text-muted-foreground">{bill.description || "Sem descrição"} · Vencimento {format(new Date(`${bill.due_date}T00:00:00`), "dd/MM/yyyy")}</p></div><strong className={`text-sm ${overdue ? "text-red-600" : ""}`}>{brl(Number(bill.amount))}</strong><div className="flex flex-wrap gap-1.5"><Button variant="outline" size="sm" onClick={() => togglePaid.mutate(bill)} disabled={togglePaid.isPending}>{bill.status === "paid" ? <><RotateCcw className="mr-1 size-3.5" /> Reabrir</> : <><Check className="mr-1 size-3.5" /> Marcar pago</>}</Button><Button variant="outline" size="icon" aria-label={`Editar boleto de ${bill.supplier_name}`} onClick={() => openEdit(bill)}><Pencil className="size-4" /></Button><Button variant="outline" size="icon" aria-label={`Excluir boleto de ${bill.supplier_name}`} onClick={() => setDeleteTarget(bill)}><Trash2 className="size-4" /></Button></div></article>;
    })}</div>}
    <Dialog open={dialogOpen} onOpenChange={setDialogOpen}><DialogContent className="sm:max-w-md"><DialogHeader><DialogTitle>{editing ? "Editar boleto" : "Novo boleto"}</DialogTitle><DialogDescription>Registre um pagamento ou compromisso de fornecedor.</DialogDescription></DialogHeader><div className="space-y-3"><label className="block space-y-1 text-xs font-semibold">Fornecedor<Input autoFocus value={draft.supplier_name} onChange={(event) => setDraft({ ...draft, supplier_name: event.target.value })} placeholder="Ex: JF, RJ, Ambev" /></label><label className="block space-y-1 text-xs font-semibold">Descrição <span className="font-normal text-muted-foreground">(opcional)</span><Input value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} placeholder="Compra ou nota fiscal" /></label><label className="block space-y-1 text-xs font-semibold">Valor (R$)<Input type="number" min="0.01" step="0.01" value={draft.amount} onChange={(event) => setDraft({ ...draft, amount: event.target.value })} /></label><label className="block space-y-1 text-xs font-semibold">Data de vencimento<Input type="date" value={draft.due_date} onChange={(event) => setDraft({ ...draft, due_date: event.target.value })} /></label><label className="block space-y-1 text-xs font-semibold">Status inicial<Select value={draft.status} onValueChange={(value) => setDraft({ ...draft, status: value as BillDraft["status"] })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="pending">Pendente</SelectItem><SelectItem value="paid">Pago</SelectItem></SelectContent></Select></label><Button className="w-full" onClick={() => saveBill.mutate()} disabled={saveBill.isPending}>{saveBill.isPending ? "Salvando…" : editing ? "Salvar alterações" : "Cadastrar boleto"}</Button></div></DialogContent></Dialog>
    <Dialog open={!!deleteTarget} onOpenChange={(open) => { if (!open) setDeleteTarget(null); }}><DialogContent className="sm:max-w-sm"><DialogHeader><DialogTitle>Excluir boleto?</DialogTitle><DialogDescription>Esta ação não pode ser desfeita. {deleteTarget?.supplier_name} · {deleteTarget && brl(Number(deleteTarget.amount))}</DialogDescription></DialogHeader><div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setDeleteTarget(null)}>Cancelar</Button><Button variant="destructive" onClick={() => deleteTarget && removeBill.mutate(deleteTarget)} disabled={removeBill.isPending}><Trash2 className="mr-1 size-4" /> Excluir</Button></div></DialogContent></Dialog>
  </section>;
}

function SummaryCard({ label, amount, alert = false, paid = false }: { label: string; amount: number; alert?: boolean; paid?: boolean }) {
  return <div className={`rounded-[10px] border p-3 shadow-card ${alert ? "border-orange-500/30 bg-orange-500/10" : paid ? "border-emerald-500/20 bg-emerald-500/5" : "border-border bg-card"}`}><p className={`flex items-center gap-1 text-[11px] font-semibold ${alert ? "text-orange-700" : "text-muted-foreground"}`}>{alert && <AlertTriangle className="size-3.5" />}{label}</p><p className={`mt-1 text-xl font-extrabold ${alert ? "text-red-600" : paid ? "text-emerald-700" : "text-foreground"}`}>{brl(amount)}</p></div>;
}
