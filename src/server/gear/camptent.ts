/** เต็นท์พกพา: กางแล้วเต็นท์หายจากเป้ไปเป็นของที่วางอยู่ เก็บแล้วกลับเข้าเป้ เต็นท์หนึ่งหลังมีได้ที่เดียวเสมอ */
import { ACT, angTo } from '../../shared/const';
import { OBJS, footprint } from '../../shared/defs';
import { PTENT, tentAt } from '../../shared/gear/camp';
import { count, take } from '../../shared/inv';
import type { C2S } from '../../shared/net';
import { mul } from '../../shared/perks';
import { buildOf, buildWhy, haste, type Op } from '../../shared/state';
import type { Obj } from '../../shared/world';
import { isGhost } from '../../shared/zombies';
import type { Game } from '../game';
import type { Pl } from '../types';

const R = Math.random, int = (v: unknown, d = -1): number => { const n = Math.floor(Number(v)); return Number.isFinite(n) ? n : d; };
/** นอนในเต็นท์ได้กี่คน และซอมบี้เดินมาใกล้แค่ไหน (เมตร) ถึงรู้ว่ามีคนอยู่ข้างใน */
const ROOM = 2, SNIFF = 3.4;

export class Tent {
  /** ใครนอนอยู่ในเต็นท์หลังไหน และเต็นท์แข็งแรงแค่ไหนตอนดูครั้งล่าสุด */ private inn = new Map<number, { o: Obj; hp: number }>(); private next = 0;
  /** เซฟตอนมีคนหลับอยู่ในเต็นท์: เปิดมาให้ยืนข้างเต็นท์ ไม่ค้างอยู่ข้างใน */
  constructor(private g: Game) { for (const p of g.pls.values()) if (!p.sleep && p.back && tentAt(g.w, p.x, p.z)) { [p.x, p.z] = p.back; p.back = null; } }
  private hp(o: Obj): number { return this.g.s.os.get(o.id)?.hp ?? OBJS[PTENT].hp!; }
  private inside(o: Obj): Pl[] { return [...this.g.pls.values()].filter(q => q.sleep && tentAt(this.g.w, q.x, q.z) === o); }

  // ───────── กาง ─────────
  /** สั่งวางเต็นท์จากหน้าจอวางของ (ปุ่มในกระเป๋าหรือหน้าก่อสร้าง) ไม่ผ่านการก่อสร้างปกติ เพราะเต็นท์ต้องถูกหักทุกครั้งและย้อนกลับไม่ได้ */
  bar(p: Pl, m: C2S): boolean {
    if (m.k !== 'build' || m.id !== 'ptent') return false; const { g } = this, b = buildOf('ptent')!, x = int(m.x), z = int(m.z), r = int(m.r, 0) & 3, [w, d] = footprint(OBJS[PTENT], r); if (p.veh || p.sleep || g.home.make(p, m)) return true;
    const why = (): string => (!g.opt.free && !count(p.inv, 'tentkit') ? 'ไม่มีเต็นท์ในกระเป๋า' : '') || buildWhy(g.s, g.actor(p), b, x, z, r, -1, p.x, p.z) || ([...g.zeds.list, ...g.live].some(q => q !== p && q.x > x - .3 && q.x < x + w + .3 && q.z > z - .3 && q.z < z + d + .3) ? 'มีคนยืนขวางอยู่' : '') || ([...g.vehs.values()].some(v => { for (let j = z; j < z + d; j++) for (let i = x; i < x + w; i++) if (g.vehDist(v, i + .5, j + .5) < .5) return true; return false; }) ? 'มีรถจอดขวางอยู่' : ''), a = why(); if (a) { g.tell(p, a, 'warn'); return true; }
    p.a = angTo(x + w / 2 - p.x, z + d / 2 - p.z); if (p.job) g.stop(p); g.fx('tentgo', x + w / 2, z + d / 2, { r: 22 });
    g.job(p, 'กางเต็นท์', (g.opt.free ? haste(b.time) : b.time) / (1 + g.lv(p, 'build') * .09) / mul(p, 'hands', 1.5), ACT.craft, () => {
      const q = why(); if (q) { g.tell(p, q, 'warn'); return; } const paid = take(p.inv, 'tentkit', 1); if (!paid && !g.opt.free) return; p.dInv = true; g.addObj(PTENT, x, z, r, paid ? 1 : 0); g.fx('tentup', x + w / 2, z + d / 2, { r: 22 }); if (!paid) g.tell(p, 'เต็นท์หลังนี้กางฟรีตามกติกาเมือง เก็บแล้วจะไม่ได้ของคืน', 'info');
    }); return true;
  }

