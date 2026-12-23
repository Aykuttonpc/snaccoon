import { bankOf, type Drop } from './drop.ts';
import type { Levels, Power } from './powers.ts';

export const DROPS = 3, LAST = 4;
const GOALS = [2000, 20000, 150000, 1000000];
export const goalOf = (night: number) => (night <= LAST ? GOALS[night - 1] : GOALS[LAST - 1] * 8 ** (night - LAST));

export type Run = { night: number; left: number; got: number; total: number; best: number; levels: Levels; drops: number; helped: boolean };
export const newRun = (): Run => ({ night: 1, left: DROPS, got: 0, total: 0, best: 0, levels: {}, drops: 0, helped: false });
export type After = 'next' | 'cleared' | 'won' | 'lost';

export function bank(r: Run, d: Drop): After {
  const n = bankOf(d);
  r.got += n; r.total += n; r.best = Math.max(r.best, n); r.left--; r.drops++;
  if (r.got < goalOf(r.night)) return r.left > 0 ? 'next' : 'lost';
  const last = r.night === LAST;
  r.night++; r.got = 0; r.left = DROPS;
  return last ? 'won' : 'cleared';
}
export const grow = (r: Run, p: Power) => { r.levels = { ...r.levels, [p]: (r.levels[p] ?? 0) + 1 }; };
export const again = (r: Run) => { r.left = 1; r.helped = true; };
export const coinsOf = (r: Run) => 20 + (r.night - 1) * 60 + r.drops * 5;

export function short(n: number): string {
  if (n < 10000) return Math.floor(n).toLocaleString('en-US');
  const units = ['K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx'];
  let i = -1;
  while (n >= 1000 && i < units.length - 1) { n /= 1000; i++; }
  return (n >= 100 ? Math.floor(n).toString() : (Math.floor(n * 10) / 10).toString()) + units[i];
}
