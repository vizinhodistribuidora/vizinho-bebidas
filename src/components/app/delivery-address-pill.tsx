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
      className="inline-flex min-w-0 max-w-full items-center gap-2 rounded-full border border-[#1F2126]/15 bg-white px-3 py-2 text-left text-xs font-semibold text-[#1F2126] shadow-sm transition hover:border-[#F2B63D]"
    >
      <MapPin className="size-4 shrink-0 text-[#FF0000]" />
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
