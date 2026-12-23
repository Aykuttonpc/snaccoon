import assert from 'node:assert/strict';
import { test } from 'node:test';
import { H, MOST, SHAPES, W, aimLine, bankOf, newDrop, seeded, sizeOf, stepDrop, stock, type Drop } from './drop.ts';
import { TASKS, FIRST_TASKS, newTally, progress, wantOf } from './tasks.ts';
import { SPECIALS, dayOf, giftOf, specialOf, visit } from './daily.ts';
import { plan } from './nudge.ts';
import { again, bank, coinsOf, goalOf, grow, newRun, short } from './night.ts';
import { MIXES, OPEN_AT_START, POWERS, TOP, offer, openPowers, type Levels } from './powers.ts';

const play = (d: Drop, watch: (d: Drop) => void = () => {}) => { for (let i = 0; !d.over && i < 5000; i++) { stepDrop(d); watch(d); d.news.length = 0; } return d; };
const drop = (levels: Levels, seed: number, aim = 0.2) => newDrop(stock(seed, seeded(seed)), levels, aim, seed);
const average = (levels: Levels) => { let sum = 0; for (let i = 1; i <= 40; i++) sum += Math.log(1 + bankOf(play(drop(levels, i, (i % 9) / 9 - 0.45)))); return sum / 40; };

test('every drop ends, stays inside the machine and never holds too many raccoons', () => {
  const all = Object.fromEntries([...POWERS.map((p) => [p.id, TOP]), ...MIXES.map((m) => [m.id, 1])]);
  for (const levels of [{}, all]) for (let i = 1; i <= 30; i++) {
    const d = play(drop(levels, i, (i % 11) / 6 - 0.8), (now) => {
      assert.ok(now.coons.length <= MOST);
      for (const c of now.coons) assert.ok(Math.abs(c.x) <= W && Number.isFinite(c.y));
    });
    assert.ok(d.over && d.t < 13, `took ${d.t}`);
    assert.ok(Number.isFinite(bankOf(d)));
  }
});
test('snacks start inside the machine, apart from each other', () => {
  for (let shape = 0; shape < SHAPES; shape++) {
    const list = stock(shape, seeded(shape + 5));
    assert.equal(list.filter((s) => s.kind === 'button').length, 3);
    list.forEach((s, i) => {
      assert.ok(Math.abs(s.x) + s.r < W && s.y > 1.4 && s.y < H - 1, `${shape}: ${s.x},${s.y}`);
      for (const o of list.slice(i + 1)) assert.ok(Math.hypot(o.x - s.x, o.y - s.y) > 0.85, `${shape}: too close`);
    });
  }
});
test('the same drop always plays the same', () => {
  const levels = { split: 2, zap: 1, restock: 2 };
  assert.equal(bankOf(play(drop(levels, 7))), bankOf(play(drop(levels, 7))));
});
test('every power is worth taking on its own', () => {
  const plain = average({});
  for (const p of POWERS) assert.ok(average({ [p.id]: 3 }) > plain + 0.05, `${p.id}: ${average({ [p.id]: 3 })} against ${plain}`);
});
test('the dotted line follows the raccoon to its first snack', () => {
  const snacks = stock(0, seeded(3)), line = aimLine(snacks, {}, 0.3), d = newDrop(snacks, {}, 0.3, 1);
  for (let i = 0; i < 5; i++) stepDrop(d);
  assert.ok(Math.hypot(d.coons[0].x - line[0].x, d.coons[0].y - line[0].y) < 0.01);
});
test('a chonky raccoon still fits between the walls', () => assert.ok(sizeOf({ chonk: TOP }) < 0.8));
test('three different powers are offered, never a full one, one of them new', () => {
  const rand = seeded(2);
  for (let i = 0; i < 200; i++) {
    const o = offer({ split: TOP, soda: 1 }, 0, rand);
    assert.equal(new Set(o).size, 3);
    assert.ok(!o.includes('split') && o.some((id) => id !== 'soda'));
    assert.ok(o.every((id) => openPowers(0).some((p) => p.id === id)));
  }
  assert.equal(openPowers(0).length, OPEN_AT_START);
  assert.equal(openPowers(99).length, 12);
  assert.deepEqual(offer(Object.fromEntries(POWERS.map((p) => [p.id, TOP])), 9, rand), []);
});
test('nights are cleared, won and lost at the goal', () => {
  const worth = (n: number) => ({ points: n, mult: 1 }) as Drop;
  const r = newRun();
  assert.equal(bank(r, worth(10)), 'next');
  assert.equal(bank(r, worth(goalOf(1))), 'cleared');
  assert.deepEqual([r.night, r.left, r.got], [2, 3, 0]);
  assert.equal(bank(r, worth(1)), 'next'); assert.equal(bank(r, worth(1)), 'next'); assert.equal(bank(r, worth(1)), 'lost');
  again(r);
  assert.equal(bank(r, worth(goalOf(2))), 'cleared');
  assert.equal(bank(r, worth(goalOf(3))), 'cleared');
  assert.equal(bank(r, worth(goalOf(4))), 'won');
  assert.ok(goalOf(5) > goalOf(4) && coinsOf(r) > coinsOf(newRun()));
  grow(r, 'soda'); grow(r, 'soda');
  assert.equal(r.levels.soda, 2);
});
test('big numbers stay short', () => {
  assert.deepEqual([950, 9999, 12345, 725000, 1.25e6, 3e9].map(short), ['950', '9,999', '12.3K', '725K', '1.2M', '3B']);
});

