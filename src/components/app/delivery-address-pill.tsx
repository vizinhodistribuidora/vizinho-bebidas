import { MapPin } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { useCustomer } from "@/components/app/customer-context";

export function DeliveryAddressPill() {
  const { profile, ready } = useCustomer();
  const address = profile.addresses.find((item) => item.id === profile.defaultAddressId) ?? profile.addresses[0];

  return (
    <Link
      to="/perfil"
      aria-label={address ? `Entregar em: ${address.street}, ${address.number}. Toque para alterar endereço` : "Onde vamos entregar? Cadastre seu endereço"}
      className="inline-flex min-w-0 max-w-full items-center gap-2 rounded-full border border-white/15 bg-white/[0.07] px-3 py-2 text-left text-[11px] font-semibold text-white/90 shadow-sm backdrop-blur-md transition hover:border-[#F2B63D]/50 hover:bg-white/10"
    >
      <MapPin className="size-3.5 shrink-0 text-[#F2B63D]" />
      <span className="min-w-0 truncate">
        {address
          ? <>Entregar em: <strong>{address.street}, {address.number}</strong></>
          : ready
            ? "Onde vamos entregar?"
            : "Endereço de entrega"}
      </span>
    </Link>
  );
}
