/** จัดการชิ้นแผนที่ 32x32: สร้างเมื่อเข้าใกล้ สร้างใหม่เฉพาะส่วนที่เปลี่ยน */
import * as THREE from 'three';
import { MAP, CHUNK, FL, FLOOR_Y } from '../../shared/const';
import { World, idx, N as TILES } from '../../shared/world';
import { OBJS, OT } from '../../shared/defs';
import { prop, crop } from './props';
import { LOOKS, farmLook } from './farm3d';
import { Merge } from './pack';
import { ground, shell, tufts, walls, wires, type SignQuad } from './structure';
import { edgeMeshes } from './edges';
import { SignAtlas } from './signs';
import { NoteAtlas, roofs } from './home';
import type { Redraw } from '../../shared/home';
import { AO_W, U, leafTexture, noiseTexture, swayDepth, uber } from './mats';
import { beacon, seaTexture } from './sea';

const CN = MAP / CHUNK;
interface Chunk { x: number; z: number; g: THREE.Group; ground?: THREE.Mesh; stat?: THREE.Mesh; props?: THREE.Mesh; sign?: THREE.Mesh; tuft?: THREE.Mesh; edge?: THREE.Mesh; glass?: THREE.Mesh; road?: THREE.Mesh; dP: boolean; dE: boolean; ready: boolean }
/** บ้านที่ผู้เล่นทำเอง: หลังคา ข้อความบนป้าย และพื้นที่เพิ่งปูใหม่ */
interface Chunk { roof?: THREE.Mesh; note?: THREE.Mesh; dT?: boolean }
export interface CropState { k: string; g: number }

