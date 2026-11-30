import { useEffect, useState } from "react";
import { Clock, CheckCircle2, XCircle } from "lucide-react";
import { isStoreOpen } from "@/lib/store-settings";
import { useStoreSettings } from "@/hooks/use-store-settings";

type StoreStatusBadgeProps = { variant?: "default" | "hero" };

export function StoreStatusBadge({ variant = "default" }: StoreStatusBadgeProps) {
  const { data: settings, isLoading, isError } = useStoreSettings();
  const [, setMinute] = useState(0);

  useEffect(() => {
    const interval = window.setInterval(() => setMinute((minute) => minute + 1), 60_000);
    return () => window.clearInterval(interval);
  }, []);

  const isHero = variant === "hero";
  const shell = isHero
    ? "flex min-h-12 items-center gap-2.5 border-l-2 border-[#f2b63d] pl-3 text-white"
    : "flex items-center gap-1.5 rounded-full border border-[#1F2126]/15 bg-white px-3 py-2 text-[10px] font-semibold text-[#1F2126]";
  const label = isHero ? "block text-[10px] font-bold uppercase tracking-[0.13em] text-white" : "";
  const detail = isHero ? "block text-sm font-extrabold" : "";
  const icon = isHero ? "size-4" : "size-3";
  const loadingCopy = isHero ? "Conferindo horário" : "Verificando horário";
  const unavailableCopy = isHero ? "Horário indisponível" : "Horário indisponível";

  if (isLoading) {
    return (
      <span className={shell}>
        <Clock className={icon} />
        {isHero ? <span><span className={label}>Funcionamento</span><span className={detail}>{loadingCopy}</span></span> : loadingCopy}
      </span>
    );
  }

  if (isError || !settings) {
    return (
      <span className={shell}>
        <Clock className={icon} />
        {isHero ? <span><span className={label}>Funcionamento</span><span className={detail}>{unavailableCopy}</span></span> : unavailableCopy}
      </span>
    );
  }

  const status = isStoreOpen(settings.hours_mode, settings.operating_hours);

  if (status.isOpen) {
    return (
      <span className={shell}>
        <CheckCircle2 className={`${icon} ${isHero ? "text-[#f2b63d]" : "text-emerald-700"}`} />
        {isHero ? (
          <span><span className={label}>Funcionamento</span><span className={detail}>{status.closeTimeDisplay === "Forçado" ? "Aberto agora" : `Aberto até ${status.closeTimeDisplay}`}</span></span>
        ) : status.closeTimeDisplay === "Forçado" ? "Aberto agora" : `Aberto até ${status.closeTimeDisplay}`}
      </span>
    );
  }

  return (
    <span className={shell}>
      <XCircle className={`${icon} ${isHero ? "text-[#ff5555]" : "text-rose-700"}`} />
      {isHero ? <span><span className={label}>Funcionamento</span><span className={detail}>Fechado agora</span></span> : "Fechado"}
    </span>
  );
}
