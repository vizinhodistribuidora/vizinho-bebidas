import { useEffect, useState } from "react";
import { Clock, CheckCircle2, XCircle } from "lucide-react";
import { isStoreOpen } from "@/lib/store-settings";
import { useStoreSettings } from "@/hooks/use-store-settings";

export function StoreStatusBadge() {
  const { data: settings, isLoading, isError } = useStoreSettings();
  const [, setMinute] = useState(0);

  useEffect(() => {
    const interval = window.setInterval(() => setMinute((minute) => minute + 1), 60_000);
    return () => window.clearInterval(interval);
  }, []);

  if (isLoading) {
    return (
      <span className="flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.07] px-3 py-2 text-[10px] font-semibold text-white/70">
        <Clock className="size-3" />
        Verificando horário
      </span>
    );
  }

  if (isError || !settings) {
    return (
      <span className="flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.07] px-3 py-2 text-[10px] font-semibold text-white/70">
        <Clock className="size-3" />
        Horário indisponível
      </span>
    );
  }

  const status = isStoreOpen(settings.hours_mode, settings.operating_hours);

  if (status.isOpen) {
    return (
      <span className="flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-2 text-[10px] font-bold text-emerald-300">
        <CheckCircle2 className="size-3 text-emerald-300" />
        {status.closeTimeDisplay === "Forçado" ? "Aberto agora" : `Aberto até ${status.closeTimeDisplay}`}
      </span>
    );
  }

  return (
    <span className="flex items-center gap-1.5 rounded-full border border-rose-400/30 bg-rose-400/10 px-3 py-2 text-[10px] font-bold text-rose-300">
      <XCircle className="size-3 text-rose-300" />
      Fechado
    </span>
  );
}
