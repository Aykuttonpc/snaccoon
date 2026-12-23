export type Power = 'split' | 'soda' | 'chips' | 'magnet' | 'candy' | 'cousin' | 'rubber' | 'chonk' | 'zap' | 'restock' | 'midas' | 'chain';
export type Levels = Partial<Record<Power, number>>;
export type PowerInfo = { id: Power; name: string; color: string; what: (level: number) => string };

export const TOP = 5;
export const splitAt = (l: number) => Math.max(2, 5 - l);
export const zapEvery = (l: number) => Math.max(4, 9 - l);
export const goldEvery = (l: number) => Math.max(4, 14 - 2 * l);

/** In the order they open up: the last four are earned by playing. */
export const POWERS: PowerInfo[] = [
  { id: 'split', name: 'Double Trouble', color: '#FF3D8B', what: (l) => `Every ${splitAt(l)} snacks, a raccoon splits in two` },
  { id: 'soda', name: 'Shaken Soda', color: '#1FA2FF', what: (l) => (l > 1 ? 'Soda cans blow up even bigger' : 'Soda cans blow up everything nearby') },
  { id: 'chips', name: 'Hot Chips', color: '#FF6A13', what: (l) => `Chips set ${l + 1} more snacks on fire` },
  { id: 'magnet', name: 'Snack Magnet', color: '#E5303A', what: (l) => (l > 1 ? 'Snacks fly in from farther away' : 'Snacks fly toward your raccoon') },
  { id: 'candy', name: 'Sugar Rush', color: '#C04BFF', what: (l) => `Every candy adds +${l * 2} to the multiplier` },
  { id: 'cousin', name: 'Cousin Gary', color: '#16B364', what: (l) => (l > 1 ? `${l} cousins jump in with you` : 'A cousin jumps in with you') },
  { id: 'rubber', name: 'Rubber Butt', color: '#FFB300', what: (l) => `Every raccoon bounces off the floor ${l > 1 ? `${l} times` : 'once'}` },
  { id: 'chonk', name: 'Absolute Unit', color: '#8A5BFF', what: (l) => `Bigger raccoon, snacks worth +${l * 60}%` },
  { id: 'zap', name: 'Bad Wiring', color: '#FFD60A', what: (l) => `Every ${zapEvery(l)} snacks, lightning hits ${l + 2} more` },
  { id: 'restock', name: 'Restock', color: '#00C2B2', what: (l) => `${30 + l * 14}% of eaten snacks come right back` },
  { id: 'midas', name: 'Midas Paws', color: '#E6A100', what: (l) => `Every ${goldEvery(l)} snacks, one turns to gold` },
  { id: 'chain', name: 'Bottomless Belly', color: '#FF5470', what: (l) => `Every 10 snacks, multiplier grows ${l * 15}%` },
];
export const OPEN_AT_START = 8;
export const infoOf = (id: Power) => POWERS.find((p) => p.id === id)!;
export const openPowers = (runs: number) => POWERS.slice(0, Math.min(POWERS.length, OPEN_AT_START + runs));

/** Three different powers that can still grow. One is always new while there is a new one, so every pick can change the game. */
export function offer(levels: Levels, runs: number, rand: () => number): Power[] {
  const free = openPowers(runs).map((p) => p.id).filter((id) => (levels[id] ?? 0) < TOP);
  const take = (from: Power[]) => { const id = from[Math.floor(rand() * from.length)]; free.splice(free.indexOf(id), 1); return id; };
  const out: Power[] = [];
  const fresh = free.filter((id) => !levels[id]);
  if (fresh.length) out.push(take(fresh));
  while (out.length < 3 && free.length) out.push(take(free));
  return out;
}
