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

type PaymentMethodsModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function PaymentMethodsModal({ open, onOpenChange }: PaymentMethodsModalProps) {
  const { isAuthorized } = useAdminSession();
  const { data: settings, isLoading: settingsLoading } = useStoreSettings();
  const { mutateAsync: saveSettings, isPending: isSaving } = useSaveStoreSettings();
  const queryClient = useQueryClient();

  const [paymentMethods, setPaymentMethods] = useState(() => settings?.payment_methods ?? DEFAULT_STORE_SETTINGS.payment_methods);

  useEffect(() => {
    if (!open) {
      setPaymentMethods(settings?.payment_methods ?? DEFAULT_STORE_SETTINGS.payment_methods);
    }
  }, [open, settings]);

  const onSubmit = async () => {
    try {
      await saveSettings({
        payment_methods: paymentMethods,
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
          <DialogTitle>Formas de Pagamento</DialogTitle>
          <DialogDescription>Configure quais formas de pagamento a loja aceita.</DialogDescription>
        </DialogHeader>

        {settingsLoading ? (
          <p className="text-sm text-muted-foreground">Carregando configurações…</p>
        ) : (
          <form className="space-y-4 p-4">
            {/* Pix */}
            <div className="space-y-2 p-3 border rounded-[8px] bg-card shadow-sm">
              <div className="flex items-center justify-between">
                <label className="text-sm font-semibold text-foreground">Pix</label>
                <Switch
                  checked={paymentMethods.pix.enabled}
                  onCheckedChange={(checked) => setPaymentMethods((prev) => ({ ...prev, pix: { ...prev.pix, enabled: checked } }))}
                />
              </div>
              {paymentMethods.pix.enabled && (
                <>
                  <div>
                    <label className="block text-[10px] text-muted-foreground mb-1">Chave Pix</label>
                    <Input
                      value={paymentMethods.pix.pix_key ?? ""}
                      onChange={(e) =>
                        setPaymentMethods((prev) => ({ ...prev, pix: { ...prev.pix, pix_key: e.target.value } }))
                      }
                      placeholder="Chave Pix da loja"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-muted-foreground mb-1">Titular</label>
                    <Input
                      value={paymentMethods.pix.pix_holder ?? ""}
                      onChange={(e) =>
                        setPaymentMethods((prev) => ({ ...prev, pix: { ...prev.pix, pix_holder: e.target.value } }))
                      }
                      placeholder="Nome do recebedor"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-muted-foreground mb-1">Observação</label>
                    <Input
                      value={paymentMethods.pix.note ?? ""}
                      onChange={(e) =>
                        setPaymentMethods((prev) => ({ ...prev, pix: { ...prev.pix, note: e.target.value } }))
                      }
                      placeholder="Observação para WhatsApp"
                    />
                  </div>
                </>
              )}
            </div>

            {/* Cartão */}
            <div className="space-y-2 p-3 border rounded-[8px] bg-card shadow-sm">
              <div className="flex items-center justify-between">
                <label className="text-sm font-semibold text-foreground">Cartão na Entrega</label>
                <Switch
                  checked={paymentMethods.card.enabled}
                  onCheckedChange={(checked) =>
                    setPaymentMethods((prev) => ({ ...prev, card: { ...prev.card, enabled: checked } }))
                  }
                />
              </div>
              {paymentMethods.card.enabled && (
                <div>
                  <label className="block text-[10px] text-muted-foreground mb-1">Observação</label>
                  <Input
                    value={paymentMethods.card.note ?? ""}
                    onChange={(e) =>
                      setPaymentMethods((prev) => ({ ...prev, card: { ...prev.card, note: e.target.value } }))
                    }
                    placeholder="Aviso de maquininha"
                  />
                </div>
              )}
            </div>

            {/* Dinheiro */}
            <div className="space-y-2 p-3 border rounded-[8px] bg-card shadow-sm">
              <div className="flex items-center justify-between">
                <label className="text-sm font-semibold text-foreground">Dinheiro</label>
                <Switch
                  checked={paymentMethods.cash.enabled}
                  onCheckedChange={(checked) =>
                    setPaymentMethods((prev) => ({ ...prev, cash: { ...prev.cash, enabled: checked } }))
                  }
                />
              </div>
              {paymentMethods.cash.enabled && (
                <>
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={paymentMethods.cash.allow_change}
                      onCheckedChange={(checked) =>
                        setPaymentMethods((prev) => ({ ...prev, cash: { ...prev.cash, allow_change: checked } }))
                      }
                    />
                    <label className="text-sm text-foreground">Permitir solicitar troco</label>
                  </div>
                  <div>
                    <label className="block text-[10px] text-muted-foreground mb-1">Observação</label>
                    <Input
                      value={paymentMethods.cash.note ?? ""}
                      onChange={(e) =>
                        setPaymentMethods((prev) => ({ ...prev, cash: { ...prev.cash, note: e.target.value } }))
                      }
                      placeholder="Observação para WhatsApp"
                    />
                  </div>
                </>
              )}
            </div>

            <Button type="button" onClick={onSubmit} disabled={isSaving || !isAuthorized} className="w-full">
              {isSaving ? "Salvando…" : "Salvar Formas de Pagamento"}
            </Button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}