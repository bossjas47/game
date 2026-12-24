/** ประตูที่เปิดแล้วเดินเข้าไม่ได้ เพราะแปลนบ้านวางเตา ตู้ หรือโต๊ะหมู่ชิดประตูเกินไป: เลื่อนของออกไปไม่กี่ช่อง ทำครั้งเดียวต่อห้อง */
import { BASE_R, E, ES, MAP, isSteel } from '../shared/const';
import { OBJS, OT, footprint } from '../shared/defs';
import { SAFE } from '../shared/haul';
import { idx, type Building, type Obj, type World } from '../shared/world';
import type { Game } from './game';
import { NOTE } from './story';
import { NEST } from './turf';

type Cell = [number, number];
/** ของหนึ่งชิ้น ระยะที่เลื่อน และหมุนไหม */
type Slide = [o: Obj, dx: number, dz: number, turn?: number];
const PLANT = OT('plant'), /** ของที่ยืนชิดประตูแล้วเลื่อนออกได้ */ LOOSE = new Set([OT('altar'), OT('fridge')]), STEP: Cell[] = [[1, 0], [-1, 0], [0, 1], [0, -1]], /** ทิศด้านหลังของของ ตามการหมุน */ BACK: Cell[] = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const add = ([x, z]: Cell, [i, j]: Cell, n = 1): Cell => [x + i * n, z + j * n], same = (a: Cell, b: Cell): boolean => a[0] === b[0] && a[1] === b[1], solid = (o: Obj): boolean => !!OBJS[o.t].solid;
/** ช่องที่ของกินที่อยู่ ถ้าเลื่อนไป dx dz */
const cells = (o: Obj, dx = 0, dz = 0): Cell[] => { const [w, d] = footprint(OBJS[o.t], o.r), L: Cell[] = []; for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) L.push([o.x + dx + i, o.z + dz + j]); return L; };
/** ขอบระหว่างช่อง c กับช่องถัดไปทาง s */
const side = (w: World, [x, z]: Cell, [i, j]: Cell): number => i > 0 ? w.kW[idx(x + 1, z)] : i < 0 ? w.kW[idx(x, z)] : j > 0 ? w.kN[idx(x, z + 1)] : w.kN[idx(x, z)], pass = (k: number): boolean => !k || k === E.opening || k === E.door;
/** เข้าประตูไปแล้วต้องเดินต่อได้อย่างน้อยเท่านี้ช่อง */
const ROOMY = 5;

/** ช่องในบ้านที่อยู่ติดประตูบานเดี่ยวรอบอาคาร */
function doorsOf(w: World, b: Building): Cell[] {
  const L: Cell[] = [], one = (e: number, a: Cell, c: Cell): void => { const k = w.getK(e); if (k !== E.door || isSteel(k, w.getS(e))) return; const p = w.bld[idx(...a)] === b.i, q = w.bld[idx(...c)] === b.i; if (p !== q) L.push(p ? a : c); };
  for (let x = b.x; x < b.x + b.w; x++) for (const z of [b.z, b.z + b.d]) one((z * MAP + x) * 2, [x, z], [x, z - 1]); for (let z = b.z; z < b.z + b.d; z++) for (const x of [b.x, b.x + b.w]) one((z * MAP + x) * 2 + 1, [x, z], [x - 1, z]); return L;
}

