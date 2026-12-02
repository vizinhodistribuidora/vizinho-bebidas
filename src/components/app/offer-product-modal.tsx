import { useEffect, useState, type MouseEvent } from "react";
import { Check, Plus } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useCart } from "@/components/app/cart-context";
import type { CatalogOffer } from "@/hooks/use-public-offers";
import { brl } from "@/lib/format";
import { pointFromEvent, useFlyToBag } from "@/components/app/fly-to-bag";

const ICE_OPTIONS = ["5 gelos saborizados", "1 saco de gelo filtrado 5 kg"];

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

  const selectedEnergy = offer.tipo_item === "combo" && offer.subcategoria === "Bally 2L"
    ? "1 energético Bally 2L"
    : offer.tipo_item === "combo"
      ? `${energy} — 5 latas`
      : offer.subcategoria === "Bally (1 dose)"
        ? "Bally — 1 dose"
        : `${energy} — 1 lata`;
  const selectedIce = ice || "1 saco de gelo filtrado 5 kg";
  const choice = offer.tipo_item === "combo" ? `${selectedEnergy} + ${selectedIce}` : offer.tipo_item === "copao" ? `${selectedEnergy} + ${selectedIce}` : "";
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
        <fieldset className="space-y-2"><legend className="mb-2 text-sm font-bold">Energético</legend>{(offer.subcategoria === "Bally 2L" ? ["Bally 2L"] : ["Red Bull", "Monster"]).map((item) => <button key={item} type="button" aria-pressed={energy === item} onClick={() => setEnergy(item)} className={`flex w-full items-center justify-between rounded-xl border p-3 text-sm font-semibold ${energy === item ? "border-primary bg-primary/10" : "border-border"}`}>{offer.subcategoria === "Bally 2L" ? "1 energético Bally 2L" : `${item} — 5 latas`}{energy === item && <Check className="size-4" />}</button>)}</fieldset>
        <fieldset className="space-y-2"><legend className="mb-2 text-sm font-bold">Gelo</legend>{ICE_OPTIONS.map((item) => <button key={item} type="button" aria-pressed={ice === item} onClick={() => setIce(item)} className={`flex w-full items-center justify-between rounded-xl border p-3 text-sm font-semibold ${ice === item ? "border-primary bg-primary/10" : "border-border"}`}>{item}{ice === item && <Check className="size-4" />}</button>)}</fieldset>
        <Button className="w-full" disabled={!energy || !ice || !offer.combo_id} onClick={addOffer}><Plus className="mr-2 size-4" />Adicionar combo · {brl(Number(offer.preco_venda))}</Button>
      </>}
      {offer.tipo_item === "copao" && <>
        <p className="text-xs text-muted-foreground">Escolha o energético. O preço do copão não muda.</p>
        <div className="grid gap-2 sm:grid-cols-2">{(offer.subcategoria === "Bally (1 dose)" ? ["Bally — 1 dose"] : ["Red Bull", "Monster"]).map((item) => <button key={item} type="button" aria-pressed={energy === item} onClick={() => setEnergy(item)} className={`rounded-xl border p-3 text-sm font-bold ${energy === item ? "border-primary bg-primary/10" : "border-border"}`}>{item}</button>)}</div>
        <fieldset className="space-y-2"><legend className="mb-2 text-sm font-bold">Gelo</legend>{ICE_OPTIONS.map((item) => <button key={item} type="button" aria-pressed={ice === item} onClick={() => setIce(item)} className={`flex w-full items-center justify-between rounded-xl border p-3 text-sm font-semibold ${ice === item ? "border-primary bg-primary/10" : "border-border"}`}>{item}{ice === item && <Check className="size-4" />}</button>)}</fieldset>
        <p className="rounded-lg bg-muted p-3 text-xs text-muted-foreground">{offer.subcategoria === "Bally (1 dose)" ? "Inclui 1 dose da bebida + 1 dose servida da garrafa de Bally 2L + gelo. Não entregamos a garrafa de 2L." : "Inclui 1 dose da bebida + 1 lata de energético + gelo."}</p>
        <Button className="w-full" disabled={!energy || !ice || !offer.combo_id} onClick={addOffer}><Plus className="mr-2 size-4" />Adicionar copão · {brl(Number(offer.preco_venda))}</Button>
      </>}
      {offer.tipo_item === "drink_pronto" && <>
        <p className="rounded-lg bg-muted p-3 text-xs text-muted-foreground">{offer.produto_key === "drink-pronto-skol-beats" || offer.produto_key === "drink-pronto-xeque-mate" ? "1 lata ou 1 long neck do produto + gelo." : "1 dose de Busca Brisa + gelo correspondente + 1 Sprite 200 ml."}</p>
        <Button className="w-full" disabled={!offer.combo_id} onClick={addOffer}><Plus className="mr-2 size-4" />Adicionar drink · {brl(Number(offer.preco_venda))}</Button>
      </>}
    </DialogContent>
  </Dialog>;
}
