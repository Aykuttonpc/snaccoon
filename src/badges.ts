/** Long goals over everything the player ever did, paid in the same coins as costumes. */
import { claim, closest, stepOf, waiting, type Badge } from './climb.ts';
import type { Save } from './save.ts';
import { COSTUMES } from './save.ts';
import { MIXES } from './powers.ts';

export const BADGES: Badge<Save>[] = [
  { id: 'snacks', name: 'Snack Bandit', what: (n) => `Eat ${n} snacks`, at: [150, 1500, 8000], of: (s) => s.totals.snacks },
  { id: 'gold', name: 'Gold Digger', what: (n) => `Eat ${n} gold snacks`, at: [5, 50, 250], of: (s) => s.totals.gold },
  { id: 'boom', name: 'Shake It Up', what: (n) => `Set off ${n} explosions`, at: [10, 100, 500], of: (s) => s.totals.boom },
  { id: 'chain', name: 'Chain Reaction', what: (n) => `${n} snacks in one drop`, at: [15, 30, 45], of: (s) => s.totals.chain },
  { id: 'nights', name: 'Night Shift', what: (n) => `Clear ${n} nights`, at: [10, 60, 250], of: (s) => s.totals.nights },
  { id: 'mixes', name: 'Mad Mixer', what: (n) => (n === 1 ? 'Make a secret power' : `Make ${n} secret powers`), at: [1, Math.ceil(MIXES.length / 2), MIXES.length], of: (s) => s.found.length },
  { id: 'suits', name: 'Best Dressed', what: (n) => (n === 1 ? 'Get a new costume' : `Get ${n} costumes`), at: [1, 2, 3], of: (s) => (s.all ? COSTUMES.length : s.suits.length) - 1 },
  { id: 'days', name: 'Regular Suspect', what: (n) => `${n} daily nights in a row`, at: [3, 7, 30], of: (s) => s.streak.days },
];
export const badgePay = (tier: number) => [60, 200, 600][tier];
export type Row = { id: string; name: string; text: string; have: number; need: number; part: number; ready: boolean; all: boolean; tier: number; pay: number };
const rowOf = (s: Save, b: Badge<Save>): Row => {
  const n = stepOf(s, b);
  return { id: b.id, name: b.name, text: b.what(n.need), have: n.have, need: n.need, part: n.part, ready: n.ready, all: n.all, tier: n.tier, pay: n.all ? 0 : badgePay(n.tier) };
};
export const rowsOf = (s: Save) => BADGES.map((b) => rowOf(s, b));
export const readyIn = (s: Save) => waiting(s, BADGES);
/** A badge that can be taken comes first, then the one with the least left to do. */
export function nearOf(s: Save): Row | null {
  const b = BADGES.find((x) => stepOf(s, x).ready) ?? closest(s, BADGES)?.badge;
  return b ? rowOf(s, b) : null;
}
export function takeBadge(s: Save, id: string): { save: Save; row: Row } | null {
  const b = BADGES.find((x) => x.id === id);
  if (!b) return null;
  const row = rowOf(s, b), got = claim(s, b);
  return got === s ? null : { save: { ...got, coins: got.coins + row.pay }, row };
}
