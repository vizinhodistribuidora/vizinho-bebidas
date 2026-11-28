"use client";

import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useStoreSettings, useSaveStoreSettings } from "@/hooks/use-store-settings";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { useAdminSession } from "@/hooks/use-admin-session";
import { DEFAULT_STORE_SETTINGS } from "@/lib/store-settings";
import type { HoursMode, OperatingDay } from "@/lib/database.types";

type HoursModeModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function HoursModeModal({ open, onOpenChange }: HoursModeModalProps) {
  const { isAuthorized } = useAdminSession();
  const { data: settings, isLoading: settingsLoading } = useStoreSettings();
  const { mutateAsync: saveSettings, isPending: isSaving } = useSaveStoreSettings();
  const queryClient = useQueryClient();

  const [mode, setMode] = useState<HoursMode>("auto");
  const [closedMessage, setClosedMessage] = useState("");
  const [hours, setHours] = useState<OperatingDay[]>([]);

  useEffect(() => {
    if (!open) {
      setMode(settings?.hours_mode ?? "auto");
      setClosedMessage(settings?.closed_message ?? DEFAULT_STORE_SETTINGS.closed_message);
      setHours(settings?.operating_hours ?? DEFAULT_STORE_SETTINGS.operating_hours);
    }
  }, [open, settings]);

  const updateDay = (day: number, patch: Partial<OperatingDay>) => {
    setHours((prev) => prev.map((d) => (d.day === day ? { ...d, ...patch } : d)));
  };

  const onSubmit = async () => {
    try {
      await saveSettings({
        hours_mode: mode,
        closed_message: closedMessage,
        operating_hours: hours,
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
          <DialogTitle>Horário de Funcionamento</DialogTitle>
          <DialogDescription>Configure o modo de operação e o horário da loja.</DialogDescription>
        </DialogHeader>

        {settingsLoading ? (
          <p className="text-sm text-muted-foreground">Carregando configurações…</p>
        ) : (
          <form className="space-y-4 p-4">
            <div>
              <label className="mb-2 block text-sm font-semibold text-foreground">Modo de operação</label>
              <Select value={mode} onValueChange={(value) => setMode(value as HoursMode)}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Selecione o modo" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="auto">Automático pela agenda semanal</SelectItem>
                  <SelectItem value="force_open">Forçar Aberto agora</SelectItem>
                  <SelectItem value="force_closed">Forçar Fechado agora</SelectItem>
                </SelectContent>
              </Select>
              <p className="mt-2 text-xs text-muted-foreground">
                Automático segue a tabela da semana. Forçar Aberto/Fechado ignora a agenda para controle manual.
              </p>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-foreground">Mensagem quando fechado</label>
              <Input
                value={closedMessage}
                onChange={(e) => setClosedMessage(e.target.value)}
                placeholder="Mensagem exibida quando a loja estiver fechada"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-foreground">Horário por dia</label>
              <div className="space-y-2">
                {hours.map((day) => (
                  <div key={day.day} className="space-y-2 rounded-[8px] border border-border bg-card p-3 shadow-card">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-bold text-foreground">{day.label}</p>
                      <label className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
                        <Switch
                          checked={day.is_open}
                          onCheckedChange={(checked) => updateDay(day.day, { is_open: checked })}
                        />
                        {day.is_open ? "Aberto" : "Fechado"}
                      </label>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="mb-1 block text-[10px] font-medium text-muted-foreground">Abrir</label>
                        <Input
                          type="time"
                          value={day.open_time}
                          disabled={!day.is_open}
                          onChange={(e) => updateDay(day.day, { open_time: e.target.value })}
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[10px] font-medium text-muted-foreground">Fechar</label>
                        <Input
                          type="time"
                          value={day.close_time}
                          disabled={!day.is_open}
                          onChange={(e) => updateDay(day.day, { close_time: e.target.value })}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <Button type="button" onClick={onSubmit} disabled={isSaving || !isAuthorized} className="w-full">
              {isSaving ? "Salvando…" : "Salvar Horário"}
            </Button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}