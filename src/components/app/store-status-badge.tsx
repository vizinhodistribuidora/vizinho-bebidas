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
      <span className="flex items-center gap-1.5 rounded-full border border-[#1F2126]/15 bg-white px-3 py-2 text-[10px] font-semibold text-[#1F2126]">
        <Clock className="size-3" />
        Verificando horário
      </span>
    );
  }

  if (isError || !settings) {
    return (
      <span className="flex items-center gap-1.5 rounded-full border border-[#1F2126]/15 bg-white px-3 py-2 text-[10px] font-semibold text-[#1F2126]">
        <Clock className="size-3" />
        Horário indisponível
      </span>
    );
  }

  const status = isStoreOpen(settings.hours_mode, settings.operating_hours);

  if (status.isOpen) {
    return (
      <span className="flex items-center gap-1.5 rounded-full border border-emerald-700/20 bg-emerald-50 px-3 py-2 text-[10px] font-bold text-emerald-800">
        <CheckCircle2 className="size-3 text-emerald-700" />
        {status.closeTimeDisplay === "Forçado" ? "Aberto agora" : `Aberto até ${status.closeTimeDisplay}`}
      </span>
    );
  }

  return (
    <span className="flex items-center gap-1.5 rounded-full border border-rose-700/20 bg-rose-50 px-3 py-2 text-[10px] font-bold text-rose-800">
      <XCircle className="size-3 text-rose-700" />
      Fechado
    </span>
  );
}
