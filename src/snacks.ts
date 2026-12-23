import type { Kind } from './drop.ts';
import { Shape } from './shape.ts';

const star = (r: number, dent: number): [number, number][] => Array.from({ length: 10 }, (_, i) => {
  const a = Math.PI / 2 + (i * Math.PI) / 5, l = i % 2 ? r * dent : r;
  return [Math.cos(a) * l, Math.sin(a) * l];
});

/** All of them fill about the same circle, 0.4 across the middle. */
export const snackShape: Record<Kind, () => ReturnType<Shape['done']>> = {
  soda: () => new Shape()
    .tube('#D9E2F2', 0, 0.38, 0, 0.21, 0.26, 0.07).tube('#1787FF', 0, 0, 0, 0.28, 0.28, 0.7).tube('#D9E2F2', 0, -0.38, 0, 0.26, 0.21, 0.07)
    .tube('#FFFFFF', 0, 0.02, 0, 0.287, 0.287, 0.2).ball('#FF2E55', 0, 0.02, 0.27, 0.1, 0.1, 0.04).box('#AAB6CC', 0.02, 0.43, 0.04, 0.14, 0.03, 0.09).done(),
  chips: () => new Shape()
    .slab('#FF5A0A', [[-0.31, -0.4], [0.31, -0.4], [0.27, 0], [0.31, 0.4], [-0.31, 0.4], [-0.27, 0]], -0.05, 0.1, 0.04).ball('#FF7A1A', 0, 0, 0.02, 0.29, 0.34, 0.16)
    .box('#FFE14D', 0, 0.38, 0, 0.68, 0.08, 0.2).box('#FFE14D', 0, -0.38, 0, 0.68, 0.08, 0.2)
    .slab('#FFE14D', [[-0.15, 0.11], [0.15, 0.11], [0, -0.17]], 0.16, 0.03, 0.02).done(),
  candy: () => {
    const s = new Shape().ball('#FF2E9A', 0, 0, 0, 0.25, 0.25, 0.23);
    for (const x of [-1, 1]) s.tube(x < 0 ? '#FF8CCB' : '#FF8CCB', x * 0.33, 0, 0, x < 0 ? 0.19 : 0.05, x < 0 ? 0.05 : 0.19, 0.2, 0, Math.PI / 2, 9);
    for (const a of [-0.5, 0.5]) s.ring('#FFFFFF', a * 0.24, 0, 0, 0.215, 0.032, 0, Math.PI * 2, 0).ring('#FFFFFF', 0, 0, 0, 0.245, 0.03, a + 0.8);
    return s.done();
  },
  donut: () => {
    const s = new Shape().ring('#D98B3A', 0, 0, -0.03, 0.24, 0.155).ring('#8A4BFF', 0, 0, 0.035, 0.24, 0.145);
    const c = ['#FFE14D', '#19E3C2', '#FFFFFF', '#FF6FB1'];
    for (let i = 0; i < 12; i++) { const a = i * 0.5236 + (i % 3) * 0.12, r = 0.19 + (i % 3) * 0.05; s.box(c[i % 4], Math.cos(a) * r, Math.sin(a) * r, 0.18, 0.08, 0.03, 0.03, i * 1.7); }
    return s.done();
  },
  gold: () => new Shape().tube('#FFC400', 0, 0, 0, 0.4, 0.4, 0.13, Math.PI / 2, 0, 24).ring('#FFF0A0', 0, 0, 0.06, 0.36, 0.04).slab('#FFF7C9', star(0.24, 0.48), 0.06, 0.04, 0.02).done(),
  button: () => new Shape().tube('#1B1440', 0, 0, -0.08, 0.47, 0.47, 0.18, Math.PI / 2, 0, 24).ring('#FFFFFF', 0, 0, 0.02, 0.41, 0.06).ball('#19F0D8', 0, 0, 0.03, 0.34, 0.34, 0.17).slab('#FFFFFF', star(0.19, 0.45), 0.17, 0.02, 0.01).done(),
};

/** What flies out when it bursts. */
export const crumbs: Record<Kind, string[]> = {
  soda: ['#7FD4FF', '#FFFFFF', '#1787FF'], chips: ['#FFD93B', '#FFB300', '#FF7A1A'], candy: ['#FF2E9A', '#FF9ED6', '#FFFFFF'],
  donut: ['#A875FF', '#FFE14D', '#19E3C2'], gold: ['#FFC400', '#FFF0A0', '#FF9D00'], button: ['#19F0D8', '#FFFFFF', '#19F0D8'],
};