export class Terrain {
  chunks: Chunk[] = [];
  mGround = uber({ ground: true }); mMain = uber({}); mGlass: THREE.MeshLambertMaterial; mSign: THREE.MeshLambertMaterial; depth = swayDepth();
  atlas: SignAtlas; /** ข้อความที่ผู้เล่นเขียน */ note = new NoteAtlas(); mNote = uber({ map: this.note.tex });
  /** ประตูที่กำลังขยับ */
  anim = new Map<number, { v: number; to: number }>(); private animV = new Map<number, number>();
  crops = new Map<number, CropState>();
  /** วัตถุที่ไม่ต้องวาดในเมชรวม (เช่นไฟที่มีเอฟเฟกต์เอง) */
  density = 1; radius = 2; /** เพิ่มทุกครั้งที่รูปทรงเปลี่ยน ใช้รู้ว่าต้องวาดเงาใหม่ */ rev = 0;
  constructor(public scene: THREE.Scene, public w: World) {
    U.uNoise.value = noiseTexture(); U.uLeaf.value = leafTexture(); mapTextures(w);
    this.atlas = new SignAtlas(w); this.mSign = uber({ map: this.atlas.tex }); this.mGlass = uber({ transparent: true }); this.mGlass.opacity = .26; this.mGlass.side = THREE.FrontSide;
    for (let z = 0; z < CN; z++) for (let x = 0; x < CN; x++) { const g = new THREE.Group(); g.visible = false; g.matrixAutoUpdate = false; scene.add(g); this.chunks.push({ x: x * CHUNK, z: z * CHUNK, g, dP: true, dE: true, ready: false }); }
  }
  private mesh(c: Chunk, geo: THREE.BufferGeometry | null, m: THREE.Material, old: THREE.Mesh | undefined, cast: boolean, recv = true): THREE.Mesh | undefined {
    if (old) { c.g.remove(old); old.geometry.dispose(); }
    if (!geo) return undefined;
    const k = new THREE.Mesh(geo, m); if (cast) this.rev++; k.matrixAutoUpdate = false; k.castShadow = cast; k.receiveShadow = recv; if (cast) k.customDepthMaterial = this.depth; c.g.add(k); return k;
  }
  private geo(m: Merge): THREE.BufferGeometry | null { return m.build(); }
  private build(c: Chunk): void {
    const { w } = this, a = new Merge(); a.add(ground(w, c.x, c.z)); c.ground = this.mesh(c, this.geo(a), this.mGround, c.ground, false);
    const s = new Merge(), signs: SignQuad[] = []; s.add(walls(w, c.x, c.z));
    for (const b of w.buildings) { const cx = b.x + (b.w >> 1), cz = b.z + (b.d >> 1); if (cx >= c.x && cx < c.x + CHUNK && cz >= c.z && cz < c.z + CHUNK) s.add(shell(w, b, signs)); }
    s.add(wires(w, OT('pole'), c.x, c.z)); c.stat = this.mesh(c, this.geo(s), this.mMain, c.stat, true);
    c.sign = this.mesh(c, this.atlas.mesh(signs), this.mSign, c.sign, false);
    if (this.density > 0) { const t = new Merge(); t.add(tufts(w, c.x, c.z, this.density)); c.tuft = this.mesh(c, this.geo(t), this.mMain, c.tuft, false); }
    this.top(c); c.ready = true; this.shade(c.x, c.z, c.x + CHUNK, c.z + CHUNK);
  }
  /** คำนวณเงาซอกมุมใหม่ เฉพาะส่วนที่อยู่ในชิ้นที่วาดอยู่ ชิ้นอื่นใช้ที่เดียวกันในภาพ */
  private shade(x0: number, z0: number, x1: number, z1: number): void { for (const c of this.chunks) if (c.ready && c.x < x1 && c.x + CHUNK > x0 && c.z < z1 && c.z + CHUNK > z0) aoArea(this.w, Math.max(x0, c.x), Math.max(z0, c.z), Math.min(x1, c.x + CHUNK), Math.min(z1, c.z + CHUNK)); }
  private props(c: Chunk): void {
    if (c.dT) this.tiles(c); this.write(c);
    const { w } = this, m = new Merge(), seen = new Set<number>();
    for (let z = c.z; z < c.z + CHUNK; z++) for (let x = c.x; x < c.x + CHUNK; x++) for (const id of w.at[idx(x, z)] ?? []) {
      if (seen.has(id)) continue; seen.add(id); const o = w.objs.get(id)!; if (o.x !== x || o.z !== z) continue;
      const [cx, cz] = w.objCenter(o), d = OBJS[o.t], f = w.floor[idx(x, z)], y = f === FL.water ? -.55 : f === FL.paddy ? FLOOR_Y[f] : FLOOR_Y[f];
      m.add(prop(d.id, o.v), cx, y, cz, -o.r * Math.PI / 2, 1, -1, d.h > .9 ? 254 : 0);
      if (d.id === 'plot') { const s = this.crops.get(id); if (s) m.add(crop(s.k, s.g, id), cx, y, cz); }
      else if (LOOKS.has(d.id)) { const s = this.crops.get(id); if (s) m.add(farmLook(d.id, s.k, s.g, id), cx, y, cz, -o.r * Math.PI / 2, 1, -1, d.h > .9 ? 254 : 0); }
    }
    c.props = this.mesh(c, this.geo(m), this.mMain, c.props, true); c.dP = false;
    c.road = this.mesh(c, this.atlas.mesh(this.boards(c)), this.mSign, c.road, false);
  }
  /** หลังคาที่ผู้เล่นมุง แยกเมชไว้เพราะซ่อนตอนยืนข้างใต้ */
  private top(c: Chunk): void { const m = new Merge(); m.add(roofs(this.w, c.x, c.z)); c.roof = this.mesh(c, this.geo(m), this.mMain, c.roof, true); c.dT = false; }
  /** ปูพื้นหรือมุงหลังคาใหม่: วาดเฉพาะพื้น หญ้า และหลังคา */
  private tiles(c: Chunk): void { const a = new Merge(), t = new Merge(); a.add(ground(this.w, c.x, c.z)); c.ground = this.mesh(c, this.geo(a), this.mGround, c.ground, false); if (this.density > 0) t.add(tufts(this.w, c.x, c.z, this.density)); c.tuft = this.mesh(c, this.geo(t), this.mMain, c.tuft, false); this.top(c); }
  /** ข้อความบนป้ายที่ผู้เล่นเขียนเอง */
  private write(c: Chunk): void { c.note = this.mesh(c, this.note.geo(this.w, c.x, c.z), this.mNote, c.note, false); }
  /** บ้านของผู้เล่นเปลี่ยน: พื้น หลังคา สี ป้าย หรือของที่ย้าย */
  redo(r: Redraw, notes: boolean): void {
    if (r.tiles.length) { const f = U.uFloor.value as THREE.DataTexture | null, d = f?.image.data as Uint8Array | undefined; let x0 = MAP, z0 = MAP, x1 = 0, z1 = 0; for (const i of r.tiles) { const x = i % MAP, z = (i / MAP) | 0; if (d) d[i] = this.w.floor[i]; x0 = Math.min(x0, x); z0 = Math.min(z0, z); x1 = Math.max(x1, x + 1); z1 = Math.max(z1, z + 1); for (const a of [-4, 0, 4]) for (const b of [-4, 0, 4]) { const c = this.at(x + a, z + b); c.dT = c.dP = true; } } if (f) { if (flUp) for (let z = z0; z < z1; z++) f.addUpdateRange(z * MAP + x0, x1 - x0); f.needsUpdate = true; } if ((x1 - x0) * (z1 - z0) < 4096) this.shade(x0, z0, x1, z1); else for (const i of r.tiles) this.shade(i % MAP, (i / MAP) | 0, i % MAP + 1, ((i / MAP) | 0) + 1); }
    for (const [x, z] of r.at) this.dirtyObj(x, z); for (const e of r.edges) this.dirtyEdge(e); for (const b of r.blds) { const B = this.w.buildings[b]; for (const c of this.chunks) if (B && c.ready && c.x < B.x + B.w + 1 && c.x + CHUNK > B.x - 1 && c.z < B.z + B.d + 1 && c.z + CHUNK > B.z - 1) this.drop(c); }
    if (notes) { if (this.note.sync(this.w)) { this.mNote.map = this.note.tex; } for (const c of this.chunks) if (c.ready) this.write(c); }
  }
  /** ข้อความบนป้ายข้างทางของชิ้นนี้ */
  private boards(c: Chunk): SignQuad[] {
    const q: SignQuad[] = [];
    for (const [id, b] of this.w.boards) {
      const o = this.w.objs.get(id); if (!o || o.x < c.x || o.z < c.z || o.x >= c.x + CHUNK || o.z >= c.z + CHUNK) continue;
      const gate = OBJS[o.t].id === 'buoy', w = gate ? .84 : 1.42, h = Math.min(w / 5.2, (gate ? .8 : .78) / b.t.length), rot = -o.r * Math.PI / 2, off = gate ? .056 : .052, mid = gate ? 1.95 : 1.775, [x, z] = this.w.objCenter(o);
      b.t.forEach((text, i) => q.push({ text, color: b.c, w, h: h * .94, x: x + Math.sin(rot) * off, y: mid + ((b.t.length - 1) / 2 - i) * h, z: z + Math.cos(rot) * off, rot, cut: 255, glow: false }));
    }
    return q;
  }
  private edges(c: Chunk): void {
    const { solid, glass } = edgeMeshes(this.w, c.x, c.z, this.animV), a = new Merge(), b = new Merge(); a.add(solid); b.add(glass);
    c.edge = this.mesh(c, this.geo(a), this.mMain, c.edge, true); c.glass = this.mesh(c, this.geo(b), this.mGlass, c.glass, false, false); if (c.glass) c.glass.renderOrder = 5; c.dE = false;
  }
  at(x: number, z: number): Chunk { return this.chunks[Math.min(CN - 1, Math.max(0, Math.floor(z / CHUNK))) * CN + Math.min(CN - 1, Math.max(0, Math.floor(x / CHUNK)))]; }
  /** กำแพงหรือรั้วถาวรกลายเป็นช่อง: สร้างส่วนที่ไม่ขยับของชิ้นนั้นใหม่ในเฟรมนี้ */
  breach(e: number): void { const i = e >> 1; this.at(i % MAP, (i / MAP) | 0).ready = false; }
  dirtyObj(x: number, z: number): void { this.at(x, z).dP = true; this.shade(x - 3, z - 3, x + 4, z + 4); }
  dirtyEdge(e: number, openFrom?: number, openTo?: number): void {
    const i = e >> 1; this.at(i % MAP, (i / MAP) | 0).dE = true;
    if (openFrom !== undefined && openTo !== undefined && openFrom !== openTo) { this.anim.set(e, { v: openFrom, to: openTo }); this.animV.set(e, openFrom); }
  }
  /** อัปเดตชิ้นรอบจุดสนใจ คืนจำนวนชิ้นที่ยังรอสร้าง */
  update(px: number, pz: number, dt: number, budget = 1): number {
    for (const [e, a] of this.anim) {
      a.v += Math.sign(a.to - a.v) * Math.min(Math.abs(a.to - a.v), dt * 5.5); this.animV.set(e, a.v); const i = e >> 1; this.at(i % MAP, (i / MAP) | 0).dE = true;
      if (a.v === a.to) { this.anim.delete(e); this.animV.delete(e); }
    }
    const R = this.radius * CHUNK + 4, far = Math.min(R * 2, AO_W - CHUNK - R - 2), todo: [number, Chunk][] = [];
    for (const c of this.chunks) {
      const dx = Math.max(c.x - px, 0, px - c.x - CHUNK), dz = Math.max(c.z - pz, 0, pz - c.z - CHUNK), d = Math.hypot(dx, dz), vis = d < R * .8;
      c.g.visible = vis && c.ready;
      if (d < R && (!c.ready || c.dP || c.dE)) todo.push([d, c]);
      if (d > far && c.ready) this.drop(c);
    }
    todo.sort((a, b) => a[0] - b[0]); let left = todo.length;
    for (const [d, c] of todo) {
      const fast = d < 8; if (budget <= 0 && !fast) break;
      if (!c.ready) { this.build(c); this.props(c); this.edges(c); budget--; left--; c.g.visible = d < R * .8; continue; }
      if (c.dP) { this.props(c); budget -= .6; } if (c.dE) this.edges(c); left--;
    }
    return left;
  }
  private drop(c: Chunk): void { for (const k of ['ground', 'stat', 'props', 'sign', 'tuft', 'edge', 'glass', 'road', 'roof', 'note'] as const) { const m = c[k]; if (m) { c.g.remove(m); m.geometry.dispose(); c[k] = undefined; } } c.ready = false; c.dP = c.dE = true; c.g.visible = false; }
  dispose(): void { for (const c of this.chunks) { this.drop(c); c.g.removeFromParent(); } for (const m of [this.mGround, this.mMain, this.mGlass, this.mSign, this.mNote, this.depth]) m.dispose(); this.atlas.tex.dispose(); this.note.tex.dispose(); U.uFloor.value?.dispose(); U.uAO.value?.dispose(); U.uNoise.value?.dispose(); }
  /** แผนที่เดิมแต่มีการแก้ไขสะสม: สร้างชิ้นใหม่โดยไม่ต้องคอมไพล์วัสดุซ้ำ */
  refresh(): void { this.anim.clear(); this.animV.clear(); this.rebuildAll(); }
  rebuildAll(): void { for (const c of this.chunks) if (c.ready) this.drop(c); }
}

