"use client";

import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useStoreSettings, useSaveStoreSettings } from "@/hooks/use-store-settings";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useAdminSession } from "@/hooks/use-admin-session";
import { DEFAULT_STORE_SETTINGS } from "@/lib/store-settings";
import type { DeliveryTier } from "@/lib/database.types";

type DeliveryFeeModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function DeliveryFeeModal({ open, onOpenChange }: DeliveryFeeModalProps) {
  const { isAuthorized } = useAdminSession();
  const { data: settings, isLoading: settingsLoading } = useStoreSettings();
  const { mutateAsync: saveSettings, isPending: isSaving } = useSaveStoreSettings();
  const queryClient = useQueryClient();

  const [tiers, setTiers] = useState<DeliveryTier[]>([]);
  const [freeShipping, setFreeShipping] = useState("");

  useEffect(() => {
    if (!open) {
      setTiers(settings?.delivery_tiers ?? DEFAULT_STORE_SETTINGS.delivery_tiers);
      setFreeShipping(
        settings?.free_shipping_min_order != null ? String(settings.free_shipping_min_order) : ""
      );
    }
  }, [open, settings]);

  const updateTier = (index: number, patch: Partial<DeliveryTier>) => {
    setTiers((prev) => prev.map((t, i) => (i === index ? { ...t, ...patch } : t)));
  };

  const addTier = () => {
    const last = tiers[tiers.length - 1];
    setTiers((prev) => [
      ...prev,
      { min_km: last?.max_km ?? 0, max_km: (last?.max_km ?? 0) + 2, fee: 5 },
    ]);
  };

  const removeTier = (index: number) => {
    setTiers((prev) => prev.filter((_, i) => i !== index));
  };

  const onSubmit = async () => {
    try {
      await saveSettings({
        delivery_tiers: tiers,
        free_shipping_min_order: freeShipping.trim() === "" ? null : Number(freeShipping),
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
          <DialogTitle>Taxa de Entrega</DialogTitle>
          <DialogDescription>Referência: Rua Benedito dos Reis Fortes, 85. Até 2 km: R$ 2; acima de 2 até 3 km: R$ 8; acima de 3 até 4 km: R$ 15. Acima de 4 km, confirme a disponibilidade. O cálculo usa distância em linha reta.</DialogDescription>
        </DialogHeader>

        {settingsLoading ? (
          <p className="text-sm text-muted-foreground">Carregando configurações…</p>
        ) : (
          <form className="space-y-4 p-4">
            <div>
              <label className="mb-2 block text-sm font-semibold text-foreground">Faixas de Taxa (De X km até Y km → R$ taxa)</label>
              <div className="space-y-2">
                {tiers.map((tier, index) => (
                  <div key={index} className="space-y-2 rounded-[8px] border border-border bg-card p-3 shadow-card">
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="mb-1 block text-[10px] text-muted-foreground">De (km)</label>
                        <Input type="number" min="0" step="0.1" value={tier.min_km} onChange={(e) => updateTier(index, { min_km: Number(e.target.value) })} />
                      </div>
                      <div>
                        <label className="mb-1 block text-[10px] text-muted-foreground">até (km)</label>
                        <Input type="number" min="0" step="0.1" value={tier.max_km} onChange={(e) => updateTier(index, { max_km: Number(e.target.value) })} />
                      </div>
                      <div>
                        <label className="mb-1 block text-[10px] text-muted-foreground">R$ taxa</label>
                        <Input type="number" min="0" step="0.01" value={tier.fee} onChange={(e) => updateTier(index, { fee: Number(e.target.value) })} />
                      </div>
                    </div>
                    <Button type="button" variant="ghost" size="sm" className="text-accent-red" onClick={() => removeTier(index)}>
                      Remover faixa
                    </Button>
                  </div>
                ))}
              </div>
              <Button type="button" variant="outline" size="sm" className="mt-2" onClick={addTier}>
                + Adicionar faixa
              </Button>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-foreground">Pedido Mínimo para Frete Grátis (R$)</label>
              <Input type="number" min="0" step="0.01" value={freeShipping} onChange={(e) => setFreeShipping(e.target.value)} placeholder="0 (desativar)" />
              <p className="mt-1 text-xs text-muted-foreground">Deixe vazio ou 0 para desativar o frete grátis por valor mínimo.</p>
            </div>

            <Button type="button" onClick={onSubmit} disabled={isSaving || !isAuthorized} className="w-full">
              {isSaving ? "Salvando…" : "Salvar Taxa de Entrega"}
            </Button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}