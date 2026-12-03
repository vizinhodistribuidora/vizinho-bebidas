import { useEffect, useState, type MouseEvent } from "react";
import { Check, Plus } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useCart } from "@/components/app/cart-context";
import type { CatalogOffer } from "@/hooks/use-public-offers";
import { brl } from "@/lib/format";
import { pointFromEvent, useFlyToBag } from "@/components/app/fly-to-bag";

const ICE_OPTIONS = ["5 gelos saborizados", "1 saco de gelo 5 kg"];
const HOUSE_COPY: Record<string, string> = {
  "skol beats": "1 lata ou 1 long neck de Skol Beats + gelo",
  "xeque mate": "1 lata ou 1 long neck de Xeque mate + gelo",
  "busca brisa": "1 dose de Busca Brisa + 1 porção de gelo saborizado + Sprite 200 ml",
};

export function OfferProductModal({ offer, onClose }: { offer: CatalogOffer | null; onClose: () => void }) {
  const { add } = useCart();
  const fly = useFlyToBag();
  const [energy, setEnergy] = useState("");
  const [ice, setIce] = useState("");

  useEffect(() => {
    setEnergy("");
    setIce("");
  }, [offer?.id]);

  const handleClose = (open: boolean) => {
    if (open) return;
    setEnergy("");
    setIce("");
    onClose();
  };

  if (!offer) return null;

  const isHouse = offer.tipo_item === "drink_pronto";
  const houseDescription = HOUSE_COPY[offer.nome.trim().toLocaleLowerCase("pt-BR")];
  const selectedEnergy = offer.tipo_item === "combo" && offer.subcategoria === "Bally 2L"
    ? "1 Bally 2L"
    : offer.tipo_item === "combo"
      ? `${energy} — 5 latas`
      : offer.subcategoria === "Bally (1 dose)"
        ? "Bally — 1 dose (~200 ml)"
        : `${energy} + gelo filtrado`;
  const selectedIce = ice || "5 gelos saborizados";
  const choice = offer.tipo_item === "combo" ? `${selectedEnergy} + ${selectedIce}` : offer.tipo_item === "copao" ? `${selectedEnergy} + ${selectedIce}` : houseDescription;
  const addOffer = (event: MouseEvent<HTMLButtonElement>) => {
    if (!offer.combo_id) return;
    if (add({ id: offer.combo_id, name: offer.nome, price: Number(offer.preco_venda), ...(choice ? { offer_choice: choice } : {}) })) {
      fly(pointFromEvent(event));
      toast.success("Adicionado à sacola. Suas escolhas ficaram no resumo do pedido.");
      onClose();
    }
  };

  return <Dialog open={!!offer} onOpenChange={handleClose}>
    <DialogContent className="max-h-[88dvh] overflow-y-auto rounded-2xl">
      <DialogTitle className="text-xl font-extrabold">{offer.nome}</DialogTitle>
      <DialogDescription>{offer.composicao_texto}</DialogDescription>
      <div className="rounded-xl border border-primary/30 bg-primary/10 p-4">
        <p className="text-2xl font-black">{brl(Number(offer.preco_venda))}</p>
        <p className="mt-1 text-xs text-muted-foreground">Preço final oficial desta opção.</p>
      </div>
      {offer.tipo_item === "combo" && <>
        <fieldset className="space-y-2"><legend className="mb-2 text-sm font-bold">Energético</legend>{(offer.subcategoria === "Bally 2L" ? ["Bally 2L"] : ["Red Bull", "Monster"]).map((item) => <button key={item} type="button" aria-pressed={energy === item} onClick={() => setEnergy(item)} className={`flex w-full items-center justify-between rounded-xl border p-3 text-sm font-semibold ${energy === item ? "border-primary bg-primary/10" : "border-border"}`}>{offer.subcategoria === "Bally 2L" ? "1 Bally 2L" : `${item} — 5 latas`}{energy === item && <Check className="size-4" />}</button>)}</fieldset>
        <fieldset className="space-y-2"><legend className="mb-2 text-sm font-bold">Gelo</legend>{ICE_OPTIONS.map((item) => <button key={item} type="button" aria-pressed={ice === item} onClick={() => setIce(item)} className={`flex w-full items-center justify-between rounded-xl border p-3 text-sm font-semibold ${ice === item ? "border-primary bg-primary/10" : "border-border"}`}>{item}{ice === item && <Check className="size-4" />}</button>)}</fieldset>
        <Button className="w-full" disabled={!energy || !ice || !offer.combo_id} onClick={addOffer}><Plus className="mr-2 size-4" />Adicionar combo · {brl(Number(offer.preco_venda))}</Button>
      </>}
      {offer.tipo_item === "copao" && <>
        <p className="text-xs text-muted-foreground">Red Bull 250 ml e Monster 473 ml têm o mesmo preço. Bally é apenas 1 dose de ~200 ml, nunca a garrafa de 2L.</p>
        <div className="grid gap-2 sm:grid-cols-2">{(offer.subcategoria === "Bally (1 dose)" ? ["Bally — 1 dose"] : ["Red Bull — 250 ml", "Monster — 473 ml"]).map((item) => <button key={item} type="button" aria-pressed={energy === item} onClick={() => setEnergy(item)} className={`rounded-xl border p-3 text-sm font-bold ${energy === item ? "border-primary bg-primary/10" : "border-border"}`}>{item}{item.startsWith("Bally") && <span className="ml-2 text-[10px] text-primary">Mais em conta</span>}</button>)}</div>
        <fieldset className="space-y-2"><legend className="mb-2 text-sm font-bold">Gelo para o copão</legend>{["Porção de gelo filtrado", "Gelo saborizado — 1 unidade"].map((item) => <button key={item} type="button" aria-pressed={ice === item} onClick={() => setIce(item)} className={`flex w-full items-center justify-between rounded-xl border p-3 text-sm font-semibold ${ice === item ? "border-primary bg-primary/10" : "border-border"}`}>{item}{ice === item && <Check className="size-4" />}</button>)}</fieldset>
        <p className="rounded-lg bg-muted p-3 text-xs text-muted-foreground">Inclui 1 dose do destilado + {offer.subcategoria === "Bally (1 dose)" ? "1 dose servida de Bally (~200 ml)" : "1 lata de energético (escolha Red Bull 250 ml ou Monster 473 ml)"} + gelo. Sem saco de gelo de 5 kg ou kit de 5 gelos.</p>
        <Button className="w-full" disabled={!energy || !ice || !offer.combo_id} onClick={addOffer}><Plus className="mr-2 size-4" />Adicionar copão · {brl(Number(offer.preco_venda))}</Button>
      </>}
      {isHouse && <>
        <p className="rounded-lg bg-muted p-3 text-xs text-muted-foreground">{houseDescription}</p>
        <Button className="w-full" disabled={!offer.combo_id} onClick={addOffer}><Plus className="mr-2 size-4" />Adicionar · {brl(Number(offer.preco_venda))}</Button>
      </>}
    </DialogContent>
  </Dialog>;
}
