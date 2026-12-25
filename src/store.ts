import type { Suit } from './raccoon.ts';
import { ALL, COSTUMES, owns, type Save } from './save.ts';

export const SITE = 'https://aykuttonpc.github.io/snaccoon/';
export const skuOf = (id: Suit) => `costume_${id}`;
const GOODS: Record<string, Suit> = Object.fromEntries(COSTUMES.filter((c) => c.price && 'usd' in c.price).map((c) => [skuOf(c.id), c.id]));
export const SKUS = [...Object.keys(GOODS), ALL.sku];
/** Nothing here can be bought twice. */
export const AGAIN: string[] = [];
/** Costumes that can be worn for one free game, best first. */
const TRY: Suit[] = ['shark', 'astro', 'king', 'pizza'];
export const untried = (s: Save) => TRY.filter((id) => !s.tried.includes(id) && !owns(s, id));
export const costumeOf = (sku: string): Suit | null => GOODS[sku] ?? null;

/** The store can report one payment many times, so a second time returns the same save. What is worn never changes here. */
export function grant(s: Save, sku: string): Save {
  if (sku === ALL.sku) return s.all ? s : { ...s, all: true };
  const id = GOODS[sku];
  return !id || s.suits.includes(id) ? s : { ...s, suits: COSTUMES.map((c) => c.id).filter((x) => x === id || s.suits.includes(x)) };
}
