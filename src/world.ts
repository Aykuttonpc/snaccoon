import * as THREE from 'three';
import { CAN_W, H, MOST, W, aimLine, sizeOf, type Drop, type Happening, type Kind, type Snack, type Twist } from './drop.ts';
import type { Levels } from './powers.ts';
import { raccoonShape, type Suit } from './raccoon.ts';
import { Shape, crowd, glossy } from './shape.ts';
import { crumbs, snackShape } from './snacks.ts';

const KINDS: Kind[] = ['soda', 'chips', 'candy', 'donut', 'gold', 'button'];
const BITS = 320, RINGS = 26, BOLTS = 12, DOTS = 30, BULBS = 46;
/** Every night the machine lights up in other colours: two for the rays, one for the frame, one for its edge. */
const LIGHTS = [
  ['#4B1FD6', '#6A35FF', '#FF2E88', '#FFE14D'], ['#0A5BD8', '#1782FF', '#FF6A13', '#FFF05A'], ['#B0127E', '#DC1F9C', '#12C8D6', '#FFE14D'],
  ['#0B7F78', '#12A79C', '#FF3D5E', '#FFE14D'], ['#C2330A', '#EE5413', '#5B2BFF', '#7DF9FF'],
];
const PARTY = ['#FF2E88', '#FFE14D', '#19F0D8', '#1FA2FF', '#A44BFF', '#FF7A1A', '#4BE36B'];

type Bit = { x: number; y: number; z: number; vx: number; vy: number; vz: number; age: number; life: number; size: number; spin: number };

