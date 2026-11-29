import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { LocateFixed, Search } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { addressSchema, type SavedAddress } from "./customer-context";
import { locateAddress, lookupCep } from "@/lib/address";

export function AddressEditor({ initial, onSave, onCancel }: { initial: SavedAddress; onSave: (address: SavedAddress) => void; onCancel: () => void }) {
  const { register, handleSubmit, getValues, setValue, formState: { errors } } = useForm<SavedAddress>({ resolver: zodResolver(addressSchema), defaultValues: initial });
  const fill = (data: Partial<SavedAddress>) => {
    for (const key of Object.keys(data) as (keyof SavedAddress)[]) setValue(key, data[key] as never, { shouldValidate: false });
  };
  const gps = useMutation({ mutationFn: locateAddress, onSuccess: (data) => { fill(data); toast.success("Endereço localizado. Confira os campos e o número."); }, onError: (error) => toast.error(error.message) });
  const cep = useMutation({ mutationFn: () => lookupCep(getValues("cep")), onSuccess: fill, onError: (error) => toast.error(error.message) });
  return <form onSubmit={handleSubmit(onSave)} className="space-y-3 rounded-[10px] border bg-background p-3">
    <Button type="button" variant="outline" className="w-full" onClick={() => gps.mutate()} disabled={gps.isPending}><LocateFixed className="mr-2 size-4" />{gps.isPending ? "Localizando…" : "Usar minha localização"}</Button>
    <p className="text-xs text-muted-foreground">Ou use o CEP e complete manualmente. Confira principalmente o bairro, número e complemento antes de salvar.</p>
    <div className="flex items-end gap-2"><label className="min-w-0 flex-1 text-xs font-semibold">CEP<Input {...register("cep")} autoComplete="postal-code" maxLength={9} inputMode="numeric" /></label><Button type="button" variant="outline" aria-label="Buscar CEP" disabled={cep.isPending} onClick={() => cep.mutate()}><Search className="size-4" /></Button></div>
    <div className="grid grid-cols-2 gap-3">
      {([['label', 'Identificação (Casa, Trabalho)'], ['street', 'Rua'], ['number', 'Número / S/N'], ['complement', 'Complemento'], ['neighborhood', 'Bairro'], ['city', 'Cidade'], ['state', 'UF']] as const).map(([key, label]) => <label key={key} className={`text-xs font-semibold ${key === "street" ? "col-span-2" : ""}`}>{label}<Input {...register(key, { onChange: () => { if (["street", "number", "neighborhood", "city", "state"].includes(key)) { setValue("lat", null); setValue("lng", null); } } })} maxLength={key === "state" ? 2 : key === "number" ? 20 : 120} />{errors[key] && <span className="text-accent-red">{errors[key]?.message}</span>}</label>)}
    </div>
    <div className="flex gap-2"><Button type="button" variant="outline" onClick={onCancel}>Cancelar</Button><Button type="submit" className="flex-1">Usar este endereço</Button></div>
  </form>;
}
