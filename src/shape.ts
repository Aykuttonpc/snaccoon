import * as THREE from 'three';

/** Builds one mesh out of many coloured parts, so forty raccoons cost the phone a single draw. */
export class Shape {
  private at: number[] = [];
  private facing: number[] = [];
  private paint: number[] = [];
  private smooth: boolean;
  constructor(smooth = false) { this.smooth = smooth; }

  add(g: THREE.BufferGeometry, color: string, m: THREE.Matrix4) {
    const flat = g.index ? g.toNonIndexed() : g, p = flat.getAttribute('position'), n = flat.getAttribute('normal');
    const c = new THREE.Color(color), v = new THREE.Vector3(), turn = new THREE.Matrix3().getNormalMatrix(m);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(m); this.at.push(v.x, v.y, v.z);
      v.fromBufferAttribute(n, i).applyMatrix3(turn).normalize(); this.facing.push(v.x, v.y, v.z);
      this.paint.push(c.r, c.g, c.b);
    }
    return this;
  }
  ball(color: string, x: number, y: number, z: number, rx: number, ry = rx, rz = rx, turn = 0) {
    const fine = Math.max(rx, ry, rz) > 0.22;
    return this.add(this.smooth ? (fine ? GLOBE : BALL) : fine ? BALL : BEAD, color, place(x, y, z, 0, 0, turn, rx, ry, rz));
  }
  tube(color: string, x: number, y: number, z: number, top: number, low: number, h: number, rx = 0, rz = 0, sides = 14) {
    return this.add(new THREE.CylinderGeometry(top, low, h, sides), color, place(x, y, z, rx, 0, rz));
  }
  box(color: string, x: number, y: number, z: number, w: number, h: number, d: number, rz = 0, rx = 0) {
    return this.add(new THREE.BoxGeometry(w, h, d), color, place(x, y, z, rx, 0, rz));
  }
  ring(color: string, x: number, y: number, z: number, r: number, thick: number, rx = 0, arc = Math.PI * 2, rz = 0) {
    return this.add(new THREE.TorusGeometry(r, thick, 8, 20, arc), color, place(x, y, z, rx, 0, rz));
  }
  slab(color: string, outline: [number, number][], z: number, depth: number, bevel = 0.03) {
    const s = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)));
    return this.add(new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2 }), color, place(0, 0, z));
  }
  done() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.at, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.facing, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.paint, 3));
    return g;
  }
}
const GLOBE = new THREE.SphereGeometry(1, 56, 40), BALL = new THREE.SphereGeometry(1, 16, 12), BEAD = new THREE.SphereGeometry(1, 9, 7);
const e = new THREE.Euler(), q = new THREE.Quaternion();
const place = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));

export const glossy = () => new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 60, specular: '#777777' });
export function crowd(g: THREE.BufferGeometry, most: number, mat: THREE.Material = glossy()) {
  const m = new THREE.InstancedMesh(g, mat, most);
  m.frustumCulled = false;
  m.count = 0;
  return m;
}
