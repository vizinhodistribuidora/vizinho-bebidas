import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { z } from "zod";

export const addressSchema = z.object({
  id: z.string(), label: z.string().max(40), cep: z.string().max(9), street: z.string().min(2, "Informe a rua").max(150), number: z.string().min(1, "Informe o número ou S/N").max(20), complement: z.string().max(120), neighborhood: z.string().min(2, "Informe o bairro").max(100), city: z.string().min(2, "Informe a cidade").max(100), state: z.string().length(2, "Informe a UF"), lat: z.number().min(-90).max(90).nullable(), lng: z.number().min(-180).max(180).nullable(),
});
export type SavedAddress = z.infer<typeof addressSchema>;
const profileSchema = z.object({ deviceId: z.string(), name: z.string(), whatsapp: z.string(), addresses: z.array(addressSchema), defaultAddressId: z.string().nullable() });
export type CustomerProfile = z.infer<typeof profileSchema>;
const emptyProfile: CustomerProfile = { deviceId: "", name: "", whatsapp: "", addresses: [], defaultAddressId: null };
export const emptyAddress = (): SavedAddress => ({ id: crypto.randomUUID(), label: "Casa", cep: "", street: "", number: "", complement: "", neighborhood: "", city: "", state: "MG", lat: null, lng: null });
export const addressText = (address: SavedAddress) => `${address.street}, ${address.number}${address.complement ? `, ${address.complement}` : ""} — ${address.neighborhood}, ${address.city}/${address.state}${address.cep ? `, CEP ${address.cep}` : ""}`;

type Context = { profile: CustomerProfile; ready: boolean; save: (profile: CustomerProfile) => boolean };
const CustomerContext = createContext<Context | null>(null);
export function CustomerProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState(emptyProfile);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let loaded: CustomerProfile = { ...emptyProfile, deviceId: crypto.randomUUID() };
    try {
      const result = profileSchema.safeParse(JSON.parse(localStorage.getItem("vizinho-customer") ?? "null"));
      if (result.success) loaded = result.data;
      localStorage.setItem("vizinho-customer", JSON.stringify(loaded));
    } catch { /* Private browsing may deny storage. */ }
    setProfile(loaded);
    setReady(true);
  }, []);
  const save = (next: CustomerProfile) => {
    setProfile(next);
    try { localStorage.setItem("vizinho-customer", JSON.stringify(next)); return true; } catch { return false; }
  };
  return <CustomerContext.Provider value={{ profile, ready, save }}>{children}</CustomerContext.Provider>;
}
export function useCustomer() {
  const context = useContext(CustomerContext);
  if (!context) throw new Error("useCustomer fora do CustomerProvider");
  return context;
}
