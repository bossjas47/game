/** ป้ายชื่อร้านและสถานที่ รวมไว้ในภาพเดียว */
import * as THREE from 'three';
import type { World } from '../../shared/world';
import { lin, GLOW } from './geo';
import { LITE } from './mats';
import type { SignQuad } from './structure';

const CW = 512, CH = 86, COLS = 4;
export class SignAtlas {
  tex: THREE.CanvasTexture; cell = new Map<string, number>(); rows: number;
  constructor(w: World) {
    const list: { t: string; c: number; road?: boolean }[] = [];
    for (const b of w.buildings) if (b.sign) { const c = b.kind === 'temple' ? 0x8a2a1e : b.signColor!, k = b.sign + c; if (!this.cell.has(k)) { this.cell.set(k, list.length); list.push({ t: b.sign, c }); } }
    for (const b of w.boards.values()) for (const t of b.t) { const k = t + b.c; if (!this.cell.has(k)) { this.cell.set(k, list.length); list.push({ t, c: b.c, road: true }); } }
    this.rows = Math.max(1, Math.ceil(list.length / COLS));
    // มือถือใช้ภาพเล็กลง และด้านสูงไม่เกิน 4096 จุดซึ่งการ์ดจอรุ่นเก่ารับได้
    const k = Math.min(LITE.on ? .75 : 1, (LITE.on ? 4096 : 8192) / (CH * this.rows)), cv = document.createElement('canvas'); cv.width = Math.round(CW * COLS * k); cv.height = Math.round(CH * this.rows * k);
    const g = cv.getContext('2d')!; g.scale(cv.width / (CW * COLS), cv.height / (CH * this.rows)); g.textAlign = 'center'; g.textBaseline = 'middle';
    list.forEach(({ t, c, road }, i) => {
      const x = (i % COLS) * CW, y = Math.floor(i / COLS) * CH, hex = (n: number): string => '#' + n.toString(16).padStart(6, '0');
      g.save(); g.beginPath(); g.rect(x, y, CW, CH); g.clip();
      const light = !road && i % 4 === 2, bg = light ? '#ece5d2' : hex(c), fg = light ? hex(c) : !road && i % 3 === 1 ? '#ffe27a' : '#fbf6e8';
      g.fillStyle = bg; g.fillRect(x, y, CW, CH); g.strokeStyle = fg; g.globalAlpha = road ? 0 : .8; g.lineWidth = 3; g.strokeRect(x + 6, y + 6, CW - 12, CH - 12); g.globalAlpha = 1;
      let fs = 54; g.font = `700 ${fs}px "Chakra Petch", sans-serif`; const tw = g.measureText(t).width; if (tw > CW - 50) { fs = Math.floor(fs * (CW - 50) / tw); g.font = `700 ${fs}px "Chakra Petch", sans-serif`; }
      g.fillStyle = 'rgba(0,0,0,.35)'; g.fillText(t, x + CW / 2 + 2, y + CH / 2 + 7); g.fillStyle = fg; g.fillText(t, x + CW / 2, y + CH / 2 + 4);
      // คราบสนิม/ฝุ่น
      let s = i * 7919 + 13; const rnd = (): number => { s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff; return s / 0x7fffffff; };
      for (let k = 0; k < 26; k++) { g.fillStyle = `rgba(${60 + rnd() * 40},${40 + rnd() * 30},20,${rnd() * .16})`; const px = x + rnd() * CW, pw = 2 + rnd() * 8; g.fillRect(px, y + rnd() * CH * .4, pw, 10 + rnd() * CH * .7); }
      g.restore();
    });
    this.tex = new THREE.CanvasTexture(cv); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8; this.tex.generateMipmaps = true; this.tex.minFilter = THREE.LinearMipmapLinearFilter;
  }
  /** สร้างเมชป้ายของรายการที่กำหนด */
  mesh(list: SignQuad[]): THREE.BufferGeometry | null {
    const P: number[] = [], N: number[] = [], C: number[] = [], A: number[] = [], V: number[] = [], I: number[] = [], wh = lin(0xffffff);
    for (const s of list) {
      const i = this.cell.get(s.text + s.color); if (i === undefined) continue;
      const u0 = (i % COLS) / COLS + .002, u1 = (i % COLS + 1) / COLS - .002, r = Math.floor(i / COLS), v1 = 1 - (r + .02) / this.rows, v0 = 1 - (r + .98) / this.rows;
      const cx = Math.cos(s.rot), sx = Math.sin(s.rot), b = P.length / 3;
      for (const [a, c, u, v] of [[-.5, -.5, u0, v0], [.5, -.5, u1, v0], [.5, .5, u1, v1], [-.5, .5, u0, v1]]) { P.push(s.x + a * s.w * cx, s.y + c * s.h, s.z - a * s.w * sx); N.push(sx, 0, cx); C.push(...wh); A.push(0, 0, s.glow ? GLOW.night : 0, s.cut); V.push(u, v); }
      I.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
    if (!P.length) return null;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(V, 2));
    const c4 = new Float32Array((C.length / 3) * 4); for (let i = 0; i < C.length / 3; i++) { c4[i * 4] = c4[i * 4 + 1] = c4[i * 4 + 2] = 1; }
    g.setAttribute('col', new THREE.BufferAttribute(c4, 4)); g.setAttribute('aux', new THREE.Float32BufferAttribute(A, 4)); g.setIndex(I); g.computeBoundingSphere(); return g;
  }
}
