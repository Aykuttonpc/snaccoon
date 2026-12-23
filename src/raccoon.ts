import { Shape } from './shape.ts';

export type Suit = 'plain' | 'ninja' | 'astro' | 'pizza' | 'king' | 'shark' | 'party' | 'cowboy';

/** A raccoon about one unit across, facing +z, centred so that it can tumble around the origin. */
export function raccoonShape(suit: Suit, smooth = false) {
  const s = new Shape(smooth);
  let fur = '#8E93AD', dark = '#34324A', pale = '#E9EBF7', belly = pale;
  if (suit === 'king') { fur = '#FFC52E'; dark = '#8A4B00'; pale = '#FFF3C4'; belly = '#E5303A'; }
  if (suit === 'ninja') belly = fur = '#33304A';
  if (suit === 'shark') { fur = '#3E9BE8'; belly = '#F2FAFF'; }
  if (suit === 'astro') { belly = '#FFFFFF'; }
  // Tail first, so everything else sits in front of it.
  for (let i = 0; i < 5; i++) s.ball(i % 2 ? dark : suit === 'ninja' ? '#8E93AD' : fur, 0.34 + i * 0.075, -0.3 + i * 0.13, -0.2, 0.15 - i * 0.012, 0.1, 0.13, -0.5);
  const body = suit === 'astro' ? '#FFFFFF' : fur;
  s.ball(body, 0, -0.27, 0, 0.34, 0.3, 0.28).ball(belly, 0, -0.29, 0.1, 0.24, 0.22, 0.21);
  for (const x of [-1, 1]) {
    s.ball(body, x * 0.33, -0.16, 0.08, 0.17, 0.085, 0.09, x * 0.75).ball(dark, x * 0.45, -0.03, 0.1, 0.09, 0.1, 0.08);
    s.ball(body, x * 0.19, -0.5, 0.05, 0.11, 0.13, 0.12).ball(dark, x * 0.22, -0.58, 0.12, 0.12, 0.075, 0.15);
    // Ears.
    if (suit !== 'astro') s.ball(suit === 'ninja' ? '#33304A' : fur, x * 0.31, 0.43, -0.02, 0.14, 0.17, 0.09, -x * 0.4).ball('#FF9DB8', x * 0.31, 0.43, 0.06, 0.075, 0.1, 0.04, -x * 0.4);
  }
  const head = suit === 'ninja' ? '#33304A' : suit === 'king' ? fur : '#8E93AD';
  s.ball(head, 0, 0.13, 0.02, 0.47, 0.38, 0.35);
  if (suit !== 'ninja') s.ball(pale, 0, 0.33, 0.22, 0.13, 0.12, 0.12);
  // The mask, wide enough to read as a raccoon at thumbnail size.
  for (const x of [-1, 1]) {
    s.ball(suit === 'ninja' ? '#C7CADD' : pale, x * 0.24, 0.2, 0.19, 0.2, 0.17, 0.16, -x * 0.3);
    s.ball(dark, x * 0.2, 0.13, 0.25, 0.19, 0.14, 0.13, -x * 0.45);
    if (suit !== 'party') s.ball('#FFFFFF', x * 0.17, 0.16, 0.345, 0.105, 0.115, 0.06).ball('#17132B', x * 0.155, 0.155, 0.4, 0.05, 0.062, 0.02).ball('#FFFFFF', x * 0.155 + 0.02, 0.18, 0.418, 0.018, 0.02, 0.01);
  }
  if (suit !== 'ninja') s.ball(pale, 0, 0.0, 0.3, 0.17, 0.12, 0.14).ball('#17132B', 0, 0.06, 0.435, 0.055, 0.04, 0.035).ball('#7A1238', 0, -0.055, 0.395, 0.075, 0.07, 0.05).ball('#FF6F91', 0, -0.085, 0.425, 0.05, 0.035, 0.03);

  if (suit === 'ninja') s.tube('#FF2E55', 0, 0.31, 0.02, 0.42, 0.455, 0.09).box('#FF2E55', 0.5, 0.3, -0.12, 0.3, 0.08, 0.03, 0.5).box('#FF2E55', 0.5, 0.2, -0.12, 0.28, 0.08, 0.03, -0.2);
  if (suit === 'astro') s.ring('#FFFFFF', 0, 0.12, 0.05, 0.47, 0.085).ball('#FFFFFF', 0, 0.14, -0.16, 0.5, 0.46, 0.3).ball('#FF7A1A', -0.53, 0.14, 0, 0.07, 0.12, 0.12).ball('#FF7A1A', 0.53, 0.14, 0, 0.07, 0.12, 0.12).box('#1FA2FF', 0, -0.26, 0.3, 0.17, 0.11, 0.05).ball('#FF3D8B', 0.04, -0.26, 0.33, 0.025);
  if (suit === 'pizza') {
    s.slab('#E8A33A', [[-0.52, 0.42], [0.52, 0.42], [0, -0.78]], -0.42, 0.1, 0.05).slab('#FFD84A', [[-0.42, 0.36], [0.42, 0.36], [0, -0.62]], -0.29, 0.03, 0.02);
    s.slab('#FFD84A', [[-0.34, 0.8], [0.34, 0.8], [0, 0.36]], 0.02, 0.1, 0.04).tube('#D98324', 0, 0.82, 0.07, 0.1, 0.1, 0.8, 0, Math.PI / 2);
    for (const [x, y] of [[-0.13, 0.68], [0.12, 0.7], [0.0, 0.53]]) s.tube('#E5303A', x, y, 0.17, 0.07, 0.07, 0.03, Math.PI / 2);
  }
  if (suit === 'king') {
    s.tube('#FFE14D', 0, 0.53, 0.02, 0.27, 0.24, 0.15);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283; s.tube('#FFE14D', Math.sin(a) * 0.23, 0.66, 0.02 + Math.cos(a) * 0.23, 0, 0.075, 0.16, 0, 0, 6).ball(i % 2 ? '#1FA2FF' : '#FF2E88', Math.sin(a) * 0.23, 0.75, 0.02 + Math.cos(a) * 0.23, 0.04); }
  }
  if (suit === 'shark') {
    s.ball('#3E9BE8', 0, 0.3, -0.06, 0.5, 0.36, 0.33).tube('#3E9BE8', 0, 0.72, -0.12, 0, 0.2, 0.42, -0.35, 0, 4).tube('#3E9BE8', 0, -0.25, -0.42, 0, 0.17, 0.4, -1.2, 0, 4);
    for (let i = 0; i < 7; i++) { const x = (i - 3) * 0.11; s.tube('#FFFFFF', x, 0.385 - x * x * 0.4, 0.27, 0.05, 0, 0.1, 0, 0, 4); }
    for (const x of [-1, 1]) s.ball('#17132B', x * 0.3, 0.5, 0.15, 0.045);
  }
  if (suit === 'party') {
    s.tube('#FF2E88', 0, 0.71, 0, 0, 0.2, 0.46).ring('#FFE14D', 0, 0.6, 0, 0.16, 0.028, Math.PI / 2).ring('#19D3DA', 0, 0.75, 0, 0.1, 0.028, Math.PI / 2).ball('#FFE14D', 0, 0.95, 0, 0.08);
    for (const x of [-1, 1]) s.box('#FFE14D', x * 0.18, 0.16, 0.39, 0.3, 0.2, 0.05, x * 0.08).box('#17132B', x * 0.18, 0.16, 0.415, 0.23, 0.13, 0.03, x * 0.08);
    s.box('#FFE14D', 0, 0.18, 0.41, 0.1, 0.05, 0.04);
  }
  if (suit === 'cowboy') {
    s.tube('#A85B22', 0, 0.44, 0.02, 0.58, 0.58, 0.05, 0.08).tube('#A85B22', 0, 0.58, 0, 0.22, 0.3, 0.3).tube('#FFD60A', 0, 0.49, 0.01, 0.3, 0.31, 0.06);
    s.ball('#E5303A', 0, -0.13, 0.2, 0.24, 0.075, 0.16).tube('#FFD60A', 0, -0.27, 0.32, 0.075, 0.075, 0.03, Math.PI / 2, 0, 5);
  }
  return s.done();
}
