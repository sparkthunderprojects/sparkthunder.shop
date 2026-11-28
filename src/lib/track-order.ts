/**
 * Turn what a customer types into the stored order number ("PREFIX-1042"). Accepts "1042", "#1042", "prefix 1042" or the full number,
 * in any case. Returns "" when it cannot be an order number.
 */
export function normaliseOrderNumber(input: string, prefix: string): string {
  const raw = input.trim().replace(/^#/, "").trim();
  if (!raw) return "";
  const p = prefix.trim().toUpperCase();
  const m = raw.toUpperCase().match(/^(?:([A-Z][A-Z0-9]*)[\s-]*)?(\d{3,12})$/);
  if (!m) return "";
  if (m[1] && p && m[1] !== p) return "";
  return p ? `${p}-${m[2]}` : m[2];
}
