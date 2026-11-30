import { useState } from "react";
import { Link } from "@tanstack/react-router";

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
      className={`group relative grid size-[76px] shrink-0 place-items-center transition-[transform,filter] duration-500 [transition-timing-function:cubic-bezier(.2,1.4,.4,1)] hover:rotate-[-3deg] hover:scale-[1.06] hover:drop-shadow-[0_0_12px_rgba(242,182,61,0.38)] active:scale-95 ${pulse ? "animate-logo-home-pulse" : ""}`}
    >
      <img
        src="/logo-vizinho.png"
        alt=""
        draggable={false}
        className="block h-auto w-auto max-h-full max-w-full object-contain p-1"
      />
    </Link>
  );
}
