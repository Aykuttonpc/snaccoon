import type { Twist } from './drop.ts';
import type { Levels } from './powers.ts';

const DAY = 864e5, FIRST = Date.UTC(2026, 11, 20) / DAY;
/** The calendar day where the player is, as a number that grows by one every midnight. */
export const dayOf = (now: Date) => Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / DAY - FIRST;

export type Special = Twist & { name: string; par: number; what: string; color: string; levels: Levels };
export const SPECIALS: Special[] = [
  { name: 'Moon Night', par: 9000, what: 'Gravity called in sick', color: '#6C63FF', levels: {}, pull: 0.5 },
  { name: 'Soda Flood', par: 400000, what: 'Two out of three snacks explode', color: '#1FA2FF', levels: { soda: 2 }, most: 'soda' },
  { name: 'Gold Fever', par: 80000, what: 'Gold is everywhere', color: '#F2A900', levels: {}, most: 'gold' },
  { name: 'Family Night', par: 70000, what: 'Three cousins, zero manners', color: '#16B364', levels: { cousin: 3 } },
  { name: 'Pinball Night', par: 10000, what: 'Neon buttons all over the machine', color: '#FF2E88', levels: { rubber: 1 }, buttons: 11 },
  { name: 'Halloween Leftovers', par: 130000, what: 'Nothing but candy', color: '#C04BFF', levels: { candy: 2 }, most: 'candy' },
  { name: 'Power Outage', par: 400000, what: 'Loose wires, free lightning', color: '#F5B700', levels: { zap: 3 } },
  { name: 'Big Boy Night', par: 50000, what: 'Rocky ate before he got here', color: '#8A5BFF', levels: { chonk: 4 } },
  { name: 'Game Day', par: 500000, what: 'Chips on every shelf, all of them hot', color: '#FF6A13', levels: { chips: 3 }, most: 'chips' },
  { name: 'Donut Raid', par: 55000, what: 'The police station gave up', color: '#FF5470', levels: { split: 2 }, most: 'donut' },
];
export const specialOf = (day: number) => SPECIALS[((day % SPECIALS.length) + SPECIALS.length) % SPECIALS.length];

/** `par` is what a careless player makes on that machine, so every day is as fair as the next. */
export type Medal = 'bronze' | 'silver' | 'gold';
export const medalOf = (day: number, total: number): Medal => { const { par } = specialOf(day); return total >= par * 3 ? 'gold' : total >= par ? 'silver' : 'bronze'; };
export const shareText = (day: number, drops: number[], total: string) => {
  const top = Math.max(1, ...drops);
  const bar = (n: number) => '🍩'.repeat(Math.max(1, Math.round((n / top) * 5)));
  return `🦝 Snaccoon Daily #${day}: ${specialOf(day).name}\n${drops.map(bar).join('\n')}\n${{ gold: '🥇', silver: '🥈', bronze: '🥉' }[medalOf(day, drops.reduce((a, b) => a + b, 0))]} ${total} points. Beat that.`;
};

export type Streak = { days: number; last: number };
/** One missed day is free. A longer break costs half the streak, never all of it. */
export function visit(s: Streak, day: number): Streak {
  const gap = day - s.last;
  if (s.days && gap <= 0) return s;
  if (!s.days || gap <= 2) return { days: s.days + 1, last: day };
  return { days: Math.floor(s.days / 2) + 1, last: day };
}
export const giftOf = (days: number) => 20 + 15 * Math.min(days, 7) + (days % 7 === 0 ? 200 : 0);
