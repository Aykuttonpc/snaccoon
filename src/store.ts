import type { Suit } from './raccoon.ts';
import { ALL, COSTUMES, type Save } from './save.ts';

export const SITE = 'https://aykuttonpc.github.io/snaccoon/';
export const skuOf = (id: Suit) => `costume_${id}`;
const GOODS: Record<string, Suit> = Object.fromEntries(COSTUMES.filter((c) => c.price && 'usd' in c.price).map((c) => [skuOf(c.id), c.id]));
export const SKUS = [...Object.keys(GOODS), ALL.sku];
export const costumeOf = (sku: string): Suit | null => GOODS[sku] ?? null;

/** The store can report one payment many times, so a second time returns the same save. What is worn never changes here. */
export function grant(s: Save, sku: string): Save {
  if (sku === ALL.sku) return s.all ? s : { ...s, all: true };
  const id = GOODS[sku];
  return !id || s.suits.includes(id) ? s : { ...s, suits: COSTUMES.map((c) => c.id).filter((x) => x === id || s.suits.includes(x)) };
}
