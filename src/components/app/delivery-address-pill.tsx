import { MapPin } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { useCustomer } from "@/components/app/customer-context";
import { useStoreSettings } from "@/hooks/use-store-settings";

export function DeliveryAddressPill() {
  const { profile, ready } = useCustomer();
  const { data: settings } = useStoreSettings();
  const address = profile.addresses.find((item) => item.id === profile.defaultAddressId) ?? profile.addresses[0];
  const deliveryAddress = address ? `${address.street}, ${address.number}` : settings?.store_address ?? "Endereço da loja";

  return (
    <Link
      to="/perfil"
      aria-label={address ? `Entregar em: ${deliveryAddress}. Toque para alterar endereço` : "Onde vamos entregar? Cadastre seu endereço"}
      className="inline-flex min-h-11 min-w-0 max-w-full items-center gap-2 border-b-2 border-[#f2b63d] bg-white px-3 py-2 text-left text-xs font-semibold text-[#1f2126] transition-colors hover:border-[#ff0000] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f2b63d]"
    >
      <MapPin className="size-4 shrink-0 text-[#ff0000]" />
      <span className="min-w-0 truncate">
        {address
          ? <>Entregar em: <strong>{deliveryAddress}</strong></>
          : ready
            ? <>Loja: <strong>{deliveryAddress}</strong></>
            : "Endereço de entrega"}
      </span>
    </Link>
  );
}
