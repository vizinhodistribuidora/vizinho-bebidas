import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { House } from "lucide-react";

export function Logo({ onClick }: { onClick?: () => void }) {
  const [pulse, setPulse] = useState(false);

  const returnHome = () => {
    onClick?.();
    setPulse(true);
    window.setTimeout(() => setPulse(false), 850);
    window.dispatchEvent(new Event("vizinho-home-reset"));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <Link
      to="/"
      onClick={returnHome}
      aria-label="Vizinho Distribuidora — Início"
      className={`group relative flex w-[78px] shrink-0 flex-col items-center gap-1.5 rounded-full p-1 transition-transform duration-500 [transition-timing-function:cubic-bezier(.2,1.4,.4,1)] hover:scale-[1.04] active:scale-95 ${pulse ? "animate-logo-home-pulse" : ""}`}
    >
      <span className="logo-medallion relative grid size-[68px] place-items-center overflow-hidden rounded-full border border-[#F2B63D] bg-[radial-gradient(circle_at_35%_25%,#fff9e8,#e7d9b6_60%,#b8893c)] shadow-[0_8px_22px_-7px_rgba(0,0,0,0.72),inset_0_1px_3px_rgba(255,255,255,0.8)]">
        <span aria-hidden="true" className="pointer-events-none absolute inset-[3px] rounded-full border border-[#8d6427]/70" />
        <span aria-hidden="true" className="pointer-events-none absolute inset-[6px] rounded-full border border-white/55" />
        <img
          src="/logo-vizinho.jpeg"
          alt=""
          className="relative z-10 size-[56px] rounded-full object-contain mix-blend-multiply"
        />
        <span aria-hidden="true" className="logo-sheen pointer-events-none absolute inset-0 z-20 rounded-full" />
      </span>
      <span className="inline-flex items-center gap-1 rounded-full border border-[#F2B63D]/50 bg-[#251710] px-2 py-1 text-[9px] font-extrabold uppercase tracking-[0.08em] text-[#F2B63D] shadow-md transition-transform duration-300 group-active:scale-90">
        <House className="size-2.5" /> Início
      </span>
    </Link>
  );
}
