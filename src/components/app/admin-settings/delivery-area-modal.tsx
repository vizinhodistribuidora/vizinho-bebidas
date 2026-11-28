"use client";

import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useStoreSettings, useSaveStoreSettings } from "@/hooks/use-store-settings";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { useAdminSession } from "@/hooks/use-admin-session";
import { DEFAULT_STORE_SETTINGS } from "@/lib/store-settings";

type DeliveryAreaModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function DeliveryAreaModal({ open, onOpenChange }: DeliveryAreaModalProps) {
  const { isAuthorized } = useAdminSession();
  const { data: settings, isLoading: settingsLoading } = useStoreSettings();
  const { mutateAsync: saveSettings, isPending: isSaving } = useSaveStoreSettings();
  const queryClient = useQueryClient();

  const [storeCep, setStoreCep] = useState("");
  const [storeAddress, setStoreAddress] = useState("");
  const [maxRadius, setMaxRadius] = useState("8");
  const [neighborhoods, setNeighborhoods] = useState<string[]>([]);
  const [allowPickup, setAllowPickup] = useState(true);
  const [newNeighborhood, setNewNeighborhood] = useState("");

  useEffect(() => {
    if (!open) {
      setStoreCep(settings?.store_cep ?? "");
      setStoreAddress(settings?.store_address ?? "");
      setMaxRadius(String(settings?.max_delivery_radius_km ?? DEFAULT_STORE_SETTINGS.max_delivery_radius_km));
      setNeighborhoods(settings?.allowed_neighborhoods ?? []);
      setAllowPickup(settings?.allow_pickup ?? true);
      setNewNeighborhood("");
    }
  }, [open, settings]);

  const addNeighborhood = () => {
    const value = newNeighborhood.trim();
    if (value && !neighborhoods.includes(value)) {
      setNeighborhoods((prev) => [...prev, value]);
      setNewNeighborhood("");
    }
  };

  const onSubmit = async () => {
    try {
      await saveSettings({
        store_cep: storeCep,
        store_address: storeAddress,
        max_delivery_radius_km: Number(maxRadius) || DEFAULT_STORE_SETTINGS.max_delivery_radius_km,
        allowed_neighborhoods: neighborhoods,
        allow_pickup: allowPickup,
      });
      onOpenChange(false);
      void queryClient.invalidateQueries({ queryKey: ["store-settings"] });
    } catch {
      // mutation reports the error
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Área de Entrega</DialogTitle>
          <DialogDescription>Configure o endereço base da distribuidora, raio de entrega e bairros atendidos.</DialogDescription>
        </DialogHeader>

        {settingsLoading ? (
          <p className="text-sm text-muted-foreground">Carregando configurações…</p>
        ) : (
          <form className="space-y-4 p-4">
            <div>
              <label className="mb-2 block text-sm font-semibold text-foreground">CEP da Distribuidora</label>
              <Input value={storeCep} onChange={(e) => setStoreCep(e.target.value)} placeholder="00000-000" maxLength={9} />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-foreground">Endereço / Referência</label>
              <Input value={storeAddress} onChange={(e) => setStoreAddress(e.target.value)} placeholder="Rua das Flores, 120 - Centro" />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-foreground">Raio Máximo de Entrega (km)</label>
              <Input type="number" min="0" step="0.1" value={maxRadius} onChange={(e) => setMaxRadius(e.target.value)} />
              <p className="mt-1 text-xs text-muted-foreground">Clientes fora deste raio não poderão receber entrega.</p>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-foreground">Bairros Atendidos</label>
              <div className="mb-2 flex flex-wrap gap-2">
                {neighborhoods.map((nb) => (
                  <div key={nb} className="flex items-center gap-1 rounded-[6px] border border-border bg-muted px-2 py-1 text-xs">
                    {nb}
                    <button type="button" onClick={() => setNeighborhoods((prev) => prev.filter((n) => n !== nb))} className="text-accent-red hover:underline">
                      ×
                    </button>
                  </div>
                ))}
              </div>
              <div className="flex gap-2">
                <Input value={newNeighborhood} onChange={(e) => setNewNeighborhood(e.target.value)} placeholder="Novo bairro" />
                <Button type="button" size="sm" onClick={addNeighborhood}>
                  Adicionar
                </Button>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">Pressione Enter para adicionar um bairro.</p>
            </div>

            <div className="flex items-center gap-2">
              <Switch checked={allowPickup} onCheckedChange={setAllowPickup} />
              <label className="text-sm font-semibold text-foreground">Permitir retirada no balcão</label>
            </div>

            <Button type="button" onClick={onSubmit} disabled={isSaving || !isAuthorized} className="w-full">
              {isSaving ? "Salvando…" : "Salvar Área de Entrega"}
            </Button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}