// ───── ภาพช่วยเชดเดอร์: เงาซอกมุม + พื้นที่ในร่ม (เฉพาะรอบตัว) และชนิดพื้น (ทั้งแผนที่) ─────
const AO = 1024, S = AO / AO_W; let aoD: Uint8Array, aoTex: THREE.DataTexture, aoUp = false, /** ภาพชนิดพื้นขึ้นการ์ดจอครบทั้งภาพแล้ว ครั้งต่อไปส่งเฉพาะแถวที่เปลี่ยน */ flUp = false;
export function mapTextures(w: World): void {
  U.uSea.value?.dispose(); U.uSea.value = seaTexture(w); U.uBeam.value.copy(beacon(w));
  const f = new Uint8Array(TILES); f.set(w.floor);
  const ft = new THREE.DataTexture(f, MAP, MAP, THREE.RedFormat); ft.magFilter = ft.minFilter = THREE.NearestFilter; ft.needsUpdate = true; ft.unpackAlignment = 1; flUp = false; ft.onUpdate = () => { flUp = true; }; U.uFloor.value = ft;
  aoD = new Uint8Array(AO * AO * 4).fill(255); for (let i = 1; i < aoD.length; i += 4) aoD[i] = 0;
  aoTex = new THREE.DataTexture(aoD, AO, AO, THREE.RGBAFormat); aoTex.magFilter = aoTex.minFilter = THREE.LinearFilter; aoTex.wrapS = aoTex.wrapT = THREE.RepeatWrapping; aoTex.needsUpdate = true; aoUp = false; aoTex.onUpdate = () => { aoUp = true; }; U.uAO.value = aoTex;
}
/** พื้นที่ที่ขอต้องอยู่ในชิ้นแผนที่ชิ้นเดียว */
function aoArea(w: World, x0: number, z0: number, x1: number, z1: number): void {
  x0 = Math.max(0, Math.floor(x0)); z0 = Math.max(0, Math.floor(z0)); x1 = Math.min(MAP, Math.ceil(x1)); z1 = Math.min(MAP, Math.ceil(z1)); if (x1 <= x0 || z1 <= z0) return;
  const X0 = x0 * S, Z0 = z0 * S, X1 = x1 * S, Z1 = z1 * S, at = (x: number, z: number): number => ((z % AO) * AO + x % AO) * 4;
  for (let z = Z0; z < Z1; z++) for (let x = X0; x < X1; x++) { const i = at(x, z); aoD[i] = 255; const j = ((z / S) | 0) * MAP + ((x / S) | 0); aoD[i + 1] = w.bld[j] || w.roof[j] ? 255 : 0; }
  const box = (ax: number, az: number, bx: number, bz: number, r: number, k: number): void => {
    const xa = Math.max(X0, Math.floor((ax - r) * S)), xb = Math.min(X1, Math.ceil((bx + r) * S)), za = Math.max(Z0, Math.floor((az - r) * S)), zb = Math.min(Z1, Math.ceil((bz + r) * S));
    for (let z = za; z < zb; z++) { const wz = (z + .5) / S, dz = wz < az ? az - wz : wz > bz ? wz - bz : 0; for (let x = xa; x < xb; x++) { const wx = (x + .5) / S, dx = wx < ax ? ax - wx : wx > bx ? wx - bx : 0, d = Math.sqrt(dx * dx + dz * dz) / r; if (d >= 1) continue; const i = at(x, z), t = 1 - d, v = 1 - k * t * t * (3 - 2 * t); aoD[i] = aoD[i] * v; } }
  };
  for (let z = Math.max(0, z0 - 3); z < Math.min(MAP, z1 + 3); z++) for (let x = Math.max(0, x0 - 3); x < Math.min(MAP, x1 + 3); x++) {
    const i = idx(x, z), kn = w.kN[i], kw = w.kW[i]; if (kn) box(x, z, x + 1, z, kn === 5 || kn === 12 ? .3 : .62, kn === 5 || kn === 12 ? .18 : .42); if (kw) box(x, z, x, z + 1, kw === 5 || kw === 12 ? .3 : .62, kw === 5 || kw === 12 ? .18 : .42);
    for (const id of w.at[i] ?? []) {
      const o = w.objs.get(id)!; if (o.x !== x || o.z !== z) continue; const d = OBJS[o.t], [cx, cz] = w.objCenter(o);
      if (d.id === 'raintree') box(cx - 1, cz - 1, cx + 1, cz + 1, 2.2, .3); else if (d.id === 'mango' || d.id === 'teak') box(cx - .4, cz - .4, cx + .4, cz + .4, 1.4, .3); else if (d.id === 'bush' || d.id === 'banana' || d.id === 'bamboo') box(cx - .2, cz - .2, cx + .2, cz + .2, .7, .35);
      else if (d.solid === 1) { const wx = (o.r & 1 ? d.d : d.w) / 2 - d.m, wz = (o.r & 1 ? d.w : d.d) / 2 - d.m; box(cx - wx, cz - wz, cx + wx, cz + wz, .34, .5); } else if (d.solid === 2) box(cx - d.m * .7, cz - d.m * .7, cx + d.m * .7, cz + d.m * .7, .34, .42);
    }
  }
  // ส่งขึ้นการ์ดจอเฉพาะแถวที่เปลี่ยน ครั้งแรกส่งทั้งภาพ
  if (aoUp) for (let z = Z0; z < Z1; z++) aoTex.addUpdateRange(at(X0, z), (X1 - X0) * 4);
  aoTex.needsUpdate = true;
}
