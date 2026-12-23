import * as THREE from 'three';
import { OWN } from '../../shared/const';

/** ลวดลายพื้นผิวที่เชดเดอร์วาดให้ (ไม่ใช้ไฟล์ภาพ) */
export const M = {
  plain: 0, plaster: 1, wood: 2, metalroof: 3, tileroof: 4, leaf: 5, tile: 6, concrete: 7, fabric: 8,
  metal: 9, bark: 10, glass: 11, rust: 12, skin: 13, plank: 14, mesh: 15, brick: 16, soil: 17, /** แผ่นช่อใบ: glow = leafUV(ลาย, กว้าง, ยาว) */ card: 18,
} as const;
/** การเรืองแสง: always = ตลอด, night = ไฟถนนตอนมีไฟ, power = เครื่องใช้ที่ต้องมีไฟ; gloss = ไม่เรืองแสงแต่ผิวมันสะท้อนฟ้า (สีรถ) */
export const GLOW = { none: 0, always: 1, night: 2, power: 3, gloss: 4 } as const;

/** พิกัดบนแผ่นช่อใบ: ลาย v กว้าง a 0–2 (ซ้าย กลาง ขวา) ยาว b 0–8 (โคน→ปลาย) */
export const leafUV = (v: number, a: number, b: number): number => v * 32 + a * 9 + b;
const tmpC = new THREE.Color();
const cache = new Map<number, [number, number, number]>();
export function lin(hex: number): [number, number, number] {
  let c = cache.get(hex);
  if (!c) { tmpC.setHex(hex); c = [tmpC.r, tmpC.g, tmpC.b]; cache.set(hex, c); }
  return c;
}
export function shade(hex: number, k: number): number {
  const f = (v: number): number => Math.max(0, Math.min(255, Math.round(v * k)));
  return (f(hex >> 16) << 16) | (f((hex >> 8) & 255) << 8) | f(hex & 255);
}
export function mixHex(a: number, b: number, t: number): number {
  const f = (s: number): number => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t);
  return (f(16) << 16) | (f(8) << 8) | f(0);
}

/** เลขตัดหลังคาของอาคาร: ช่องข้อมูลในเมชเก็บได้แค่ 1–250 อาคารที่เลขซ้ำกันแยกด้วยกรอบของหลังที่ยืนอยู่ (ดู cutA) */
export const cutOf = (b: number): number => (b === OWN ? 253 : b ? (b - 1) % 250 + 1 : 0);

type V3 = [number, number, number];