test('every secret power has its own pair and beats the pair without it', () => {
  assert.equal(POWERS.length + MIXES.length, 30);
  assert.equal(new Set(MIXES.map((m) => [...m.of].sort().join())).size, MIXES.length);
  for (const m of MIXES) {
    const pair = { [m.of[0]]: 2, [m.of[1]]: 2 };
    assert.ok(average({ ...pair, [m.id]: 1 }) > average(pair) + 0.02, `${m.id}: ${average({ ...pair, [m.id]: 1 })} against ${average(pair)}`);
  }
  const r = newRun();
  assert.deepEqual([grow(r, 'soda'), grow(r, 'chips'), grow(r, 'soda'), grow(r, 'chips'), grow(r, 'chips')], [[], [], [], ['cracker'], []]);
});
test('every daily machine can be played and is the same for everybody', () => {
  const total = (i: number) => {
    const sp = SPECIALS[i], rand = seeded(i + 50);
    const d = play(newDrop(stock(i, rand, sp), sp.levels, 0.2, i, sp));
    assert.ok(d.t < 13);
    return bankOf(d);
  };
  SPECIALS.forEach((_, i) => { assert.ok(total(i) > 0); assert.equal(total(i), total(i)); });
  assert.equal(dayOf(new Date(2026, 11, 24, 0, 1)) - dayOf(new Date(2026, 11, 23, 23, 59)), 1);
  assert.equal(specialOf(3), specialOf(3 + SPECIALS.length));
  const r = newRun(5);
  for (const want of ['next', 'next', 'lost']) assert.equal(bank(r, { points: 9e9, mult: 1 } as Drop), want);
  assert.deepEqual([r.scores.length, r.night], [3, 1]);
});
test('a streak forgives one day and never falls to nothing', () => {
  let s = visit({ days: 0, last: 0 }, 10);
  assert.deepEqual(s, { days: 1, last: 10 });
  assert.equal(visit(s, 10), s);
  s = visit(visit(s, 11), 13);
  assert.equal(s.days, 3);
  assert.equal(visit({ days: 20, last: 13 }, 40).days, 11);
  assert.ok(giftOf(7) > giftOf(8) && giftOf(3) > giftOf(2));
});
test('tasks fill up, pay once and make room for the next', () => {
  const t = { ...newTally(), donut: 8, can: 2, soda: 31 };
  const a = progress(FIRST_TASKS, 3, t);
  assert.deepEqual(a, { open: [{ k: 0, at: 8 }, { k: 1, at: 2 }, { k: 3, at: 0 }], next: 4, done: [2] });
  assert.deepEqual(progress(a.open, 4, t).open.slice(0, 2), [{ k: 0, at: 8 }, { k: 4, at: 0 }]);
  assert.ok(wantOf(TASKS.length) > wantOf(0));
});
test('reminders are few, in the future and at a decent hour', () => {
  for (const h of [0, 13, 23]) {
    const now = new Date(2026, 11, 23, h, 45), list = plan(now, dayOf(now), { days: 4, last: dayOf(now) });
    assert.equal(list.length, 4);
    for (const n of list) assert.ok(n.at > now && n.at.getHours() >= 10 && n.at.getHours() <= 20 && n.body.length < 110);
  }
});
