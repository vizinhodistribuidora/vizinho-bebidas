export const authorizedAdminIds = [
  "622d44a0-701b-4918-9e89-8b682b25ce9d",
  "9d468f20-bf5e-4d3c-9dd9-04ba399d1641",
] as const;

export function isAuthorizedAdmin(userId: string | undefined): boolean {
  return Boolean(userId && authorizedAdminIds.includes(userId as (typeof authorizedAdminIds)[number]));
}
