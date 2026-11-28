import { describe, expect, it } from "vitest";
import { normaliseOrderNumber } from "../src/lib/track-order";

describe("normaliseOrderNumber", () => {
  it("accepts the bare number, a hash, or the full number in any case", () => {
    expect(normaliseOrderNumber("1042", "SPK")).toBe("SPK-1042");
    expect(normaliseOrderNumber(" #1042 ", "SPK")).toBe("SPK-1042");
    expect(normaliseOrderNumber("spk-1042", "SPK")).toBe("SPK-1042");
    expect(normaliseOrderNumber("SPK 1042", "SPK")).toBe("SPK-1042");
  });
  it("rejects other prefixes and rubbish", () => {
    expect(normaliseOrderNumber("XYZ-1042", "SPK")).toBe("");
    expect(normaliseOrderNumber("", "SPK")).toBe("");
    expect(normaliseOrderNumber("12", "SPK")).toBe("");
    expect(normaliseOrderNumber("abc", "SPK")).toBe("");
    expect(normaliseOrderNumber("1042; drop table", "SPK")).toBe("");
  });
});