  // ───────── นอน เก็บ ─────────
  obj(p: Pl, o: Obj, f: Op): boolean {
    if (o.t !== PTENT) return false; const { g } = this; if (f.op === 'sleep') { if (this.inside(o).length < ROOM) return false; g.tell(p, 'ในเต็นท์เต็มแล้ว นอนได้สองคน', 'warn'); return true; } if (f.op !== 'tentup') return true;
    const why = (): string => g.w.objs.get(o.id) !== o ? 'เต็นท์หลังนี้ไม่อยู่แล้ว' : this.inside(o).length ? 'มีคนนอนอยู่ข้างใน ปลุกก่อน' : '', a = why(); if (a) { g.tell(p, a, 'warn'); return true; } const [cx, cz] = g.w.objCenter(o); g.fx('tentgo', cx, cz, { r: 22 });
    g.job(p, o.v === 1 ? 'เก็บเต็นท์' : 'รื้อเต็นท์', f.t / mul(p, 'hands', 1.5), ACT.craft, () => { const q = why(); if (q) { g.tell(p, q, 'warn'); return; } const kit = o.v === 1; g.delObj(o.id); g.fx('tentup', cx, cz, { r: 22 }); if (kit) g.give(p, g.item('tentkit')); }); return true;
  }
  roof(p: Pl): boolean { return p.sleep && this.inn.has(p.id); }
  /** หลับอยู่ในเต็นท์ ซอมบี้มองไม่เห็นตัวคน แต่ที่เดินมาใกล้จะทุบเต็นท์ (update) */
  hide(p: Pl): boolean { return this.roof(p); }
  /** ตอนมีคนหลับในเต็นท์: ซอมบี้ที่มาถึงทุบเต็นท์ กัดทะลุผ้าใบไม่ได้ โดนทุบครั้งแรกคนข้างในตื่นทันที */
  update(): void {
    const { g } = this; if (!this.inn.size || g.time < this.next) return; this.next = g.time + .2;
    for (const [id, e] of this.inn) {
      const { o } = e, p = g.pls.get(id); if (!p?.sleep || g.w.objs.get(o.id) !== o) continue; const hp = this.hp(o), [x, z] = g.w.objCenter(o);
      if (hp < e.hp) { this.inn.delete(id); g.wake(p); g.tell(p, 'มีซอมบี้ทุบเต็นท์!', 'bad'); for (const q of g.zeds.list) if (q.ob === o.id) q.ob = 0; continue; } e.hp = hp;
      for (const q of g.zeds.list) { const d = Math.hypot(q.x - x, q.z - z); if (d > 12 || isGhost(q.kind)) continue; if (q.tgt === id) q.tgt = 0; if (d > SNIFF || q.tgt || q.sg) continue; if (q.mem > 0 || R() < .1) { q.ob = o.id; q.gx = x; q.gz = z; q.mem = Math.max(q.mem, 4); } }
    }
  }
  /** คนที่หลับในเต็นท์: คนละฝั่งกัน ตัวแห้งและอุ่นขึ้น เต็นท์พังเมื่อไรตื่นทันที */
  step(p: Pl, dt: number): void {
    const { g } = this; if (!p.sleep) { if (this.inn.size) this.inn.delete(p.id); return; } let o = this.inn.get(p.id)?.o;
    if (!o) { o = tentAt(g.w, p.x, p.z); if (!o) return; const [cx, cz] = g.w.objCenter(o), k = o.r & 1 ? 'z' : 'x', c = o.r & 1 ? cz : cx, mate = this.inside(o).find(q => q !== p); if (mate && (mate[k] > c) === (p[k] > c)) p[k] = 2 * c - p[k]; this.inn.set(p.id, { o, hp: this.hp(o) }); p.meKey = ''; }
    if (g.w.objs.get(o.id) !== o) { this.inn.delete(p.id); g.wake(p); g.tell(p, 'เต็นท์พังแล้ว!', 'bad'); return; } const h = g.rate * dt, s = p.s; s.wt = Math.max(0, s.wt - 45 * h); if (s.bt < 36.7) s.bt += (36.8 - s.bt) * (1 - Math.exp(-h / .7));
  }
}
