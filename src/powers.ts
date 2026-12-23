export type Base = 'split' | 'soda' | 'chips' | 'magnet' | 'candy' | 'cousin' | 'rubber' | 'chonk' | 'zap' | 'restock' | 'midas' | 'chain';
export type Mix = 'reunion' | 'cracker' | 'tesla' | 'karat' | 'flop' | 'refill' | 'crash' | 'castle' | 'treasure' | 'circuit'
  | 'kids' | 'buffet' | 'rush' | 'rocket' | 'tornado' | 'fudge' | 'hole' | 'crew';
export type Power = Base | Mix;
export type Levels = Partial<Record<Power, number>>;
export type PowerInfo<P extends Power = Power> = { id: P; name: string; color: string; what: (level: number) => string };

export const TOP = 5;
export const splitAt = (l: number) => Math.max(2, 5 - l);
export const zapEvery = (l: number) => Math.max(4, 9 - l);
export const goldEvery = (l: number) => Math.max(4, 14 - 2 * l);

/** In the order they open up: the last four are earned by playing. */
export const POWERS: PowerInfo<Base>[] = [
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

export type Recipe = PowerInfo<Mix> & { of: [Base, Base] };
/** Secret powers. Each one appears by itself once both of its halves reach MIX_AT, and every power is half of three of them. */
export const MIXES: Recipe[] = [
  { id: 'cracker', of: ['soda', 'chips'], name: 'Firecracker', color: '#FF4A1C', what: () => 'Chips blow up like soda cans' },
  { id: 'reunion', of: ['split', 'cousin'], name: 'Family Reunion', color: '#FF3D8B', what: () => 'Every split makes three raccoons' },
  { id: 'tesla', of: ['magnet', 'zap'], name: 'Tesla Coil', color: '#3F7BFF', what: () => 'Lightning hits 2 more snacks every time' },
  { id: 'karat', of: ['candy', 'midas'], name: '24-Karat Candy', color: '#E69500', what: () => 'Candy counts as gold' },
  { id: 'flop', of: ['rubber', 'chonk'], name: 'Belly Flop', color: '#8A5BFF', what: () => 'Hitting the floor pops the bottom shelves' },
  { id: 'refill', of: ['soda', 'restock'], name: 'Free Refills', color: '#00AEEF', what: () => 'Soda cans always come back and add +1 to the multiplier' },
  { id: 'crash', of: ['candy', 'chain'], name: 'Sugar Crash', color: '#E22BD1', what: () => 'Every 15 snacks, +6 to the multiplier' },
  { id: 'castle', of: ['split', 'rubber'], name: 'Bouncy Castle', color: '#FF7A00', what: () => 'The trash can throws you back 5 times' },
  { id: 'treasure', of: ['magnet', 'midas'], name: 'Treasure Hunter', color: '#C98A00', what: () => 'Gold snacks fly to you from anywhere' },
  { id: 'circuit', of: ['chips', 'zap'], name: 'Short Circuit', color: '#FFB800', what: () => 'Every bag of chips shoots lightning' },
  { id: 'kids', of: ['cousin', 'chonk'], name: "Gary's Kids", color: '#16B364', what: () => 'Three more raccoons jump in with you' },
  { id: 'buffet', of: ['restock', 'chain'], name: 'All You Can Eat', color: '#00A67E', what: () => 'Every 15 snacks, 8 come right back' },
  { id: 'rush', of: ['zap', 'midas'], name: 'Gold Rush', color: '#F2B200', what: () => 'Lightning can turn snacks to gold' },
  { id: 'rocket', of: ['soda', 'rubber'], name: 'Rocket Fuel', color: '#1FA2FF', what: () => 'Sodas launch you up and add +2 to the multiplier' },
  { id: 'tornado', of: ['split', 'chain'], name: 'Coonado', color: '#7A5CFF', what: () => 'Every split adds +2 to the multiplier' },
  { id: 'fudge', of: ['chips', 'candy'], name: 'Hot Fudge', color: '#D9480F', what: () => 'Donuts blow up too' },
  { id: 'hole', of: ['magnet', 'chonk'], name: 'Black Hole', color: '#4B2BD6', what: () => 'Snack number 25 pops the whole machine' },
  { id: 'crew', of: ['cousin', 'restock'], name: 'Night Shift', color: '#2E9E5B', what: () => 'When everyone is out, one more jumps in' },
];
export const MIX_AT = 2;
export const mixOf = (id: Power) => MIXES.find((m) => m.id === id);
export const infoOf = (id: Power): PowerInfo => POWERS.find((p) => p.id === id) ?? mixOf(id)!;
export const openPowers = (runs: number) => POWERS.slice(0, Math.min(POWERS.length, OPEN_AT_START + runs));
export const mixesDue = (l: Levels) => MIXES.filter((m) => !l[m.id] && m.of.every((id) => (l[id] ?? 0) >= MIX_AT)).map((m) => m.id);

/** Three different powers that can still grow. One is always new while there is a new one, so every pick can change the game. */
export function offer(levels: Levels, runs: number, rand: () => number): Base[] {
  const free = openPowers(runs).map((p) => p.id).filter((id) => (levels[id] ?? 0) < TOP);
  const take = (from: Base[]) => { const id = from[Math.floor(rand() * from.length)]; free.splice(free.indexOf(id), 1); return id; };
  const out: Base[] = [];
  const fresh = free.filter((id) => !levels[id]);
  if (fresh.length) out.push(take(fresh));
  while (out.length < 3 && free.length) out.push(take(free));
  return out;
}
