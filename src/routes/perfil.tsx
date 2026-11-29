import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { MapPin, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/app/page-header";
import { useCustomer, emptyAddress, addressText, type SavedAddress } from "@/components/app/customer-context";
import { AddressEditor } from "@/components/app/address-editor";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/perfil")({ head: () => ({ meta: [{ title: "Meu Perfil — Vizinho Distribuidora" }, { name: "description", content: "Seus dados e endereços neste dispositivo, sem login." }] }), component: Perfil });
export const customerSchema = z.object({ name: z.string().trim().min(2, "Informe seu nome").max(120), whatsapp: z.string().refine((value) => /^(55)?\d{10,11}$/.test(value.replace(/\D/g, "")), "Informe um WhatsApp válido com DDD") });

function Perfil() {
  const { profile, ready, save } = useCustomer();
  const [editing, setEditing] = useState<SavedAddress | null>(null);
  const form = useForm({ resolver: zodResolver(customerSchema), values: { name: profile.name, whatsapp: profile.whatsapp } });
  const notifySave = (success: boolean) => success ? toast.success("Dados salvos neste dispositivo") : toast.warning("Dados mantidos nesta sessão. O navegador bloqueou o armazenamento local.");
  if (!ready) return <p className="p-5">Carregando seu perfil…</p>;
  return <main className="mx-auto min-h-screen max-w-2xl pb-32">
    <PageHeader title="Meu Perfil"><p className="mt-3 text-sm text-muted-foreground">Sem conta, sem senha. Seus dados ficam salvos apenas neste dispositivo.</p></PageHeader>
    <div className="space-y-5 p-5">
      <form onSubmit={form.handleSubmit((values) => notifySave(save({ ...profile, ...values })))} className="space-y-3 rounded-[10px] border bg-card p-4 shadow-card">
        <h2 className="font-bold">Meus dados</h2>
        <label className="block text-sm">Nome<Input {...form.register("name")} autoComplete="name" />{form.formState.errors.name && <span className="text-xs text-accent-red">{form.formState.errors.name.message}</span>}</label>
        <label className="block text-sm">WhatsApp<Input {...form.register("whatsapp")} autoComplete="tel" inputMode="tel" maxLength={20} placeholder="(32) 99999-9999" />{form.formState.errors.whatsapp && <span className="text-xs text-accent-red">{form.formState.errors.whatsapp.message}</span>}</label>
        <Button type="submit">Salvar dados</Button>
      </form>
      <section className="space-y-3 rounded-[10px] border bg-card p-4 shadow-card"><h2 className="flex items-center gap-2 font-bold"><MapPin className="size-4" />Meus endereços</h2>
        {!profile.addresses.length && <p className="text-sm text-muted-foreground">Cadastre agora ou no seu primeiro pedido.</p>}
        {profile.addresses.map((address) => <div key={address.id} className="rounded-[8px] border p-3"><p className="text-sm font-bold">{address.label || "Endereço"}{address.id === profile.defaultAddressId && " · Padrão"}</p><p className="mt-1 text-xs text-muted-foreground">{addressText(address)}</p><div className="mt-2 flex flex-wrap gap-2"><Button variant="ghost" size="sm" onClick={() => setEditing(address)}><Pencil className="mr-1 size-3" />Editar</Button><Button variant="ghost" size="sm" onClick={() => notifySave(save({ ...profile, defaultAddressId: address.id }))}>Tornar padrão</Button><Button variant="ghost" size="sm" aria-label={`Remover ${address.label}`} onClick={() => { const addresses = profile.addresses.filter((a) => a.id !== address.id); notifySave(save({ ...profile, addresses, defaultAddressId: profile.defaultAddressId === address.id ? addresses[0]?.id ?? null : profile.defaultAddressId })); }}><Trash2 className="size-4 text-accent-red" /></Button></div></div>)}
        {editing ? <AddressEditor key={editing.id} initial={editing} onCancel={() => setEditing(null)} onSave={(address) => { notifySave(save({ ...profile, addresses: [...profile.addresses.filter((a) => a.id !== address.id), address], defaultAddressId: profile.defaultAddressId ?? address.id })); setEditing(null); }} /> : <Button variant="outline" onClick={() => setEditing(emptyAddress())}><Plus className="mr-2 size-4" />Novo endereço</Button>}
      </section>
    </div>
  </main>;
}
