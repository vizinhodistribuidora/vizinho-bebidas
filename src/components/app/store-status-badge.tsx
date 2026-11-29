"use client";

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Clock, CheckCircle2, XCircle } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { isStoreOpen, DEFAULT_STORE_SETTINGS } from "@/lib/store-settings";
import type { StoreSettings } from "@/lib/database.types";

export function StoreStatusBadge() {
  const { data: settings, isLoading, dataUpdatedAt } = useQuery({
    queryKey: ["store-status"],
    enabled: Boolean(supabase),
    queryFn: async (): Promise<StoreSettings> => {
      if (!supabase) throw new Error("Supabase não configurado");
      const { data, error } = await supabase
        .from("store_settings")
        .select("*")
        .eq("id", "default")
        .single();
      if (error) throw error;
      return data as StoreSettings;
    },
    staleTime: 60 * 1000,
    refetchInterval: 60 * 1000,
  });

  const status = useMemo(() => {
    const s = settings ?? {
      hours_mode: DEFAULT_STORE_SETTINGS.hours_mode,
      operating_hours: DEFAULT_STORE_SETTINGS.operating_hours,
      closed_message: DEFAULT_STORE_SETTINGS.closed_message,
    };
    return isStoreOpen(s.hours_mode, s.operating_hours);
  }, [settings, dataUpdatedAt]);

  if (isLoading) {
    return (
      <span className="flex items-center gap-1.5 rounded-[6px] border border-border bg-muted px-2 py-1 text-[10px] font-semibold text-muted-foreground">
        <Clock className="size-3" />
        Carregando…
      </span>
    );
  }

  if (status.isOpen) {
    const closingTime = status.closeTimeDisplay;
    return (
      <span className="flex items-center gap-1.5 rounded-[6px] border border-emerald-400/40 bg-emerald-400/10 px-2 py-1 text-[10px] font-bold text-emerald-400">
        <CheckCircle2 className="size-3 text-emerald-400" />
        {closingTime === "Forçado" ? "Aberto" : `Aberto até ${closingTime}`}
      </span>
    );
  }

  return (
    <span className="flex items-center gap-1.5 rounded-[6px] border border-accent-red bg-accent-red/10 px-2 py-1 text-[10px] font-bold text-accent-red">
      <XCircle className="size-3 text-accent-red" />
      Fechado
    </span>
  );
}
