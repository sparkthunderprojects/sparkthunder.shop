/** Face-landmark geometry for the virtual try-on. Pure functions, so the maths can be tested without a camera. */
export type Pt = { x: number; y: number };
export type Region = "lips" | "cheeks" | "eyes";

/** Which part of the face a product is worn on, from its category (and name as a fallback). Foundation and skin care are not tried on. */
export function regionFor(category: string, name = ""): Region | null {
  const s = `${category} ${name}`.toLowerCase();
  if (/\b(lip|lips|lipstick|gloss|lacquer)\b/.test(s) || category === "lips") return "lips";
  if (/\b(cheek|cheeks|blush|bronze|bronzer)\b/.test(s) || category === "cheeks") return "cheeks";
  if (/\b(eye|eyes|eyeshadow|eye-shadow|shadow)\b/.test(s) || category === "eyes") return "eyes";
  return null;
}

/** "#c76b7a" or "#c76" to [r, g, b]; null when it is not a hex colour. */
export function hexToRgb(hex: string): [number, number, number] | null {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  const h = m[1].length === 3 ? m[1].split("").map((c) => c + c).join("") : m[1];
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

/** MediaPipe Face Mesh landmark numbers. */
export const LIPS_OUTER = [61, 146, 91, 181, 84, 17, 314, 405, 321, 375, 291, 409, 270, 269, 267, 0, 37, 39, 40, 185];
export const LIPS_INNER = [78, 95, 88, 178, 87, 14, 317, 402, 318, 324, 308, 415, 310, 311, 312, 13, 82, 81, 80, 191];
export const CHEEK_CENTRES = [205, 425];
export const FACE_SIDES = [234, 454];
export const CHIN_TOP = [152, 10];
export const LIDS = [[33, 246, 161, 160, 159, 158, 157, 173, 133], [263, 466, 388, 387, 386, 385, 384, 398, 362]];

const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);
export const toPixels = (lm: Pt[], idx: number[], w: number, h: number): Pt[] => idx.map((i) => ({ x: lm[i].x * w, y: lm[i].y * h }));

/** The width of the face in pixels, the scale for blush size and eyeshadow height. */
export const faceWidth = (lm: Pt[], w: number, h: number) => dist({ x: lm[FACE_SIDES[0]].x * w, y: lm[FACE_SIDES[0]].y * h }, { x: lm[FACE_SIDES[1]].x * w, y: lm[FACE_SIDES[1]].y * h });

/** Unit vector pointing from the chin to the forehead, so "up" follows a tilted head. */
export function upVector(lm: Pt[], w: number, h: number): Pt {
  const chin = { x: lm[CHIN_TOP[0]].x * w, y: lm[CHIN_TOP[0]].y * h }, top = { x: lm[CHIN_TOP[1]].x * w, y: lm[CHIN_TOP[1]].y * h };
  const d = dist(chin, top) || 1;
  return { x: (top.x - chin.x) / d, y: (top.y - chin.y) / d };
}

/** Eyeshadow area: the lid line, lifted towards the brow by most at the middle and not at all at the corners. */
export function eyeshadowPolygon(lid: Pt[], up: Pt, height: number): Pt[] {
  const n = lid.length;
  const lift = lid.map((_, i) => height * Math.sin((Math.PI * i) / (n - 1)));
  return [...lid, ...lid.map((p, i) => ({ x: p.x + up.x * lift[i], y: p.y + up.y * lift[i] })).reverse()];
}
