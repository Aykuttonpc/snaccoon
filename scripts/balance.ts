// Plays many runs with a careless player and prints how far they get. Usage: node scripts/balance.ts [runs]
import { newDrop, seeded, stepDrop, stock, bankOf, STEP } from '../src/drop.ts';
import { bank, goalOf, grow, newRun, short } from '../src/night.ts';
import { offer } from '../src/powers.ts';
const N = Number(process.argv[2] ?? 200), scores: number[][] = [], times: number[][] = [], most: number[][] = [], clears: number[] = [];
const sweeps: number[] = [];
let ends = [0, 0, 0, 0, 0, 0, 0, 0, 0];
for (let g = 0; g < N; g++) {
  const rand = seeded(g + 1), r = newRun();
  for (let k = 0; k < Number(process.argv[3] ?? 24); k++) {
    const d = newDrop(stock(Math.floor(rand() * 5), rand), r.levels, (rand() - 0.5) * 1.7, g * 100 + k);
    let m = 0; sweeps[k] ??= 0;
    while (!d.over) { stepDrop(d); m = Math.max(m, d.coons.length); sweeps[k] += d.news.filter((e) => e.is === 'sweep').length; d.news.length = 0; }
    (scores[k] ??= []).push(bankOf(d)); (times[k] ??= []).push(d.t); (most[k] ??= []).push(m);
    r.left = Math.max(1, r.left); const n = r.night, how = bank(r, d);
    if (how === 'lost' && !process.argv[4]) { ends[Math.min(8, n)]++; break; }
    const three = offer(r.levels, 9, rand);
    // Half the players stick with what they already have, the way people do once a combo works.
    const three0 = three, fond = ['split', 'candy', 'restock', 'chain'];
    grow(r, (process.argv[5] ? three0.find((p) => fond.includes(p)) : g % 2 ? three0.find((p) => r.levels[p]) : null) ?? three0[Math.floor(rand() * three0.length)] ?? 'split');
  }
}
const mid = (a: number[], q = 0.5) => [...a].sort((x, y) => x - y)[Math.floor(a.length * q)];
scores.forEach((s, k) => k < 14 && console.log(k + 1, 'n', s.length, 'score', short(mid(s, 0.1)), short(mid(s)), short(mid(s, 0.9)), 'time', mid(times[k]).toFixed(1), Math.max(...times[k]).toFixed(1), 'raccoons', mid(most[k]), Math.max(...most[k]), 'sweeps', sweeps[k]));
console.log('lost on night 1..8+', ends.slice(1).join(' '), 'goals', [1, 2, 3, 4, 5].map((n) => short(goalOf(n))).join(' '), STEP.toFixed(4));
