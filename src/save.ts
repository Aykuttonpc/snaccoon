import type { Streak } from './daily.ts';
import { MIXES, type Mix } from './powers.ts';
import type { Suit } from './raccoon.ts';
import { FIRST_TASKS, wantOf, type Open, type Tally } from './tasks.ts';

export type Price = { coins: number } | { usd: string } | null;
export type Costume = { id: Suit; name: string; price: Price };
export const COSTUMES: Costume[] = [
  { id: 'plain', name: 'Just Rocky', price: null },
  { id: 'ninja', name: 'Night Ninja', price: { coins: 300 } },
  { id: 'cowboy', name: 'Snack Sheriff', price: { coins: 900 } },
  { id: 'party', name: 'Party Animal', price: { coins: 2000 } },
  { id: 'pizza', name: 'Extra Cheese', price: { usd: '$1.99' } },
  { id: 'shark', name: 'Land Shark', price: { usd: '$2.99' } },
  { id: 'astro', name: 'Space Snacker', price: { usd: '$2.99' } },
  { id: 'king', name: 'Trash King', price: { usd: '$4.99' } },
];
export const ALL = { sku: 'pack_dumpster', name: 'The Whole Dumpster', usd: '$9.99', what: 'Every costume in the shop.' };

/** Lifetime counters for the badges; `chain` is a record, the rest add up. */
export type Totals = { snacks: number; gold: number; boom: number; chain: number; nights: number };
export const noTotals = (): Totals => ({ snacks: 0, gold: 0, boom: 0, chain: 0, nights: 0 });
export const addUp = (a: Totals, t: Tally): Totals => ({ snacks: a.snacks + t.soda + t.chips + t.candy + t.donut + t.gold, gold: a.gold + t.gold, boom: a.boom + t.boom, chain: Math.max(a.chain, t.chain), nights: a.nights + t.nights });
export type Save = { best: number; night: number; runs: number; coins: number; suits: Suit[]; suit: Suit; all: boolean; tried: string[];
  found: Mix[]; streak: Streak; daily: { day: number; drops: number[] }; tasks: Open[]; nextTask: number; nudge: 'new' | 'on' | 'off'; totals: Totals; badges: Record<string, number> };
export const newSave = (): Save => ({ best: 0, night: 1, runs: 0, coins: 0, suits: ['plain'], suit: 'plain', all: false, tried: [],
  found: [], streak: { days: 0, last: 0 }, daily: { day: -1, drops: [] }, tasks: FIRST_TASKS.map((t) => ({ ...t })), nextTask: 3, nudge: 'new', totals: noTotals(), badges: {} });

export const owns = (s: Save, id: Suit) => s.all || s.suits.includes(id);
export const give = (s: Save, id: Suit): Save => ({ ...s, suits: s.suits.includes(id) ? s.suits : [...s.suits, id], suit: id });
export function buy(s: Save, id: Suit): Save | null {
  const p = COSTUMES.find((c) => c.id === id)?.price;
  if (!p || !('coins' in p) || owns(s, id) || s.coins < p.coins) return null;
  return give({ ...s, coins: s.coins - p.coins }, id);
}

/** Anything odd in the stored text falls back to a fresh value instead of breaking the start. */
export function readSave(text: string | null): Save {
  const s = newSave();
  try {
    const v = JSON.parse(text ?? 'null');
    if (!v || typeof v !== 'object') return s;
    const num = (k: 'best' | 'night' | 'runs' | 'coins') => { if (Number.isFinite(v[k]) && v[k] >= s[k]) s[k] = v[k]; };
    num('best'); num('night'); num('runs'); num('coins');
    s.all = v.all === true;
    if (Array.isArray(v.tried)) s.tried = v.tried.filter((x: unknown) => typeof x === 'string');
    if (Array.isArray(v.suits)) s.suits = COSTUMES.map((c) => c.id).filter((id) => id === 'plain' || v.suits.includes(id));
    if (COSTUMES.some((c) => c.id === v.suit) && owns(s, v.suit)) s.suit = v.suit;
    const whole = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 0;
    if (Array.isArray(v.found)) s.found = MIXES.map((m) => m.id).filter((id) => v.found.includes(id));
    if (whole(v.streak?.days) && whole(v.streak?.last)) s.streak = { days: v.streak.days, last: v.streak.last };
    if (whole(v.daily?.day) && Array.isArray(v.daily.drops) && v.daily.drops.every(whole)) s.daily = { day: v.daily.day, drops: v.daily.drops };
    if (Array.isArray(v.tasks) && v.tasks.length === 3 && whole(v.nextTask) && v.tasks.every((t: Open) => whole(t?.k) && whole(t.at) && t.k < v.nextTask && t.at < wantOf(t.k))) {
      s.tasks = v.tasks.map((t: Open) => ({ k: t.k, at: t.at })); s.nextTask = v.nextTask;
    }
    for (const k of Object.keys(s.totals) as (keyof Totals)[]) if (whole(v.totals?.[k])) s.totals[k] = v.totals[k];
    for (const [k, n] of Object.entries(v.badges ?? {})) if (whole(n)) s.badges[k] = Math.min(n, 3);
    if (v.nudge === 'on' || v.nudge === 'off') s.nudge = v.nudge;
  } catch {}
  return s;
}
