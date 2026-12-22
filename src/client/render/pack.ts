/** รวมโมเดลจำนวนมากเป็นเมชเดียวอย่างรวดเร็ว (ใช้ตอนสร้างชิ้นแผนที่) */
import * as THREE from 'three';
import type { Geo } from './geo';

export interface Packed { n: number; pos: Float32Array; nrm: Float32Array; col: Uint8Array; aux: Uint8Array; idx: Uint32Array }
const packs = new WeakMap<Geo, Packed>();
export function pack(g: Geo): Packed {
  let k = packs.get(g);
  if (k) return k;
  const n = g.count, col = new Uint8Array(n * 4), aux = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) {
    for (let c = 0; c < 3; c++) col[i * 4 + c] = Math.max(0, Math.min(255, Math.round(Math.sqrt(Math.max(0, g.c[i * 3 + c])) * 255)));
    aux[i * 4] = g.a[i * 4]; aux[i * 4 + 1] = Math.max(0, Math.min(255, Math.round(g.a[i * 4 + 1] * 255))); aux[i * 4 + 2] = g.a[i * 4 + 2]; aux[i * 4 + 3] = g.a[i * 4 + 3];
  }
  k = { n, pos: new Float32Array(g.p), nrm: new Float32Array(g.n), col, aux, idx: new Uint32Array(g.i) };
  packs.set(g, k);
  return k;
}
interface Part { p: Packed; x: number; y: number; z: number; c: number; s: number; k: number; cut: number; zero: number }

export class Merge {
  parts: Part[] = []; n = 0; ni = 0;
  add(g: Geo, x = 0, y = 0, z = 0, rot = 0, scale = 1, cut = -1, /** รหัสสำหรับส่วนที่ไม่ได้กำหนดการตัดไว้ */ zero = 0): void {
    if (!g.count) return;
    const p = pack(g);
    this.parts.push({ p, x, y, z, c: Math.cos(rot), s: Math.sin(rot), k: scale, cut, zero });
    this.n += p.n; this.ni += p.idx.length;
  }
  build(): THREE.BufferGeometry | null {
    if (!this.n) return null;
    const { n, ni } = this, P = new Float32Array(n * 3), N = new Int8Array(n * 4), C = new Uint8Array(n * 4), A = new Uint8Array(n * 4);
    const I = n > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
    let v = 0, q = 0;
    for (const { p, x, y, z, c, s, k, cut, zero } of this.parts) {
      const { pos, nrm, idx } = p;
      for (let i = 0, a = v * 3, b = v * 4; i < p.n * 3; i += 3, a += 3, b += 4) {
        const px = pos[i], pz = pos[i + 2], nx = nrm[i], nz = nrm[i + 2];
        P[a] = (px * c + pz * s) * k + x; P[a + 1] = pos[i + 1] * k + y; P[a + 2] = (pz * c - px * s) * k + z;
        N[b] = Math.round((nx * c + nz * s) * 127); N[b + 1] = Math.round(nrm[i + 1] * 127); N[b + 2] = Math.round((nz * c - nx * s) * 127);
      }
      C.set(p.col, v * 4); A.set(p.aux, v * 4);
      if (cut >= 0) for (let b = v * 4 + 3, e = (v + p.n) * 4; b < e; b += 4) if (A[b]) A[b] = cut;
      if (zero) for (let b = v * 4 + 3, e = (v + p.n) * 4; b < e; b += 4) if (!A[b]) A[b] = zero;
      for (let i = 0; i < idx.length; i++) I[q++] = idx[i] + v;
      v += p.n;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true));
    g.setAttribute('col', new THREE.BufferAttribute(C, 4, true));
    g.setAttribute('aux', new THREE.BufferAttribute(A, 4, false));
    g.setIndex(new THREE.BufferAttribute(I, 1));
    g.computeBoundingSphere(); g.computeBoundingBox();
    return g;
  }
}
