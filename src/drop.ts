import { goldEvery, splitAt, zapEvery, type Levels, type Power } from './powers.ts';

/** One drop through the machine. Units: the machine is 9 wide, the floor is at 0 and the hatch at H. */
export const W = 4.5, H = 12.6, SIZE = 0.44, MOST = 40, CAN_W = 1.05, STEP = 1 / 120, SPEED = 11.5;
const PULL = 19, LONGEST = 9;

export type Kind = 'soda' | 'chips' | 'candy' | 'donut' | 'gold' | 'button';
export type Snack = { x: number; y: number; r: number; kind: Kind; on: boolean; back: number; fuse: number; hit: number };
export type Coon = { id: number; x: number; y: number; vx: number; vy: number; angle: number; spin: number; pops: number; floors: number; squash: number };
export type Happening =
  | { is: 'pop'; x: number; y: number; kind: Kind; worth: number; chain: number }
  | { is: 'boom' | 'split' | 'can' | 'button' | 'floor' | 'gold' | 'back' | 'sweep'; x: number; y: number }
  | { is: 'zap'; x: number; y: number; tx: number; ty: number };
export type Drop = {
  snacks: Snack[]; coons: Coon[]; levels: Levels; points: number; mult: number; chain: number; t: number; can: number; springs: number; pull: number; again: boolean;
  news: Happening[]; over: boolean; next: number; rand: () => number;
};

const WORTH: Record<Kind, number> = { chips: 10, soda: 15, candy: 10, donut: 20, gold: 60, button: 5 };

