const adminEmails: Record<string, string> = {
  "@ygor": "ygor@vizinho.local",
  "@yuri": "yuri@vizinho.local",
};

export function emailForAdminAlias(alias: string): string | null {
  return adminEmails[alias.trim().toLowerCase()] ?? null;
}