export function makeWorld() {
  const root = new THREE.Group(), camera = new THREE.PerspectiveCamera(24, 0.5, 5, 90), stage = new THREE.Group();
  Object.assign(camera, { manual: true });
  root.add(camera, stage, new THREE.HemisphereLight('#ffffff', '#b9a4ff', 2.2));
  const lamp = new THREE.DirectionalLight('#ffffff', 1.9);
  lamp.position.set(-3, 9, 12);
  root.add(lamp);

  const plain = (color: string) => new THREE.MeshBasicMaterial({ color });
  const mesh = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, on: THREE.Object3D = stage) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); on.add(o); return o; };

  // The street behind the machine.
  const sky = new THREE.PlaneGeometry(60, 60, 1, 1), low = new THREE.Color('#5A1FB8'), high = new THREE.Color('#120A3C');
  sky.setAttribute('color', new THREE.Float32BufferAttribute([high, high, low, low].flatMap((c) => [c.r, c.g, c.b]), 3));
  mesh(sky, new THREE.MeshBasicMaterial({ vertexColors: true }), 0, 6, -9);
  const town = new Shape();
  for (let i = 0; i < 11; i++) {
    const x = (i - 5) * 2.3, tall = 15.5 + ((i * 37) % 5) * 1.1;
    town.box('#24125E', x, tall / 2 - 6, -7, 2.1, tall + 6, 0.4);
    for (let r = 0; r < 9; r++) for (let c = 0; c < 3; c++) if ((i * 7 + r * 5 + c * 3) % 4 === 0 && tall - r * 0.95 < 13) town.box((i + r) % 3 ? '#FFD36B' : '#FF7EC8', x + (c - 1) * 0.55, tall - 1.2 - r * 0.95, -6.75, 0.3, 0.42, 0.05);
  }
  mesh(town.done(), new THREE.MeshBasicMaterial({ vertexColors: true }));

  // The inside of the machine: turning rays.
  const wedge = (odd: number) => {
    const s: number[] = [];
    for (let i = odd; i < 20; i += 2) { const a = (i / 20) * Math.PI * 2, b = ((i + 1) / 20) * Math.PI * 2; s.push(0, 0, 0, Math.cos(a) * 11, Math.sin(a) * 11, 0, Math.cos(b) * 11, Math.sin(b) * 11, 0); }
    return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(s, 3));
  };
  const rayMats = [plain(LIGHTS[0][0]), plain(LIGHTS[0][1])];
  const rays = new THREE.Group();
  rays.position.set(0, H / 2 + 1, -1.6);
  mesh(wedge(0), rayMats[0], 0, 0, 0, rays); mesh(wedge(1), rayMats[1], 0, 0, 0, rays);
  stage.add(rays);

  // The frame hides the ends of the rays.
  const frameMat = new THREE.MeshPhongMaterial({ color: LIGHTS[0][2], shininess: 70, specular: '#ffffff' }), edgeMat = plain(LIGHTS[0][3]);
  const inkMat = plain('#1B0F45');
  const slab = (mat: THREE.Material, x: number, y: number, z: number, w: number, h: number, d: number) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z);
  const TOP = H + 1.15;
  for (const s of [-1, 1]) {
    slab(frameMat, s * (W + 0.42), TOP / 2 - 0.6, 0, 0.78, TOP + 1.9, 3.2);
    slab(edgeMat, s * (W + 0.05), TOP / 2 - 0.3, 1.5, 0.09, TOP + 0.6, 0.2);
    // Hides rays that would show past the machine.
    slab(inkMat, s * (W + 0.95), TOP / 2 - 0.6, -0.5, 0.3, TOP + 1.9, 2.4);
  }
  slab(frameMat, 0, TOP + 0.35, 0, W * 2 + 1.62, 0.85, 3.2);
  slab(edgeMat, 0, TOP - 0.1, 1.5, W * 2, 0.09, 0.2);
  slab(inkMat, 0, -1.35, 1.3, W * 2, 0.95, 0.8);
  slab(frameMat, 0, -1.95, 0.1, W * 2 + 1.62, 0.9, 3.4);
  slab(edgeMat, 0, -0.85, 1.72, W * 2, 0.07, 0.1);
  // The hatch the raccoon drops from.
  const hatch = [slab(inkMat, 0, H + 0.62, 0.2, 2, 0.9, 1.6), slab(edgeMat, 0, H + 0.22, 1.1, 2.2, 0.12, 0.2)];
  const glass = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.07, depthWrite: false });
  for (const [x, w] of [[-2.2, 1.2], [-0.9, 0.35]]) { const g = slab(glass, x, H / 2, 1.9, w, H * 1.5, 0.01); g.rotation.z = -0.32; g.renderOrder = 5; }

  const bulbs = crowd(new THREE.SphereGeometry(0.13, 8, 6), BULBS, new THREE.MeshBasicMaterial());
  bulbs.count = BULBS;
  const bulbSpots = Array.from({ length: BULBS }, (_, i): [number, number] => {
    const side = 18, up = (i % side) / (side - 1);
    if (i < side) return [-(W + 0.42), 0.1 + up * TOP];
    if (i < side * 2) return [W + 0.42, 0.1 + (1 - up) * TOP];
    return [(i - side * 2 - (BULBS - side * 2 - 1) / 2) * 0.95, TOP + 0.35];
  });
  stage.add(bulbs);

  const snackMeshes = Object.fromEntries(KINDS.map((k) => { const m = crowd(snackShape[k](), 60); stage.add(m); return [k, m]; })) as Record<Kind, THREE.InstancedMesh>;
  let suit: Suit = 'plain';
  const coons = crowd(raccoonShape(suit), MOST + 2);
  stage.add(coons);
  // The big raccoon fills the screen, where the crowd's coarse shape would show its corners.
  const hero = mesh(raccoonShape(suit, true), coons.material as THREE.Material, 0, 0, 0, root);
  hero.visible = false;

  const bin = mesh((() => {
    const s = new Shape().tube('#13C56B', 0, -0.35, 0, CAN_W, CAN_W * 0.8, 1.1, 0, 0, 20).tube('#0A8F4B', 0, 0.2, 0, CAN_W * 1.08, CAN_W * 1.08, 0.16, 0, 0, 20).tube('#06361F', 0, 0.29, 0, CAN_W * 0.95, CAN_W * 0.95, 0.02, 0, 0, 20);
    for (let i = -3; i <= 3; i++) s.box('#0A8F4B', i * 0.27, -0.4, Math.sqrt(Math.max(0, 0.9 - (i * 0.27) ** 2)) - 0.02, 0.07, 0.85, 0.1);
    s.slab('#FFE14D', [[-0.27, 0], [0, 0.27], [0.27, 0], [0.1, 0], [0.1, -0.25], [-0.1, -0.25], [-0.1, 0]].map(([x, y]) => [x, y - 0.35] as [number, number]), CAN_W * 0.93, 0.04, 0.02);
    return s.done();
  })(), glossy(), 0, 0, 0.35);

  const bits: Bit[] = [], bitMesh = crowd(new THREE.BoxGeometry(1, 1, 0.5), BITS, new THREE.MeshLambertMaterial());
  const rings: { x: number; y: number; age: number; size: number; life: number }[] = [], ringMesh = crowd(new THREE.RingGeometry(0.78, 1, 28), RINGS, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.85, depthWrite: false }));
  const bolts: { x: number; y: number; tx: number; ty: number; age: number }[] = [], boltMesh = crowd(new THREE.BoxGeometry(1, 1, 0.05), BOLTS * 4, plain('#FFF9B0'));
  const dotMesh = crowd(new THREE.SphereGeometry(0.1, 8, 6), DOTS, new THREE.MeshBasicMaterial());
  ringMesh.renderOrder = 6;
  stage.add(bitMesh, ringMesh, boltMesh, dotMesh);
  const tint = new THREE.Color(), white = new THREE.Color('#ffffff'), hot = new THREE.Color('#FF5A1A');
  for (const m of [bitMesh, ringMesh, dotMesh, bulbs]) m.setColorAt(0, white);
  KINDS.forEach((k) => snackMeshes[k].setColorAt(0, white));

  const mat = new THREE.Matrix4(), pos = new THREE.Vector3(), quat = new THREE.Quaternion(), scale = new THREE.Vector3(), euler = new THREE.Euler(), v = new THREE.Vector3();
  const put = (m: THREE.InstancedMesh, i: number, x: number, y: number, z: number, rz: number, sx: number, sy = sx, sz = sx, ry = 0) => m.setMatrixAt(i, mat.compose(pos.set(x, y, z), quat.setFromEuler(euler.set(0, ry, rz)), scale.set(sx, sy, sz)));
  const burst = (x: number, y: number, colors: string[], n: number, speed: number, up = 2, size = 0.16) => {
    for (let i = 0; i < n; i++) {
      if (bits.length >= BITS) bits.shift();
      const a = Math.random() * 6.283, s = speed * (0.35 + Math.random() * 0.65);
      bits.push({ x, y, z: 0.4, vx: Math.cos(a) * s, vy: Math.sin(a) * s + up, vz: Math.random() * 6, age: 0, life: 0.5 + Math.random() * 0.5, size: size * (0.5 + Math.random()), spin: Math.random() * 9 });
      shade.push(new THREE.Color(colors[Math.floor(Math.random() * colors.length)]));
      if (shade.length > bits.length) shade.splice(0, shade.length - bits.length);
    }
  };
  const shade: THREE.Color[] = [], ringTint: THREE.Color[] = [];
  const wave = (x: number, y: number, size: number, color: string, life = 0.35) => { if (rings.length >= RINGS) { rings.shift(); ringTint.shift(); } rings.push({ x, y, age: 0, size, life }); ringTint.push(new THREE.Color(color)); };

  let clock = 0, kick = 0, flash = 0, dance = 0, aspect = 0.5, foot = 0, head = 0, close = 0, home = 0, homeGoal = 0, closeUp = 0, seen = 0, look = 0, focus = { x: 0, y: 3 };
  let line: { x: number; y: number }[] = [], lean = 0;

  const api = {
    root, camera,
    dress(next: Suit) { if (next === suit) return; suit = next; for (const [m, smooth] of [[coons, false], [hero, true]] as const) { m.geometry.dispose(); m.geometry = raccoonShape(next, smooth); } },
    light(night: number) {
      const l = LIGHTS[(night - 1) % LIGHTS.length];
      rayMats[0].color.set(l[0]); rayMats[1].color.set(l[1]); frameMat.color.set(l[2]); edgeMat.color.set(l[3]);
    },
    /** Shows the raccoon in front of the machine, for the first screen and the shop. */
    show(on: boolean) { homeGoal = on ? 1 : 0; },
    aim(snacks: Snack[], levels: Levels, angle: number | null, twist?: Twist) { line = angle === null ? [] : aimLine(snacks, levels, angle, twist); lean = angle ?? 0; },
    party(n = 160) { flash = 1; dance = 2.5; for (let i = 0; i < 6; i++) burst((i - 2.5) * 1.5, 4 + (i % 3) * 3, PARTY, n / 6, 9, 5, 0.22); },
    happen(e: Happening) {
      if (e.is === 'pop') {
        burst(e.x, e.y, crumbs[e.kind], e.kind === 'gold' ? 16 : 8, e.kind === 'soda' ? 7 : 5, e.kind === 'soda' ? 4 : 2);
        wave(e.x, e.y, 0.85, crumbs[e.kind][0]);
        kick = Math.min(1, kick + 0.06);
      } else if (e.is === 'boom') { burst(e.x, e.y, crumbs.soda, 14, 12, 3, 0.2); wave(e.x, e.y, 2.1, '#FFFFFF', 0.4); wave(e.x, e.y, 1.6, '#1FA2FF', 0.5); kick = Math.min(1.3, kick + 0.3); }
      else if (e.is === 'zap') { if (bolts.length >= BOLTS) bolts.shift(); bolts.push({ x: e.x, y: e.y, tx: e.tx, ty: e.ty, age: 0 }); }
      else if (e.is === 'split') { wave(e.x, e.y, 1.5, '#FF3D8B'); burst(e.x, e.y, ['#FF3D8B', '#FFFFFF'], 8, 6); }
      else if (e.is === 'can') { wave(e.x, e.y, 2.4, '#FFE14D', 0.5); burst(e.x, e.y, ['#13C56B', '#FFE14D', '#FFFFFF'], 26, 9, 8, 0.2); kick = 1; flash = Math.max(flash, 0.5); }
      else if (e.is === 'button') { wave(e.x, e.y, 1.2, '#19F0D8'); burst(e.x, e.y, crumbs.button, 5, 6); }
      else if (e.is === 'floor') { wave(e.x, e.y, 1.3, '#FFB300'); burst(e.x, e.y, ['#FFB300', '#FFFFFF'], 7, 5, 4); }
      else if (e.is === 'gold') { wave(e.x, e.y, 1.2, '#FFE14D', 0.5); burst(e.x, e.y, crumbs.gold, 8, 4); }
      else if (e.is === 'back') wave(e.x, e.y, 0.7, '#00E0CC', 0.3);
      else if (e.is === 'sweep') { api.party(180); wave(0, e.y, 6, '#FFE14D', 0.7); kick = 1.4; }
    },
    /** How much of the screen the words cover at the top and at the bottom, in parts of its height. `near` is how tall a slice around the big raccoon to show; 0 shows the whole machine. */
    fit(a: number, top: number, bottom: number, near = 0) { aspect = a; head = top; foot = bottom; closeUp = near; },
    zoom(on: boolean, x = 0, y = 3) { close += ((on ? 1 : 0) - close) * 0.12; if (on) { focus.x += (x - focus.x) * 0.15; focus.y += (y - focus.y) * 0.15; } },
    /** Where a point of the machine is on the screen, from 0 to 1 both ways. */
    spot(x: number, y: number) { v.set(x, y, 0.5).project(camera); return { x: (v.x + 1) / 2, y: (1 - v.y) / 2 }; },
    /** The angle that sends the raccoon through a point of the screen. */
    angleTo(sx: number, sy: number) {
      v.set(sx * 2 - 1, 1 - sy * 2, 0.5).unproject(camera).sub(camera.position);
      const k = -camera.position.z / v.z, x = camera.position.x + v.x * k, y = Math.min(H - 1.2, camera.position.y + v.y * k);
      return Math.max(-1.15, Math.min(1.15, Math.atan2(x, H - y)));
    },
    update(real: number, slow: number, snacks: Snack[], drop: Drop | null, levels: Levels) {
      const dt = real * slow;
      clock += dt;
      rays.rotation.z += real * (0.07 + flash * 1.2);
      flash *= Math.exp(-real * 1.8); dance = Math.max(0, dance - real); kick *= Math.exp(-real * 6);
      const count = Object.fromEntries(KINDS.map((k) => [k, 0])) as Record<Kind, number>;
      snacks.forEach((s, i) => {
        if (!s.on) return;
        const m = snackMeshes[s.kind], n = count[s.kind]++;
        const idle = Math.sin(clock * 2.4 + i * 1.7) * 0.09, fire = s.fuse > 0, hop = dance ? Math.abs(Math.sin(clock * 9 + i)) * 0.12 : 0;
        const size = 1.12 * (1 + (fire ? 0.16 + Math.sin(clock * 50) * 0.08 : 0) + s.hit * 0.25);
        put(m, n, s.x, s.y + hop, 0, fire ? Math.sin(clock * 60 + i) * 0.2 : idle, size, size, size, s.kind === 'gold' ? Math.sin(clock * 3 + i) * 0.7 : Math.sin(clock * 1.3 + i) * 0.3);
        m.setColorAt(n, fire ? hot : white);
      });
      for (const k of KINDS) { const m = snackMeshes[k]; m.count = count[k]; m.instanceMatrix.needsUpdate = true; m.instanceColor!.needsUpdate = true; }

      const size = sizeOf(levels) / 0.44;
      let shown = 0;
      if (drop) for (const c of drop.coons) {
        const q = c.squash * 0.28;
        put(coons, shown++, c.x, c.y, 0.45, c.angle, size * (1 + q), size * (1 - q), size, Math.sin(c.angle) * 0.4);
      } else if (home < 0.5) {
        // Waiting in the hatch, paws out, looking where it is about to go.
        put(coons, shown++, 0, H + 0.12 + Math.sin(clock * 5) * 0.05, 0.9, lean * 0.8, size * (1 + Math.sin(clock * 5) * 0.03), size * (1 - Math.sin(clock * 5) * 0.03), size, lean * 0.6);
        for (let i = 0; i < (levels.cousin ?? 0); i++) put(coons, shown++, (i % 2 ? 1 : -1) * (0.75 + 0.55 * Math.floor(i / 2)), H + 0.42 + Math.abs(Math.sin(clock * 4 + i)) * 0.1, 0.4, 0, size * 0.8);
      }
      coons.count = shown; coons.instanceMatrix.needsUpdate = true;
      bin.position.x = drop ? drop.can : Math.sin(clock * 1.25) * 3.2;
      bin.position.y = drop && !drop.springs ? -0.75 : -0.1;

      for (let i = bits.length - 1; i >= 0; i--) {
        const b = bits[i];
        b.age += dt; b.vy -= 15 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
        if (b.age > b.life) { bits.splice(i, 1); shade.splice(i, 1); }
      }
      bits.forEach((b, i) => { put(bitMesh, i, b.x, b.y, b.z, b.age * b.spin, b.size * (1 - b.age / b.life)); bitMesh.setColorAt(i, shade[i]); });
      bitMesh.count = bits.length; bitMesh.instanceMatrix.needsUpdate = true; bitMesh.instanceColor!.needsUpdate = true;
      for (let i = rings.length - 1; i >= 0; i--) if ((rings[i].age += dt) > rings[i].life) { rings.splice(i, 1); ringTint.splice(i, 1); }
      rings.forEach((r, i) => { const k = r.age / r.life; put(ringMesh, i, r.x, r.y, 0.9, 0, r.size * (0.3 + 0.7 * Math.sqrt(k)) * (k > 0.75 ? (1 - k) * 4 : 1)); ringMesh.setColorAt(i, ringTint[i]); });
      ringMesh.count = rings.length; ringMesh.instanceMatrix.needsUpdate = true; ringMesh.instanceColor!.needsUpdate = true;
      for (let i = bolts.length - 1; i >= 0; i--) if ((bolts[i].age += dt) > 0.2) bolts.splice(i, 1);
      let n = 0;
      for (const b of bolts) {
        let x = b.x, y = b.y;
        for (let k = 1; k <= 4; k++) {
          const w = k < 4 ? 0.5 : 0, nx = b.x + ((b.tx - b.x) * k) / 4 + (Math.random() - 0.5) * w, ny = b.y + ((b.ty - b.y) * k) / 4 + (Math.random() - 0.5) * w;
          put(boltMesh, n++, (x + nx) / 2, (y + ny) / 2, 1, Math.atan2(ny - y, nx - x), Math.hypot(nx - x, ny - y) + 0.08, 0.16, 1);
          x = nx; y = ny;
        }
      }
      boltMesh.count = n; boltMesh.instanceMatrix.needsUpdate = true;
      const dots = Math.min(DOTS, line.length);
      for (let i = 0; i < dots; i++) { put(dotMesh, i, line[i].x, line[i].y, 1.2, 0, 1.35 - (i / dots) * 0.7 + Math.sin(clock * 9 - i * 0.8) * 0.2); dotMesh.setColorAt(i, tint.set(i % 2 ? '#FFFFFF' : '#FFE14D')); }
      dotMesh.count = dots; dotMesh.instanceMatrix.needsUpdate = true; dotMesh.instanceColor!.needsUpdate = true;

      bulbSpots.forEach(([x, y], i) => {
        const wild = dance > 0, on = wild ? Math.floor(clock * 14 + i) % 2 === 0 : (i + Math.floor(clock * 7)) % 4 === 0;
        put(bulbs, i, x, y, 1.68, 0, on ? 1.35 : 1);
        bulbs.setColorAt(i, wild ? tint.set(PARTY[(i + Math.floor(clock * 14)) % PARTY.length]) : tint.set(on ? '#FFFFFF' : '#FFD24A'));
      });
      bulbs.instanceMatrix.needsUpdate = true; bulbs.instanceColor!.needsUpdate = true;

      home += (homeGoal - home) * (1 - Math.exp(-real * 9));
      hero.visible = home > 0.02;
      for (const m of [...hatch, bin]) m.visible = home < 0.5;
      const beat = Math.abs(Math.sin(clock * 3.4));
      hero.position.set(0, 6.3 + beat * 0.5, 7);
      hero.scale.set(4.6 * home * (1.06 - beat * 0.06), 4.6 * home * (0.94 + beat * 0.08), 4.6 * home);
      hero.rotation.set(0, Math.sin(clock * 1.1) * 0.45, Math.sin(clock * 1.7) * 0.08);

      // The machine must fill the width on any phone, and stand clear of the words above and below it.
      const free = Math.max(0.3, 1 - head - foot), slice = closeUp || TOP + 3.1, wide = closeUp ? 0 : (W * 2 + 1.75) / aspect;
      const want = Math.max(wide, slice / free), base = closeUp ? 6.7 - closeUp / 2 : -2.35;
      const goal = base + want * (0.5 - foot) - Math.max(0, want * free - slice) * 0.5, ease = seen ? 1 - Math.exp(-real * 9) : 1;
      seen += (want - seen) * ease; look += (goal - look) * ease;
      const view = seen, middle = look;
      const far = view / 2 / Math.tan((camera.fov * Math.PI) / 360), z = far * (1 - close * 0.38);
      const shake = 0.13 * kick;
      camera.position.set(focus.x * close * 0.6 + Math.sin(clock * 71) * shake, middle + (focus.y - middle) * close * 0.55 + Math.cos(clock * 83) * shake, z);
      camera.rotation.set(0, 0, Math.sin(clock * 47) * 0.006 * kick);
      camera.aspect = aspect;
      camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    },
  };
  return api;
}
export type World = ReturnType<typeof makeWorld>;
