import { describe, expect, it } from "vitest";
import { regionFor, hexToRgb, eyeshadowPolygon, upVector, LIPS_OUTER, LIPS_INNER } from "../src/lib/tryon/geometry";

describe("virtual try-on geometry", () => {
  it("chooses the face region from the category", () => {
    expect(regionFor("lips")).toBe("lips");
    expect(regionFor("cheeks")).toBe("cheeks");
    expect(regionFor("eyes")).toBe("eyes");
    expect(regionFor("foundation")).toBeNull();
    expect(regionFor("face", "Luminous Powder Compact")).toBeNull();
    expect(regionFor("misc", "Rose Blush Powder")).toBe("cheeks");
  });
  it("reads hex colours", () => {
    expect(hexToRgb("#c76b7a")).toEqual([199, 107, 122]);
    expect(hexToRgb("fff")).toEqual([255, 255, 255]);
    expect(hexToRgb("red")).toBeNull();
  });
  it("lifts eyeshadow most in the middle and not at the corners", () => {
    const lid = [{ x: 0, y: 10 }, { x: 5, y: 8 }, { x: 10, y: 10 }];
    const poly = eyeshadowPolygon(lid, { x: 0, y: -1 }, 6);
    expect(poly).toHaveLength(6);
    expect(poly[3].y).toBeCloseTo(10); // corner: no lift
    expect(poly[4].y).toBeCloseTo(2);  // middle: lifted by the full height
  });
  it("finds up from the chin to the forehead", () => {
    const lm = Array.from({ length: 468 }, () => ({ x: 0, y: 0 }));
    lm[152] = { x: 0.5, y: 0.9 }; lm[10] = { x: 0.5, y: 0.1 };
    const u = upVector(lm, 100, 100);
    expect(u.x).toBeCloseTo(0); expect(u.y).toBeCloseTo(-1);
  });
  it("has complete lip outlines", () => { expect(LIPS_OUTER).toHaveLength(20); expect(LIPS_INNER).toHaveLength(20); });
});
