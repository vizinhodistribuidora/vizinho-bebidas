export function Logo({ inverse = false }: { inverse?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <div className={`flex size-9 items-center justify-center rounded-[8px] bg-primary text-lg font-extrabold text-primary-foreground ${inverse ? "" : "shadow-card"}`}>V</div>
      <div className="leading-tight">
        <p className={`text-base font-extrabold tracking-tight ${inverse ? "text-white" : "text-foreground"}`}>Vizinho</p>
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-primary">Distribuidora</p>
      </div>
    </div>
  );
}
