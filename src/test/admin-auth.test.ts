import { describe, expect, it } from "vitest";
import { authorizedAdminIds, isAuthorizedAdmin } from "@/lib/admin-auth";

describe("isAuthorizedAdmin", () => {
  it("authorizes only the two approved Supabase user IDs", () => {
    expect(authorizedAdminIds).toEqual([
      "622d44a0-701b-4918-9e89-8b682b25ce9d",
      "9d468f20-bf5e-4d3c-9dd9-04ba399d1641",
    ]);
    expect(isAuthorizedAdmin("622d44a0-701b-4918-9e89-8b682b25ce9d")).toBe(true);
    expect(isAuthorizedAdmin("9d468f20-bf5e-4d3c-9dd9-04ba399d1641")).toBe(true);
    expect(isAuthorizedAdmin("00000000-0000-0000-0000-000000000000")).toBe(false);
    expect(isAuthorizedAdmin(undefined)).toBe(false);
  });
});
