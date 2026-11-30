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

  if (isLoading || isError || !settings) {
    return (
      <span className="inline-flex min-h-11 items-center gap-2 border-l-4 border-[#f2b63d] bg-[#1f2126] px-3.5 py-2 text-xs font-bold text-white shadow-[3px_3px_0px_#f2b63d]">
        <Clock className="size-4 text-[#f2b63d]" />
        {isLoading ? "Conferindo funcionamento" : "Horário indisponível"}
      </span>
    );
  }

  const status = isStoreOpen(settings.hours_mode, settings.operating_hours);

  return (
    <span className={`inline-flex min-h-11 items-center gap-2 border-l-4 px-3.5 py-2 text-xs font-extrabold shadow-[3px_3px_0px_#1f2126] ${status.isOpen ? "border-emerald-700 bg-[#dff0df] text-[#173e25]" : "border-[#ff0000] bg-[#f8e5df] text-[#651f1a]"}`}>
      {status.isOpen ? <CheckCircle2 className="size-4 shrink-0 text-emerald-800" /> : <XCircle className="size-4 shrink-0 text-[#c3261c]" />}
      <span>{status.isOpen ? (status.closeTimeDisplay === "Forçado" ? "Aberto agora" : `Aberto até ${status.closeTimeDisplay}`) : "Fechado agora"}</span>
    </span>
  );
}
