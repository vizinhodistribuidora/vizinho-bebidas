import { describe, expect, it } from "vitest";
import { emailForAdminAlias } from "@/lib/admin-auth";

describe("emailForAdminAlias", () => {
  it("accepts the two approved aliases regardless of case and whitespace", () => {
    expect(emailForAdminAlias(" @Ygor ")).toBe("ygor@vizinho.local");
    expect(emailForAdminAlias("@yuri")).toBe("yuri@vizinho.local");
  });

  it("rejects arbitrary aliases and email-like input", () => {
    expect(emailForAdminAlias("admin")).toBeNull();
    expect(emailForAdminAlias("someone@example.com")).toBeNull();
  });
});
