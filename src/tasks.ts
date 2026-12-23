import type { Drop, Happening } from './drop.ts';

export type Count = 'soda' | 'chips' | 'candy' | 'donut' | 'gold' | 'button' | 'boom' | 'split' | 'can' | 'sweep' | 'chain' | 'crowd' | 'drops' | 'nights' | 'daily' | 'mixes';
export type Tally = Record<Count, number>;
export const newTally = (): Tally =>
  ({ soda: 0, chips: 0, candy: 0, donut: 0, gold: 0, button: 0, boom: 0, split: 0, can: 0, sweep: 0, chain: 0, crowd: 0, drops: 0, nights: 0, daily: 0, mixes: 0 });

export function note(t: Tally, e: Happening, d: Drop) {
  if (e.is === 'pop') { t[e.kind]++; t.chain = Math.max(t.chain, e.chain); }
  else if (e.is === 'button' || e.is === 'boom' || e.is === 'split' || e.is === 'can' || e.is === 'sweep') t[e.is]++;
  t.crowd = Math.max(t.crowd, d.coons.length);
}

/** `once` has to happen in a single drop; everything else adds up over days. */
type Task = { of: Count; n: number; once?: boolean; text: (n: number) => string };
export const TASKS: Task[] = [
  { of: 'donut', n: 12, once: true, text: (n) => `Eat ${n} donuts in one drop` },
  { of: 'can', n: 3, text: (n) => `Hit the trash can ${n} times` },
  { of: 'soda', n: 30, text: (n) => `Pop ${n} soda cans` },
  { of: 'chain', n: 30, once: true, text: (n) => `Eat ${n} snacks in one drop` },
  { of: 'split', n: 15, text: (n) => `Split ${n} raccoons` },
  { of: 'daily', n: 1, text: (n) => (n > 1 ? `Play ${n} daily machines` : 'Play the daily machine') },
  { of: 'gold', n: 10, text: (n) => `Eat ${n} gold snacks` },
  { of: 'crowd', n: 6, once: true, text: (n) => `Have ${n} raccoons out at once` },
  { of: 'mixes', n: 1, text: (n) => (n > 1 ? `Make ${n} secret powers` : 'Make a secret power') },
  { of: 'candy', n: 15, once: true, text: (n) => `Eat ${n} candies in one drop` },
  { of: 'nights', n: 3, text: (n) => `Clear ${n} nights` },
  { of: 'button', n: 25, text: (n) => `Hit ${n} neon buttons` },
  { of: 'sweep', n: 1, text: (n) => (n > 1 ? `Empty the machine ${n} times` : 'Empty the whole machine') },
  { of: 'chips', n: 60, text: (n) => `Eat ${n} bags of chips` },
  { of: 'boom', n: 40, text: (n) => `Set off ${n} explosions` },
];

/** `k` counts through the list, and every full round of it asks for half as much again. */
export type Open = { k: number; at: number };
export const FIRST_TASKS: Open[] = [{ k: 0, at: 0 }, { k: 1, at: 0 }, { k: 2, at: 0 }];
const round = (k: number) => Math.floor(k / TASKS.length);
export const taskOf = (k: number) => TASKS[k % TASKS.length];
export const wantOf = (k: number) => Math.ceil(taskOf(k).n * (1 + 0.5 * Math.min(round(k), 4)));
export const payOf = (k: number) => 40 + 20 * Math.min(round(k), 4);
export const sayOf = (k: number) => taskOf(k).text(wantOf(k));

/** Adds one drop to the open tasks. A finished one pays and makes room for the next in line. */
export function progress(open: Open[], next: number, t: Tally): { open: Open[]; next: number; done: number[] } {
  const done: number[] = [];
  const now = open.map((o) => {
    const { of, once } = taskOf(o.k), at = Math.min(wantOf(o.k), once ? Math.max(o.at, t[of]) : o.at + t[of]);
    if (at < wantOf(o.k)) return { k: o.k, at };
    done.push(o.k);
    return { k: next++, at: 0 };
  });
  return { open: now, next, done };
}
