import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ALL, COSTUMES, buy, give, newSave, owns, readSave } from './save.ts';

test('a save survives being written and read', () => {
  const s = { ...give(newSave(), 'ninja'), best: 1234567, runs: 4, coins: 55, found: ['cracker' as const], streak: { days: 3, last: 4 }, daily: { day: 4, drops: [1, 2, 3] }, tasks: [{ k: 5, at: 0 }, { k: 1, at: 2 }, { k: 2, at: 7 }], nextTask: 6, nudge: 'on' as const };
  assert.deepEqual(readSave(JSON.stringify(s)), s);
});
test('a broken save starts fresh', () => {
  for (const bad of [null, '', '{', '7', '[]', '{"coins":-5,"suit":"king","suits":"x","best":null}', '{"tasks":[{"k":9,"at":0}],"streak":3,"daily":{"day":1,"drops":"x"},"found":["split"],"nudge":7}']) assert.deepEqual(readSave(bad), newSave());
});
test('coins buy a costume once, and only when there are enough', () => {
  assert.equal(buy({ ...newSave(), coins: 299 }, 'ninja'), null);
  const s = buy({ ...newSave(), coins: 310 }, 'ninja')!;
  assert.deepEqual([s.coins, s.suit, owns(s, 'ninja')], [10, 'ninja', true]);
  assert.equal(buy({ ...s, coins: 999 }, 'ninja'), null);
  assert.equal(buy({ ...newSave(), coins: 1e9 }, 'king'), null);
});
test('the big pack opens every costume and costs less than all of them', () => {
  assert.ok(COSTUMES.every((c) => owns({ ...newSave(), all: true }, c.id)));
  const sum = COSTUMES.reduce((n, c) => n + (c.price && 'usd' in c.price ? Number(c.price.usd.slice(1)) : 0), 0);
  assert.ok(sum > Number(ALL.usd.slice(1)));
});

test('a save from before the daily machine keeps its coins', () => {
  const s = readSave('{"best":10,"night":2,"runs":3,"coins":40,"suits":["plain"],"suit":"plain","skip":false,"all":false}');
  assert.deepEqual(s, { ...newSave(), best: 10, night: 2, runs: 3, coins: 40 });
});
