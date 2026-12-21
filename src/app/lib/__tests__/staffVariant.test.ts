import { describe, expect, it } from "vitest";
import { staffVariantPath } from "../staffVariant";

const SESSION = ["uc_consent", "sb-abcdef-auth-token"];

describe("staffVariantPath", () => {
  it("sends signed-in visitors to the per-request page", () => {
    expect(staffVariantPath("/matches/12", SESSION)).toBe("/matches/12/staff");
    expect(staffVariantPath("/matches/12/", SESSION)).toBe("/matches/12/staff");
    expect(staffVariantPath("/article/ultrachamp", SESSION)).toBe("/article/ultrachamp/staff");
  });

  it("recognises a session split in chunks", () => {
    expect(staffVariantPath("/matches/12", ["sb-abcdef-auth-token.0"])).toBe("/matches/12/staff");
  });

  it("keeps everyone else on the cached page", () => {
    expect(staffVariantPath("/matches/12", [])).toBeNull();
    expect(staffVariantPath("/matches/12", ["uc_consent"])).toBeNull();
    // Set while signing in, before there is a session.
    expect(staffVariantPath("/matches/12", ["sb-abcdef-auth-token-code-verifier"])).toBeNull();
  });

  it("leaves every other path alone", () => {
    for (const p of ["/", "/matches", "/matches/", "/matches/12/staff", "/articles", "/OMADA/3", "/api/matches/12"]) {
      expect(staffVariantPath(p, SESSION), p).toBeNull();
    }
  });
});
