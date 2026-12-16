import { describe, expect, it } from "vitest";
import { commonPrefixLength, formatAmount } from "./api";

describe("formatAmount", () => {
  it("formats the amounts we actually credited on testnet", () => {
    expect(formatAmount("60000000")).toBe("6");
    expect(formatAmount("25000000")).toBe("2.5");
    expect(formatAmount("33000000")).toBe("3.3");
    expect(formatAmount("85000000")).toBe("8.5");
  });

  it("keeps all seven decimal places", () => {
    expect(formatAmount("1")).toBe("0.0000001");
    expect(formatAmount("1234567")).toBe("0.1234567");
    expect(formatAmount("10000001")).toBe("1.0000001");
  });

  it("trims trailing zeros but never significant digits", () => {
    expect(formatAmount("10000000")).toBe("1");
    expect(formatAmount("10100000")).toBe("1.01");
    expect(formatAmount("0")).toBe("0");
  });

  it("groups thousands", () => {
    expect(formatAmount("10000000000")).toBe("1,000");
    expect(formatAmount("12345678900000")).toBe("1,234,567.89");
  });

  it("survives amounts past 2^53", () => {
    // The whole reason this is string surgery: Number() would round these.
    // 2^53 is 9007199254740992, so this balance is comfortably beyond it.
    expect(formatAmount("92233720368547758070000000")).toBe(
      "9,223,372,036,854,775,807",
    );
    // i128::MAX — 39 digits, so the last 7 are the fraction.
    expect(formatAmount("170141183460469231731687303715884105727")).toBe(
      "17,014,118,346,046,923,173,168,730,371,588.4105727",
    );
  });

  it("handles negatives", () => {
    expect(formatAmount("-25000000")).toBe("-2.5");
  });

  it("respects a different decimal count", () => {
    expect(formatAmount("12345", 2)).toBe("123.45");
    expect(formatAmount("5", 0)).toBe("5");
  });
});

describe("commonPrefixLength", () => {
  // Real addresses derived from one vault: identical contract id, different
  // mux id. The dashboard dims the shared part to show they are one contract.
  const a =
    "WBJCYSFNWHN5M47FJIRADKPJQHWC3473SKPAUIWH76C3RJKRALKX4AAAAAAAAAAAAFXCG";
  const b =
    "WBJCYSFNWHN5M47FJIRADKPJQHWC3473SKPAUIWH76C3RJKRALKX4AAAAAAAAAAAAIGRG";

  it("finds the shared vault prefix", () => {
    const shared = commonPrefixLength([a, b]);
    expect(shared).toBeGreaterThan(50);
    expect(a.slice(0, shared)).toBe(b.slice(0, shared));
    expect(a[shared]).not.toBe(b[shared]);
  });

  it("returns 0 for fewer than two values", () => {
    expect(commonPrefixLength([])).toBe(0);
    expect(commonPrefixLength([a])).toBe(0);
  });

  it("returns 0 when nothing is shared", () => {
    expect(commonPrefixLength(["abc", "xyz"])).toBe(0);
  });

  it("handles identical values without running off the end", () => {
    expect(commonPrefixLength([a, a])).toBe(a.length);
  });

  it("is bounded by the shortest value", () => {
    expect(commonPrefixLength(["abcdef", "abc"])).toBe(3);
  });
});
