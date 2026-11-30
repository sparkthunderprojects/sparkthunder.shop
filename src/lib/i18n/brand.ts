import { NEUTRAL_PAIRS } from "./phrases/neutral";
import { translate, type Dict } from "./dictionaries";

const NEUTRAL = new Map(NEUTRAL_PAIRS.map(([from, to]) => [from, to] as const));

/**
 * A translate function for one store. The original Sparkthunder store gets the wording as written. Every other store is its own
 * brand: lines that talk about Sparkthunder's franchises or shared account are swapped for neutral wording, {store} is filled in
 * with its name, and any remaining mention of "Sparkthunder" becomes the store's own name.
 */
export function makeT(dict: Dict, brand: string | null) {
  return (key: string, vars?: Record<string, string | number>): string => {
    if (!brand) return translate(dict, key, vars);
    const text = translate(dict, NEUTRAL.get(key) ?? key, { store: brand, ...vars });
    return text.replace(/Sparkthunder/g, brand);
  };
}