export function seeded(seed: number) {
  let a = (seed * 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SHELVES: ((row: number, col: number, across: number) => [number, number] | null)[] = [
  // Staggered shelves.
  (row, col, n) => [(col - (n - 1) / 2) * 1.2, 2.1 + row * 1.13],
  // Smiles.
  (row, col, n) => { const x = (col - (n - 1) / 2) * 1.2; return [x, 1.9 + row * 1.1 + x * x * 0.055]; },
  // Hills.
  (row, col, n) => { const x = (col - (n - 1) / 2) * 1.2; return [x, 2.5 + row * 1.1 - x * x * 0.05]; },
  // Waves.
  (row, col, n) => { const x = (col - (n - 1) / 2) * 1.2; return [x, 2.2 + row * 1.1 + Math.sin(x * 1.3) * 0.4]; },
  // Two towers with a shaft between them.
  (row, col, n) => { const x = (col - (n - 1) / 2) * 1.2; return Math.abs(x) < 0.7 && row % 3 ? null : [x, 2.1 + row * 1.13]; },
];
export const SHAPES = SHELVES.length;

/** What a day's twist changes about the machine. `most` is the snack that fills two thirds of the shelves. */
export type Twist = { most?: Exclude<Kind, 'button'>; pull?: number; buttons?: number };

export function stock(shape: number, rand: () => number, twist: Twist = {}): Snack[] {
  const out: Snack[] = [], at = SHELVES[shape % SHAPES];
  for (let row = 0; row < 8; row++) {
    const n = row % 2 ? 6 : 7;
    for (let col = 0; col < n; col++) {
      const p = at(row, col, n);
      if (!p) continue;
      const k = rand();
      const kind: Kind = twist.most && rand() < (twist.most === 'gold' ? 0.3 : 0.65) ? twist.most : k < 0.045 ? 'gold' : k < 0.3 ? 'soda' : k < 0.54 ? 'chips' : k < 0.77 ? 'candy' : 'donut';
      out.push({ x: p[0], y: p[1], r: 0.4, kind, on: true, back: 0, fuse: 0, hit: 0 });
    }
  }
  // Neon buttons never pop, so they keep a raccoon bouncing in the middle of things.
  for (const [low, high] of [[8, 20], [22, 34], [36, 46]]) {
    const s = out[Math.min(out.length - 1, low + Math.floor(rand() * (high - low)))];
    s.kind = 'button'; s.r = 0.47;
  }
  for (let i = 3; i < (twist.buttons ?? 3); i++) { const s = out[8 + Math.floor(rand() * (out.length - 8))]; s.kind = 'button'; s.r = 0.47; }
  return out;
}

export const sizeOf = (l: Levels) => SIZE * (1 + 0.11 * (l.chonk ?? 0));
const coon = (d: { next: number; levels: Levels }, x: number, y: number, vx: number, vy: number): Coon =>
  ({ id: d.next++, x, y, vx, vy, angle: 0, spin: -vx * 0.7, pops: 0, floors: d.levels.rubber ?? 0, squash: 0 });

/** `aim` is the angle away from straight down, positive to the right. */
export function newDrop(snacks: Snack[], levels: Levels, aim: number, seed: number, twist: Twist = {}): Drop {
  const d: Drop = { snacks, coons: [], levels, points: 0, mult: 1, chain: 0, t: 0, can: 0, springs: levels.castle ? 5 : 2, pull: PULL * (twist.pull ?? 1), again: !!levels.crew, news: [], over: false, next: 0, rand: seeded(seed) };
  d.coons.push(coon(d, 0, H, Math.sin(aim) * SPEED, -Math.cos(aim) * SPEED));
  for (let i = 0; i < (levels.cousin ?? 0) + (levels.kids ? 3 : 0); i++) {
    const a = aim + (i % 2 ? 1 : -1) * (0.3 + 0.22 * Math.floor(i / 2));
    d.coons.push(coon(d, 0, H, Math.sin(a) * SPEED * 0.92, -Math.cos(a) * SPEED * 0.92));
  }
  return d;
}

const near = (d: Drop, x: number, y: number, r: number) => d.snacks.filter((s) => s.on && s.kind !== 'button' && Math.hypot(s.x - x, s.y - y) < r);

function eat(d: Drop, s: Snack) {
  if (!s.on) return;
  const l = d.levels, has = (p: Power) => l[p] ?? 0;
  s.on = false; s.fuse = 0;
  d.chain++;
  const gold = s.kind === 'gold' || (s.kind === 'candy' && !!l.karat);
  const worth = Math.round((gold ? WORTH.gold : WORTH[s.kind]) * (1 + 0.6 * has('chonk')) * (1 + Math.floor(d.chain / 10)));
  d.points += worth;
  d.news.push({ is: 'pop', x: s.x, y: s.y, kind: s.kind, worth, chain: d.chain });
  if (gold) d.mult += 2;
  if (s.kind === 'candy') d.mult += 2 * has('candy');
  if (has('chain') && d.chain % 10 === 0) d.mult *= 1 + 0.15 * has('chain');
  if (s.kind === 'soda' && l.refill) d.mult += 1;
  if (l.crash && d.chain % 15 === 0) d.mult += 6;
  if (l.buffet && d.chain % 15 === 0 && d.t < 7) for (const o of d.snacks.filter((x) => !x.on && !x.back && x !== s).slice(-8)) o.back = 0.3;
  if (l.hole && d.chain === 25) {
    d.news.push({ is: 'boom', x: 0, y: H / 2 });
    for (const o of near(d, 0, 0, 99)) o.fuse = 0.1 + Math.hypot(o.x, o.y - H / 2) * 0.05;
  }
  if ((s.kind === 'soda' && has('soda')) || (s.kind === 'chips' && l.cracker) || (s.kind === 'donut' && l.fudge)) {
    d.news.push({ is: 'boom', x: s.x, y: s.y });
    // A short fuse lets the eye follow one blast setting off the next.
    for (const o of near(d, s.x, s.y, 1.25 + 0.3 * has('soda'))) o.fuse = o.fuse || 0.09;
  }
  if (s.kind === 'chips' && has('chips')) {
    const list = near(d, s.x, s.y, 2.6).filter((o) => !o.fuse).sort((a, b) => Math.hypot(a.x - s.x, a.y - s.y) - Math.hypot(b.x - s.x, b.y - s.y));
    for (const o of list.slice(0, has('chips') + 1)) o.fuse = 0.4;
  }
  const bolts = (has('zap') && d.chain % zapEvery(has('zap')) === 0 ? has('zap') + 2 + (l.tesla ? 2 : 0) : 0) + (s.kind === 'chips' && l.circuit ? 1 : 0);
  if (bolts) {
    const list = near(d, 0, 0, 99).filter((o) => !o.fuse);
    for (let i = 0; i < bolts && list.length; i++) {
      const o = list.splice(Math.floor(d.rand() * list.length), 1)[0];
      o.fuse = 0.12;
      if (l.rush && d.rand() < 0.4) o.kind = 'gold';
      d.news.push({ is: 'zap', x: s.x, y: s.y, tx: o.x, ty: o.y });
    }
  }
  if (has('midas') && d.chain % goldEvery(has('midas')) === 0) {
    const list = near(d, 0, 0, 99).filter((o) => o.kind !== 'gold');
    if (list.length) { const o = list[Math.floor(d.rand() * list.length)]; o.kind = 'gold'; d.news.push({ is: 'gold', x: o.x, y: o.y }); }
  }
  if (d.t < 7 && ((s.kind === 'soda' && l.refill) || (has('restock') && d.rand() < 0.3 + 0.14 * has('restock')))) s.back = 0.8;
}

/** The raccoon leaves the snack along the line between them, always with some life left in it. */
function bounce(c: Coon, s: Snack, reach: number, keep: number, least: number) {
  const dx = c.x - s.x || 0.01, dy = c.y - s.y, far = Math.hypot(dx, dy) || 0.01, nx = dx / far, ny = dy / far;
  c.x = s.x + nx * reach; c.y = s.y + ny * reach;
  const into = c.vx * nx + c.vy * ny;
  if (into >= 0) return;
  const out = Math.max(-into * keep, least);
  c.vx += nx * (out - into); c.vy += ny * (out - into);
  c.spin = -c.vx * 0.9; c.squash = 1;
}

export function stepDrop(d: Drop) {
  if (d.over) return;
  const dt = STEP, l = d.levels, size = sizeOf(l), magnet = l.magnet ?? 0;
  d.t += dt;
  d.can = Math.sin(d.t * 1.25) * 3.2;
  for (const s of d.snacks) {
    if (s.hit > 0) s.hit = Math.max(0, s.hit - dt * 4);
    if (s.on && s.fuse > 0 && (s.fuse -= dt) <= 0) eat(d, s);
    if (!s.on && s.back > 0 && (s.back -= dt) <= 0) { s.on = true; s.back = 0; d.news.push({ is: 'back', x: s.x, y: s.y }); }
  }
  const late = d.t > LONGEST;
  for (let i = d.coons.length - 1; i >= 0; i--) {
    const c = d.coons[i];
    c.vy -= d.pull * dt * (late ? 2 : 1);
    c.x += c.vx * dt; c.y += c.vy * dt; c.angle += c.spin * dt; c.squash = Math.max(0, c.squash - dt * 5);
    if (Math.abs(c.x) > W - size) { c.x = Math.sign(c.x) * (W - size); c.vx *= -0.85; c.spin = -c.vx * 0.9; }
    if (c.y > H + 0.4 && c.vy > 0) c.vy *= -0.5;
    for (const s of d.snacks) {
      if (!s.on) continue;
      const dx = s.x - c.x, dy = s.y - c.y, reach = s.r + size, far = dx * dx + dy * dy;
      const pulls = l.treasure && s.kind === 'gold' ? 20 : magnet && 1.25 + 0.35 * magnet;
      if (pulls && s.kind !== 'button' && far < pulls ** 2 && far > reach * reach) {
        const k = (dt * (2.2 + (magnet || 3))) / Math.sqrt(far);
        s.x -= dx * k; s.y -= dy * k;
      }
      if (far >= reach * reach || late) continue;
      if (s.kind === 'button') {
        bounce(c, s, reach, 1, 7);
        if (!s.hit) { s.hit = 1; d.points += WORTH.button * (1 + Math.floor(d.chain / 10)); d.news.push({ is: 'button', x: s.x, y: s.y }); }
        continue;
      }
      bounce(c, s, reach, 0.5, 3.4);
      if (s.kind === 'soda' && l.rocket) { c.vy = Math.max(c.vy, 11); d.mult += 2; }
      eat(d, s);
      c.pops++;
      if (l.split && c.pops >= splitAt(l.split) && d.coons.length < MOST) {
        c.pops = 0;
        c.vy = Math.max(c.vy, 4);
        for (let n = 0; n < (l.reunion ? 2 : 1) && d.coons.length < MOST; n++) {
          const twin = coon(d, c.x, c.y, n ? 0 : -c.vx || 3, c.vy + n * 3);
          twin.floors = c.floors;
          d.coons.push(twin);
        }
        if (l.tornado) d.mult += 2;
        d.news.push({ is: 'split', x: c.x, y: c.y });
      }
    }
    // A snack by the wall can push a raccoon into it.
    c.x = Math.max(size - W, Math.min(W - size, c.x));
    if (c.y < 0.55 && c.y > 0 && c.vy < 0 && Math.abs(c.x - d.can) < CAN_W && d.springs > 0) {
      d.springs--; d.mult += 3; c.vy = 20; c.vx = -c.x * 0.7; c.squash = 1;
      d.news.push({ is: 'can', x: c.x, y: 0.6 });
    } else if (c.y < size && c.vy < 0 && c.floors > 0 && !late) {
      c.floors--; c.vy = 16; c.squash = 1;
      d.news.push({ is: 'floor', x: c.x, y: 0.1 });
      if (l.flop) for (const o of near(d, c.x, 0, 3.9)) o.fuse = o.fuse || 0.08;
    } else if (c.y < -1.6) d.coons.splice(i, 1);
  }
  if (!d.coons.length && d.again && !late) {
    d.again = false;
    d.coons.push(coon(d, 0, H, (d.rand() - 0.5) * 6, -SPEED));
    d.news.push({ is: 'split', x: 0, y: H - 0.5 });
  }
  // An empty machine fills up again, or a strong raccoon would run out of things to hit.
  if (d.coons.length && d.t < 7.5 && !d.snacks.some((s) => s.kind !== 'button' && (s.on || s.back > 0))) {
    for (const s of d.snacks) if (s.kind !== 'button') s.back = 0.25 + (s.y / H) * 0.35;
    d.mult *= 2;
    d.news.push({ is: 'sweep', x: 0, y: H / 2 });
  }
  d.over = !d.coons.length && !d.snacks.some((s) => s.on && s.fuse > 0);
}

export const bankOf = (d: Drop) => Math.round(d.points * d.mult);

/** The dotted line: the way to the first snack and a little of the bounce after it. */
export function aimLine(snacks: Snack[], levels: Levels, aim: number, twist: Twist = {}): { x: number; y: number }[] {
  const c = coon({ next: 0, levels }, 0, H, Math.sin(aim) * SPEED, -Math.cos(aim) * SPEED), size = sizeOf(levels), out: { x: number; y: number }[] = [];
  let after = -1;
  for (let i = 0; i < 240 && after !== 0; i++) {
    c.vy -= PULL * (twist.pull ?? 1) * STEP; c.x += c.vx * STEP; c.y += c.vy * STEP;
    if (Math.abs(c.x) > W - size) { c.x = Math.sign(c.x) * (W - size); c.vx *= -0.85; }
    if (after > 0) after--;
    else for (const s of snacks) if (s.on && Math.hypot(s.x - c.x, s.y - c.y) < s.r + size) {
      bounce(c, s, s.r + size, s.kind === 'button' ? 1 : 0.5, s.kind === 'button' ? 7 : 3.4);
      after = 24;
      break;
    }
    if (i % 5 === 4) out.push({ x: c.x, y: c.y });
  }
  return out;
}
