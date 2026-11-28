export function Logo({ inverse = false }: { inverse?: boolean }) {
  return (
    <span
      className={`relative block h-[72px] w-36 shrink-0 overflow-hidden sm:w-40 ${inverse ? "rounded-[8px] bg-card shadow-card" : ""}`}
      aria-label="Vizinho Distribuidora"
    >
      <img
        src="/vizinho-logo.jpg"
        alt="Vizinho Distribuidora"
        className="size-full object-cover object-[center_58%] mix-blend-multiply"
      />
    </span>
  );
}
