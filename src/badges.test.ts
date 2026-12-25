import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BADGES, badgePay, nearOf, readyIn, takeBadge } from './badges.ts';
import { plan } from './nudge.ts';
import { addUp, newSave, noTotals, readSave } from './save.ts';
import { newTally } from './tasks.ts';

test('badges only get harder and richer, and the text fits', () => {
  assert.equal(BADGES.length, 8);
  for (const b of BADGES) { assert.ok(b.at[0] < b.at[1] && b.at[1] < b.at[2], b.id); for (const n of b.at) assert.ok(b.what(n).length <= 26, b.what(n)); }
  assert.ok(badgePay(0) < badgePay(1) && badgePay(1) < badgePay(2));
});
test('totals add up, and the best drop is a record', () => {
  let t = addUp(noTotals(), { ...newTally(), soda: 4, gold: 2, chain: 6, nights: 1 });
  t = addUp(t, { ...newTally(), donut: 3, chain: 3, boom: 5 });
  assert.deepEqual(t, { snacks: 9, gold: 2, boom: 5, chain: 6, nights: 1 });
});
test('a save from before the badges keeps everything and can take what it earned', () => {
  const { totals, badges, ...old } = { ...newSave(), coins: 500, streak: { days: 8, last: 3 } };
  const s = readSave(JSON.stringify(old));
  assert.equal(s.coins, 500); assert.equal(readyIn(s), 1);
  const one = takeBadge(s, 'days')!, two = takeBadge(one.save, 'days')!;
  assert.equal(two.save.coins, 760); assert.equal(takeBadge(two.save, 'days'), null);
  assert.deepEqual(readSave(JSON.stringify(two.save)).badges, { days: 2 });
});
test('damaged counters are ignored', () => {
  const s = readSave(JSON.stringify({ ...newSave(), totals: { snacks: -4, gold: 'x', boom: 12 }, badges: { boom: 1, gold: 'a' } }));
  assert.deepEqual([s.totals.snacks, s.totals.gold, s.totals.boom], [0, 0, 12]); assert.deepEqual(s.badges, { boom: 1 });
});
test('a reminder names the nearest badge', () => {
  assert.equal(nearOf(newSave()), null);
  const near = nearOf({ ...newSave(), totals: { ...noTotals(), nights: 9 } }), list = plan(new Date(2026, 11, 23, 12), 3, { days: 0, last: 0 }, near);
  assert.equal(list.length, 4); assert.ok(list.some((n) => n.title.includes('Night Shift') && n.body.includes('9 of 10')));
});
