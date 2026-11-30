import { useEffect, useState } from "react";
import { Clock3 } from "lucide-react";
import { isStoreOpen } from "@/lib/store-settings";
import { useStoreSettings } from "@/hooks/use-store-settings";

export function StoreStatusBadge() {
  const { data: settings, isLoading, isError } = useStoreSettings();
  const [, setMinute] = useState(0);

  useEffect(() => {
    const interval = window.setInterval(() => setMinute((minute) => minute + 1), 60_000);
    return () => window.clearInterval(interval);
  }, []);

  const status = settings ? isStoreOpen(settings.hours_mode, settings.operating_hours) : null;
  const isOpen = status?.isOpen ?? false;
  const label = isLoading
    ? "Verificando horário"
    : isError || !settings
      ? "Horário indisponível"
      : isOpen
        ? status?.closeTimeDisplay === "Forçado"
            ? "Aberto agora"
            : `Aberto até ${status?.closeTimeDisplay}`
          : "Fechado agora";

  return (
    <span className="inline-flex items-center gap-2.5 rounded-full bg-[#1f2126] px-3.5 py-2.5 text-[11px] font-bold tracking-wide text-white shadow-[0_3px_0_#f2b63d]">
      <span className="relative flex size-2.5 shrink-0 items-center justify-center">
        {isOpen && <span aria-hidden="true" className="absolute size-full animate-ping rounded-full bg-[#f2b63d]/70" />}
        <span className={`relative size-2 rounded-full ${isOpen ? "bg-[#f2b63d]" : "bg-[#ff6b61]"}`} />
      </span>
      <Clock3 className="size-3.5 text-[#f2b63d]" />
      <span>{label}</span>
    </span>
  );
}