/** ตัวปั้นเมชแบบสะสมเวอร์เท็กซ์ รองรับการซ้อนการแปลงพิกัด */
export class Geo {
  p: number[] = []; n: number[] = []; c: number[] = []; a: number[] = []; i: number[] = [];
  mat = 0; sway = 0; glow = 0;
  /** 0 ไม่ถูกตัด, 1-250 หมายเลขอาคาร, 255 ของสูงกลางแจ้งที่ตัดได้ */
  cut = 0;
  private m = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]; // 3x3 + ตำแหน่ง
  private st: number[][] = [];
  get count(): number { return this.p.length / 3; }

  push(): this { this.st.push(this.m.slice()); return this; }
  pop(): this { this.m = this.st.pop()!; return this; }
  private mul(b: number[], x: number, y: number, z: number): void {
    const a = this.m, r = new Array<number>(12);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) r[i * 3 + j] = a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j];
    for (let i = 0; i < 3; i++) r[9 + i] = a[i * 3] * x + a[i * 3 + 1] * y + a[i * 3 + 2] * z + a[9 + i];
    this.m = r;
  }
  move(x: number, y: number, z: number): this { this.mul([1, 0, 0, 0, 1, 0, 0, 0, 1], x, y, z); return this; }
  rotY(a: number): this { const c = Math.cos(a), s = Math.sin(a); this.mul([c, 0, s, 0, 1, 0, -s, 0, c], 0, 0, 0); return this; }
  rotX(a: number): this { const c = Math.cos(a), s = Math.sin(a); this.mul([1, 0, 0, 0, c, -s, 0, s, c], 0, 0, 0); return this; }
  rotZ(a: number): this { const c = Math.cos(a), s = Math.sin(a); this.mul([c, -s, 0, s, c, 0, 0, 0, 1], 0, 0, 0); return this; }
  scale(x: number, y = x, z = x): this { this.mul([x, 0, 0, 0, y, 0, 0, 0, z], 0, 0, 0); return this; }

  v(x: number, y: number, z: number, nx: number, ny: number, nz: number, col: V3, k = 1, sway = this.sway): number {
    const m = this.m;
    this.p.push(m[0] * x + m[1] * y + m[2] * z + m[9], m[3] * x + m[4] * y + m[5] * z + m[10], m[6] * x + m[7] * y + m[8] * z + m[11]);
    let a = m[0] * nx + m[1] * ny + m[2] * nz, b = m[3] * nx + m[4] * ny + m[5] * nz, c = m[6] * nx + m[7] * ny + m[8] * nz;
    const l = Math.hypot(a, b, c) || 1; a /= l; b /= l; c /= l;
    this.n.push(a, b, c);
    this.c.push(col[0] * k, col[1] * k, col[2] * k);
    this.a.push(this.mat, sway, this.glow, this.cut);
    return this.p.length / 3 - 1;
  }
  /** สี่เหลี่ยมจาก 4 จุดทวนเข็มนาฬิกา */
  quad(a: V3, b: V3, c: V3, d: V3, hex: number, ks: [number, number, number, number] = [1, 1, 1, 1], two = false, sw?: [number, number, number, number]): this {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    if (!nx && !ny && !nz) { const wx = c[0] - a[0], wy = c[1] - a[1], wz = c[2] - a[2]; nx = uy * wz - uz * wy; ny = uz * wx - ux * wz; nz = ux * wy - uy * wx; }
    const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const col = lin(hex), s = sw ?? [this.sway, this.sway, this.sway, this.sway];
    const i = this.v(...a, nx, ny, nz, col, ks[0], s[0]); this.v(...b, nx, ny, nz, col, ks[1], s[1]); this.v(...c, nx, ny, nz, col, ks[2], s[2]); this.v(...d, nx, ny, nz, col, ks[3], s[3]);
    this.i.push(i, i + 1, i + 2, i, i + 2, i + 3);
    if (two) {
      const j = this.v(...a, -nx, -ny, -nz, col, ks[0], s[0]); this.v(...b, -nx, -ny, -nz, col, ks[1], s[1]); this.v(...c, -nx, -ny, -nz, col, ks[2], s[2]); this.v(...d, -nx, -ny, -nz, col, ks[3], s[3]);
      this.i.push(j, j + 2, j + 1, j, j + 3, j + 2);
    }
    return this;
  }
  tri(a: V3, b: V3, c: V3, hex: number, ks: [number, number, number] = [1, 1, 1], two = false, sw?: [number, number, number]): this {
    return this.quad(a, b, c, c, hex, [ks[0], ks[1], ks[2], ks[2]], two, sw ? [sw[0], sw[1], sw[2], sw[2]] : undefined);
  }
  /** กล่อง: จุดกึ่งกลางฐาน (x,z) ฐานที่ y, ขนาด w h d; ไล่เงาที่ฐานด้วย lo */
  box(x: number, y: number, z: number, w: number, h: number, d: number, hex: number, o: { lo?: number; top?: number; bottom?: boolean; tx?: number; tz?: number; ends?: number } = {}): this {
    const col = lin(hex), tc = o.top !== undefined ? lin(o.top) : col, lo = o.lo ?? .8;
    const X = w / 2, Z = d / 2, tx = X * (o.tx ?? 1), tz = Z * (o.tz ?? 1), y1 = y + h;
    const f = (ax: number, az: number, bx: number, bz: number, atx: number, atz: number, btx: number, btz: number, nx: number, nz: number): void => {
      const i = this.v(x + ax, y, z + az, nx, 0, nz, col, lo); this.v(x + bx, y, z + bz, nx, 0, nz, col, lo);
      this.v(x + btx, y1, z + btz, nx, 0, nz, col); this.v(x + atx, y1, z + atz, nx, 0, nz, col);
      this.i.push(i, i + 1, i + 2, i, i + 2, i + 3);
    };
    f(-X, Z, X, Z, -tx, tz, tx, tz, 0, 1);
    f(X, -Z, -X, -Z, tx, -tz, -tx, -tz, 0, -1);
    f(X, Z, X, -Z, tx, tz, tx, -tz, 1, 0);
    f(-X, -Z, -X, Z, -tx, -tz, -tx, tz, -1, 0);
    let i = this.v(x - tx, y1, z + tz, 0, 1, 0, tc); this.v(x + tx, y1, z + tz, 0, 1, 0, tc); this.v(x + tx, y1, z - tz, 0, 1, 0, tc); this.v(x - tx, y1, z - tz, 0, 1, 0, tc);
    this.i.push(i, i + 1, i + 2, i, i + 2, i + 3);
    if (o.bottom) {
      i = this.v(x - X, y, z - Z, 0, -1, 0, col, lo); this.v(x + X, y, z - Z, 0, -1, 0, col, lo); this.v(x + X, y, z + Z, 0, -1, 0, col, lo); this.v(x - X, y, z + Z, 0, -1, 0, col, lo);
      this.i.push(i, i + 1, i + 2, i, i + 2, i + 3);
    }
    return this;
  }
  /** ทรงกระบอก/กรวยตั้ง */
  cyl(x: number, y: number, z: number, r: number, h: number, hex: number, seg = 8, r2 = r, o: { lo?: number; top?: number; cap?: boolean; bottom?: boolean } = {}): this {
    const col = lin(hex), lo = o.lo ?? .8, sl = (r - r2) / (h || 1);
    const s = this.count;
    for (let k = 0; k <= seg; k++) {
      const a = (k / seg) * Math.PI * 2, c = Math.cos(a), q = Math.sin(a);
      this.v(x + c * r, y, z + q * r, c, sl, q, col, lo); this.v(x + c * r2, y + h, z + q * r2, c, sl, q, col);
    }
    for (let k = 0; k < seg; k++) { const i = s + k * 2; this.i.push(i, i + 1, i + 3, i, i + 3, i + 2); }
    const cap = (yy: number, rr: number, up: number, cc: V3): void => {
      const m = this.v(x, yy, z, 0, up, 0, cc);
      for (let k = 0; k <= seg; k++) { const a = (k / seg) * Math.PI * 2; this.v(x + Math.cos(a) * rr, yy, z + Math.sin(a) * rr, 0, up, 0, cc); }
      for (let k = 0; k < seg; k++) if (up > 0) this.i.push(m, m + k + 2, m + k + 1); else this.i.push(m, m + k + 1, m + k + 2);
    };
    if (r2 > .001 && o.cap !== false) cap(y + h, r2, 1, o.top !== undefined ? lin(o.top) : col);
    if (o.bottom) cap(y, r, -1, col);
    return this;
  }
  /** ทรงหมุนรอบแกน y จากโปรไฟล์ [รัศมี, สูง, ความสว่าง?] */
  lathe(x: number, y: number, z: number, prof: [number, number, number?][], hex: number, seg = 10): this {
    const col = lin(hex), s = this.count, n = prof.length;
    for (let j = 0; j < n; j++) {
      const a = prof[Math.max(0, j - 1)], b = prof[Math.min(n - 1, j + 1)], dr = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dr, dy) || 1;
      for (let k = 0; k <= seg; k++) {
        const t = (k / seg) * Math.PI * 2, c = Math.cos(t), q = Math.sin(t);
        this.v(x + c * prof[j][0], y + prof[j][1], z + q * prof[j][0], c * dy / l, -dr / l, q * dy / l, col, prof[j][2] ?? 1);
      }
    }
    for (let j = 0; j < n - 1; j++) for (let k = 0; k < seg; k++) { const i = s + j * (seg + 1) + k; this.i.push(i, i + seg + 1, i + seg + 2, i, i + seg + 2, i + 1); }
    return this;
  }
  ball(x: number, y: number, z: number, r: number, hex: number, sy = 1, seg = 8, rows = 5, lo = .7): this {
    const p: [number, number, number?][] = [];
    for (let j = 0; j <= rows; j++) { const t = (j / rows) * Math.PI; p.push([Math.sin(t) * r + (j === 0 || j === rows ? .0001 : 0), (1 - Math.cos(t)) * r * sy, lo + (1 - lo) * (j / rows)]); }
    return this.lathe(x, y, z, p, hex, seg);
  }
  /** แท่งเชื่อมสองจุด */
  rod(a: V3, b: V3, r: number, hex: number, seg = 5, r2 = r): this {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = Math.hypot(dx, dy, dz) || 1e-6;
    const X = dx / l, Y = dy / l, Z = dz / l;
    let ux = Math.abs(Y) > .9 ? 1 : 0, uy = Math.abs(Y) > .9 ? 0 : 1, uz = 0;
    let vx = Y * uz - Z * uy, vy = Z * ux - X * uz, vz = X * uy - Y * ux; const vl = Math.hypot(vx, vy, vz); vx /= vl; vy /= vl; vz /= vl;
    ux = vy * Z - vz * Y; uy = vz * X - vx * Z; uz = vx * Y - vy * X;
    const col = lin(hex), s = this.count;
    for (let k = 0; k <= seg; k++) {
      const t = (k / seg) * Math.PI * 2, c = Math.cos(t), q = Math.sin(t), nx = ux * c + vx * q, ny = uy * c + vy * q, nz = uz * c + vz * q;
      this.v(a[0] + nx * r, a[1] + ny * r, a[2] + nz * r, nx, ny, nz, col, .9); this.v(b[0] + nx * r2, b[1] + ny * r2, b[2] + nz * r2, nx, ny, nz, col);
    }
    for (let k = 0; k < seg; k++) { const i = s + k * 2; this.i.push(i, i + 3, i + 1, i, i + 2, i + 3); }
    return this;
  }
  /** วงแหวน (ยางรถ ล้อ) แกนตามแกน x */
  wheel(x: number, y: number, z: number, r: number, w: number, tyre = 0x24262a, hub = 0x9a9fa4): this {
    this.push().move(x, y, z).rotZ(Math.PI / 2);
    this.cyl(0, -w / 2, 0, r, w, tyre, 10, r, { lo: 1, bottom: true });
    this.cyl(0, w / 2, 0, r * .55, .01, hub, 8, r * .5, { lo: 1 });
    this.push().rotX(Math.PI).cyl(0, w / 2, 0, r * .55, .01, hub, 8, r * .5, { lo: 1 }).pop();
    return this.pop();
  }

  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3));
    const n = new Int8Array((this.n.length / 3) * 4), nv = this.n.length / 3;
    for (let i = 0; i < nv; i++) { n[i * 4] = Math.round(this.n[i * 3] * 127); n[i * 4 + 1] = Math.round(this.n[i * 3 + 1] * 127); n[i * 4 + 2] = Math.round(this.n[i * 3 + 2] * 127); }
    g.setAttribute('normal', new THREE.BufferAttribute(n, 4, true));
    // เก็บสีเชิงเส้นด้วยรากที่สองเพื่อให้สีเข้มไม่แตกเป็นชั้น (เชดเดอร์ยกกำลังสองคืน)
    const c = new Uint8Array(nv * 4);
    for (let i = 0; i < nv; i++) for (let k = 0; k < 3; k++) c[i * 4 + k] = Math.max(0, Math.min(255, Math.round(Math.sqrt(Math.max(0, this.c[i * 3 + k])) * 255)));
    g.setAttribute('col', new THREE.BufferAttribute(c, 4, true));
    const a = new Uint8Array(this.a.length);
    for (let i = 0; i < this.a.length; i += 4) { a[i] = this.a[i]; a[i + 1] = Math.max(0, Math.min(255, Math.round(this.a[i + 1] * 255))); a[i + 2] = this.a[i + 2]; a[i + 3] = this.a[i + 3]; }
    g.setAttribute('aux', new THREE.BufferAttribute(a, 4, false));
    g.setIndex(nv > 65535 ? new THREE.BufferAttribute(new Uint32Array(this.i), 1) : new THREE.BufferAttribute(new Uint16Array(this.i), 1));
    return g;
  }
  /** ต่อเมชอื่นเข้ามาโดยใช้การแปลงปัจจุบัน */
  add(o: Geo, cut?: number): this {
    const m = this.m, s = this.count;
    for (let i = 0; i < o.p.length; i += 3) {
      const x = o.p[i], y = o.p[i + 1], z = o.p[i + 2], a = o.n[i], b = o.n[i + 1], c = o.n[i + 2];
      this.p.push(m[0] * x + m[1] * y + m[2] * z + m[9], m[3] * x + m[4] * y + m[5] * z + m[10], m[6] * x + m[7] * y + m[8] * z + m[11]);
      const nx = m[0] * a + m[1] * b + m[2] * c, ny = m[3] * a + m[4] * b + m[5] * c, nz = m[6] * a + m[7] * b + m[8] * c, l = Math.hypot(nx, ny, nz) || 1;
      this.n.push(nx / l, ny / l, nz / l);
      this.c.push(o.c[i], o.c[i + 1], o.c[i + 2]);
      const k = (i / 3) * 4;
      this.a.push(o.a[k], o.a[k + 1], o.a[k + 2], cut !== undefined && o.a[k + 3] ? cut : o.a[k + 3]);
    }
    for (const i of o.i) this.i.push(i + s);
    return this;
  }
}
