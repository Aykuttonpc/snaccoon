import { giftOf, specialOf, visit, type Streak } from './daily.ts';

export type Nudge = { at: Date; title: string; body: string };
const LATER: Record<number, [string, string]> = {
  2: ['One night off is free', 'Your streak is safe until midnight. Rocky already has the crowbar.'],
  4: ['The machine got refilled', 'Fresh donuts. No witnesses.'],
  8: ['Rocky learned to knock', 'He hates it. Come back and do it the loud way.'],
};
/** At most four quiet reminders, around the hour the last game ended. After that the player is left alone. */
export function plan(now: Date, day: number, streak: Streak, near: { name: string; have: number; need: number; ready: boolean } | null = null): Nudge[] {
  const hour = Math.max(10, Math.min(20, now.getHours()));
  const on = (days: number) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + days, hour, 30);
  const next = specialOf(day + 1), days = visit(streak, day + 1).days;
  return [
    { at: on(1), title: `Tonight: ${next.name}`, body: streak.days > 1 ? `${next.what}. Night ${days} in a row pays ${giftOf(days)} coins.` : `${next.what}. One machine, same for everybody.` },
    ...Object.entries(LATER).map(([d, [title, body]]) => (d === '4' && near
      ? { at: on(4), title: near.ready ? `Your ${near.name} badge is waiting` : `So close to the ${near.name} badge`, body: near.ready ? 'It pays coins. Rocky already tried to eat it.' : `You are at ${near.have} of ${near.need}.` }
      : { at: on(Number(d)), title, body })),
  ];
}