class Room {
  constructor(private w: World, private b: Building, private doors: Cell[], /** ช่องที่มีคนยืน */ private men: Set<number>) {}
  private at(c: Cell): Obj[] { return (this.w.at[idx(...c)] ?? []).map(id => this.w.objs.get(id)!); }
  /** วางของตรงนี้ได้ไหม: ห้องเดิม ไม่มีผนังผ่ากลาง ไม่ขวางประตูบานไหน ไม่ทับของที่วางเพิ่มทีหลัง */
  private fits(o: Obj, L: Cell[], push?: Cell, room = this.w.room[idx(o.x, o.z)]): Slide[] | null {
    const { w } = this, was = cells(o), more: Slide[] = [];
    for (const c of L) {
      if (w.bld[idx(...c)] !== this.b.i || w.room[idx(...c)] !== room || this.doors.some(q => same(q, c)) || this.men.has(idx(...c))) return null;
      for (const s of STEP) { const k = side(w, c, s); if (k && L.some(q => same(q, add(c, s)))) return null; if ((k === E.door || k === E.opening) && !was.some(q => same(q, c))) return null; }
      for (const q of this.at(c)) { if (q === o) continue; if (q.id >= 100000) return null; if (!solid(q)) continue; /* กระถางต้นไม้ขยับหลบไปทางเดียวกันได้ */ if (!push || q.t !== PLANT) return null; const n = this.fits(q, [add(c, push)]); if (!n) return null; more.push([q, ...push], ...n); }
    }
    return more;
  }
  /** แผนเลื่อนให้ประตูที่เปิดเข้าช่อง at โล่ง ว่างถ้าไม่ต้องทำหรือทำไม่ได้ */
  plan(at: Cell): Slide[] {
    const { w } = this, on = this.at(at).find(solid);
    /* ของทับช่องหน้าประตูพอดี: ที่ว่างใกล้สุดที่ทำให้เดินเข้าได้จริง */ if (on) { for (let n = 1; n <= 4; n++) for (const [i, j] of STEP) { const L = cells(on, i * n, j * n), P: Slide[] = [[on, i * n, j * n]]; if (!L.some(c => same(c, at)) && this.fits(on, L) && this.walk(at, P).size >= ROOMY) return P; } return []; }
    /* ช่องหน้าประตูว่าง แต่ทุกทางต่อจากนั้นมีของขวาง */ const ways = STEP.filter(s => w.bld[idx(...add(at, s))] === this.b.i && pass(side(w, at, s))); if (!ways.length || ways.some(s => !w.block[idx(...add(at, s))])) return [];
    const near = ways.map(s => [this.at(add(at, s)).find(q => LOOSE.has(q.t)), s] as const); for (const [o, s] of near) { const more = o && this.fits(o, cells(o, ...s), s), P: Slide[] = more ? [[o, ...s], ...more] : []; if (more && this.walk(at, P).size >= ROOMY) return P; }
    /* ครัวแคบจนไม่มีที่ให้เลื่อน: ย้ายตู้ที่อยู่ชิดผนังกั้นห้องไปอีกฝั่งของผนังนั้น หันหลังให้ผนังเหมือนเดิม และเดินในครัวได้ทั่ว */ for (const [o] of near) for (let n = 0; o && cells(o).length === 1 && n < 4; n++) {
      const s = BACK[(o.r + n) & 3], c = add([o.x, o.z], s), P: Slide[] = [[o, ...s, n + 2]]; if (side(w, [o.x, o.z], s) !== E.wall || w.bld[idx(...c)] !== this.b.i || this.at(c).length || !this.fits(o, [c], undefined, w.room[idx(...c)])) continue;
      const seen = this.walk(at, P), room = w.room[idx(o.x, o.z)]; let all = true; for (let z = this.b.z; z < this.b.z + this.b.d; z++) for (let x = this.b.x; x < this.b.x + this.b.w; x++) if (w.room[idx(x, z)] === room && !w.block[idx(x, z)] && !seen.has(idx(x, z))) all = false; if (all) return P;
    } return [];
  }
  /** ช่องในอาคารที่เดินถึงจากช่อง at ถ้าเลื่อนของตามแผนแล้ว */
  private walk(at: Cell, P: Slide[]): Set<number> {
    const { w } = this, off = new Set(P.flatMap(([o]) => cells(o).map(c => idx(...c)))), to = new Set(P.flatMap(([o, i, j]) => cells(o, i, j).map(c => idx(...c)))), seen = new Set([idx(...at)]), Q = [at];
    for (let h = 0; h < Q.length; h++) for (const s of STEP) { const c = add(Q[h], s), i = idx(...c); if (seen.has(i) || w.bld[i] !== this.b.i || to.has(i) || (w.block[i] && !off.has(i)) || !pass(side(w, Q[h], s))) continue; seen.add(i); Q.push(c); } return seen;
  }
}

/** เลื่อนของทั้งเมือง คืนจำนวนชิ้นที่เลื่อน ห้องที่เล่นอยู่ (fresh = false) ไม่ยุ่งกับบ้านที่ผู้เล่นใช้หรือแตะของไปแล้ว */
export function tidy(g: Game, fresh: boolean): number {
  const w = g.w, fl = g.base.at(), cell = (q: { x: number; z: number }): number => idx(Math.floor(q.x), Math.floor(q.z)), men = new Set(g.folk.men.map(f => cell(f.p))), mine = new Set<number>(); let n = 0;
  if (!fresh) { for (const p of g.pls.values()) { mine.add(w.bld[cell(p)]); if (p.home) mine.add(w.bld[cell({ x: p.home[0], z: p.home[1] })]); } for (const o of g.added.values()) if (o.t !== NEST && o.t !== SAFE && o.t !== NOTE) mine.add(w.bld[idx(o.x, o.z)]); } mine.delete(0);
  for (const b of w.buildings) {
    if (mine.has(b.i) || (fl && Math.hypot(fl[0] - b.x - b.w / 2, fl[1] - b.z - b.d / 2) < BASE_R + 12)) continue; const doors = doorsOf(w, b), room = new Room(w, b, doors, men);
    for (const at of doors) {
      const L = room.plan(at); if (!L.length || L.some(([o]) => o.id >= 100000 || g.added.has(o.id))) continue; const to = new Set<number>();
      /* ชิ้นไกลสุดก่อน จะได้ไม่ทับกัน */ for (const [o, i, j, t = 0] of L.reverse()) { w.removeObj(o.id); o.x += i; o.z += j; o.r = (o.r + t) & 3; w.addObj(o); g.gone.add(o.id); g.added.set(o.id, o); n++; for (const c of cells(o)) to.add(idx(...c)); }
      /* ซอมบี้ สัตว์ กับของบนพื้นที่โดนทับ ย้ายไปช่องหน้าประตู */ for (const q of [...g.zeds.list, ...g.beasts.list, ...g.items.values()]) if (to.has(cell(q))) { q.x = at[0] + .5; q.z = at[1] + .5; }
    }
  }
  return n;
}
/** บ้านเริ่มต้นของห้องใหม่ไม่มีประตูล็อก จะได้เดินออกได้ทันที */
export function openHome(g: Game): void {
  const w = g.w, b = w.buildings[w.spawn.b - 1]; if (!b) return;
  for (let z = b.z; z <= b.z + b.d; z++) for (let x = b.x; x <= b.x + b.w; x++) for (const e of [(z * MAP + x) * 2, (z * MAP + x) * 2 + 1]) { const k = w.getK(e), s = w.getS(e); if (k === E.door && s & ES.locked && !isSteel(k, s)) g.setEdge(e, k, s & ~ES.locked); }
}
