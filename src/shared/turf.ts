/** ย่านของเมือง: กรอบของแต่ละย่าน รังซอมบี้ ทางที่พวกมันเดินเข้ามา ด่านกั้นถนน และจุดพักของทีม ใช้ร่วมกันทั้งเซิร์ฟเวอร์และหน้าจอ
 *  เผารังแล้วตั้งด่านครบทุกทาง ย่านนั้นจะสงบ ไม่มีซอมบี้กลับเข้ามา และตั้งจุดพักได้ */
import { E, FL, OPEN } from './const';
import { OBJS } from './defs';
import { needsMet } from './inv';
import { hasTool } from './items';
import { mul } from './perks';
import { levelOf } from './recipes';
import type { Actor, Op, State } from './state';
import { idx, inMap, type Obj, type World } from './world';

type Rect = readonly [x0: number, z0: number, x1: number, z1: number];
export interface TurfDef { /** ชื่อ ว่าง = ตั้งตามสถานที่สำคัญที่สุดในกรอบ */ n: string; /** หมวดในรายการ ลำดับใน PART */ p: number; /** อยู่ผืนไหนของแผ่นดินใหม่ −1 = แผ่นเดิม */ l: number; /** รังแน่นแค่ไหน 1–3 */ lv: number; r: Rect; /** ไม่มีถนนลาดยาง นับทางลูกรังกับทางดินด้วย */ soft?: 1 }
export const PART = ['ในอำเภอ', 'รอบอำเภอ', 'ตัวจังหวัด', 'ชายทะเลและเกาะ', 'เขาหินและทุ่ง'];
/** ลำดับคือเลขของย่านในเซฟ ห้ามแทรกหรือสลับ ของใหม่ต่อท้ายเท่านั้น ขอบย่านวางระหว่างถนน ถนนจึงตัดขอบตรง ๆ */
export const TURFS: readonly TurfDef[] = [
  { n: '', p: 0, l: -1, lv: 1, r: [136, 132, 246, 234] }, { n: '', p: 0, l: -1, lv: 1, r: [246, 132, 376, 234] },
  { n: '', p: 0, l: -1, lv: 1, r: [136, 234, 246, 372] }, { n: '', p: 0, l: -1, lv: 1, r: [246, 234, 376, 372] },
  { n: 'บ้านดงใต้', p: 1, l: -1, lv: 1, r: [150, 396, 346, 480] }, { n: 'ท่าเรือดงใต้', p: 1, l: -1, lv: 2, r: [366, 396, 462, 506] },
  { n: 'ค่ายทหารดงร้าง', p: 1, l: -1, lv: 3, r: [394, 12, 506, 150] }, { n: 'โรงงานอาหารสัตว์', p: 1, l: -1, lv: 2, r: [288, 20, 390, 128] },
  // ── ตัวจังหวัด ──
  { n: 'ชานเมืองตะวันตก', p: 2, l: 0, lv: 1, r: [516, 96, 582, 350] }, { n: 'ย่านห้าง', p: 2, l: 0, lv: 3, r: [619, 160, 728, 262] },
  { n: 'ย่านศาลากลาง', p: 2, l: 0, lv: 2, r: [673, 90, 785, 160] }, { n: 'โรงพยาบาลจังหวัด', p: 2, l: 0, lv: 3, r: [785, 90, 905, 160] },
  { n: 'ตลาดกลางเมือง', p: 2, l: 0, lv: 2, r: [728, 160, 840, 262] }, { n: 'ย่านสถานีขนส่ง', p: 2, l: 0, lv: 2, r: [840, 160, 960, 310] },
  { n: 'ย่านโรงพักใหญ่', p: 2, l: 0, lv: 3, r: [728, 262, 840, 310] }, { n: 'ย่านวัดหลวง', p: 2, l: 0, lv: 2, r: [619, 262, 728, 344] },
  { n: 'ย่านสถานีรถไฟ', p: 2, l: 0, lv: 2, r: [728, 310, 960, 378] }, { n: 'เขตโรงงาน', p: 2, l: 0, lv: 2, r: [960, 96, 1020, 336] },
  // ── ชายทะเลและเกาะ ──
  { n: 'บ้านท่าดง', p: 3, l: 1, lv: 1, r: [410, 518, 498, 640] }, { n: 'บ้านปากน้ำ', p: 3, l: 1, lv: 2, r: [384, 668, 482, 762] },
  { n: 'รีสอร์ตริมเล', p: 3, l: 1, lv: 2, r: [550, 640, 704, 744] }, { n: 'โรงงานปลากระป๋อง', p: 3, l: 1, lv: 3, r: [770, 640, 872, 770] },
  { n: 'บ้านนาเกลือ', p: 3, l: 1, lv: 1, r: [114, 520, 228, 580] }, { n: 'เกาะดง', p: 3, l: 1, lv: 1, r: [160, 836, 340, 944] },
  { n: 'เกาะประภาคาร', p: 3, l: 1, lv: 2, r: [516, 872, 604, 938] }, { n: 'เกาะร้าง', p: 3, l: 1, lv: 3, r: [770, 846, 902, 932] },
  // ── เขาหินและทุ่ง ──
  { n: 'บ้านหนองปรือ', p: 4, l: 2, lv: 1, r: [516, 400, 658, 500] }, { n: 'บ้านทุ่งใหม่', p: 4, l: 2, lv: 1, r: [516, 522, 686, 630] },
  { n: 'ย่านโรงงานทุ่งใหม่', p: 4, l: 2, lv: 2, r: [690, 384, 800, 639] }, { n: 'สนามบินดงร้าง', p: 4, l: 2, lv: 3, r: [800, 445, 1012, 558] },
  { n: 'เหมืองหินเขาผา', p: 4, l: 2, lv: 3, r: [826, 8, 966, 83], soft: 1 },
];
/** ชื่อย่านในตัวอำเภอ: สถานที่ที่คนรู้จักที่สุดก่อน */
const KNOWN: [string, string][] = [['market', 'ตลาดสด'], ['clinic', 'โรงพยาบาล'], ['school', 'โรงเรียน'], ['office', 'ที่ว่าการ'], ['police', 'โรงพัก'], ['temple', 'วัด'], ['mart', '24 มาร์ท'], ['hardware', 'ร้านวัสดุ'], ['workshop', 'อู่ลุงดำ'], ['warehouse', 'โรงสี'], ['gas', 'ปั๊มน้ำมัน']];
const inR = (r: Rect, x: number, z: number): boolean => x >= r[0] && z >= r[1] && x < r[2] && z < r[3];
export function turfName(w: World, i: number): string {
  const t = TURFS[i]; if (t.n) return t.n; for (const [k, n] of KNOWN) if (w.places.some(p => p.k === k && inR(t.r, p.x, p.z))) return 'ย่าน' + (n[0] < 'ก' ? ' ' : '') + n; return 'ย่านตะวัน' + (t.r[0] < 200 ? 'ตก' : 'ออก');
}
/** ย่านนี้อยู่ในผืนที่เปิดให้เข้าแล้ว */
export const openTurf = (i: number): boolean => !!TURFS[i] && TURFS[i].l < OPEN;
/** จุดนี้อยู่ย่านไหน −1 = ไม่อยู่ในย่านใด */
export function turfAt(x: number, z: number): number { for (let i = 0; i < TURFS.length; i++) if (inR(TURFS[i].r, x, z)) return openTurf(i) ? i : -1; return -1; }

/** สิ่งที่ทุกคนในห้องรู้เกี่ยวกับย่านหนึ่ง */
export interface TurfRow {
  i: number; /** 0 ยังมีรัง 1 เผารังแล้ว 2 สงบ */ s: number;
  /** ทางเข้า: จุดกึ่งกลาง และสภาพด่าน 0 = ยังไม่ปิด */ g: [x: number, z: number, hp: number][];
  /** ตำแหน่งรัง เมื่อหาเจอแล้ว */ n?: [number, number]; /** รังไหม้ไปแล้วกี่ % */ b?: number; /** จุดพักของทีม: ตำแหน่งและเลขวัตถุ */ r?: [number, number, number];
}
export const ownTurf = (rows: readonly TurfRow[] | undefined, x: number, z: number): TurfRow | undefined => { const i = turfAt(x, z); return i < 0 ? undefined : rows?.find(r => r.i === i); };

// ───────── ทางเข้า ─────────
/** แนวด่าน: ช่องแรก ยาว n ช่อง v = 1 เมื่อแนวด่านทอดเหนือ–ใต้ (ถนนวิ่งออกตก) */
export interface Line { x: number; z: number; n: number; v: 0 | 1 }
const APART = 44, MOST = 3;
const pass = (w: World, x: number, z: number): boolean => { if (!inMap(x, z)) return false; const i = idx(x, z); return !w.block[i] && w.floor[i] !== FL.water; };
/** ทางที่พวกมันใช้เดินเข้าย่าน: ถนนลาดยางที่ตัดขอบ กว้างก่อน ห่างกันพอสมควร ไม่เกินสามทาง ย่านที่ไม่มีถนนตัดใช้ทางเดินที่สั้นที่สุดออกไปนอกย่าน */
export function gatesOf(w: World, r: Rect, soft?: 1): Line[] {
  const [x0, z0, x1, z1] = r, all: Line[] = [], tar = (x: number, z: number): boolean => { if (!inMap(x, z)) return false; const i = idx(x, z), f = w.floor[i]; return f === FL.asphalt || (!!soft && !w.block[i] && (f === FL.gravel || f === FL.dirt)); };
  const scan = (v: 0 | 1, at: number, a: number, b: number): void => { let run = 0; for (let i = a; i <= b; i++) { const on = i < b && (v ? tar(at, i) : tar(i, at)); if (on) { run++; continue; } if (run >= 4 && run <= 10) { const s = i - run, m = s + (run >> 1); if ([-4, -2, 2, 4].every(k => (v ? tar(at + k, m) : tar(m, at + k)))) all.push(v ? { x: at, z: s, n: run, v } : { x: s, z: at, n: run, v }); } run = 0; } };
  scan(0, z0, x0, x1); scan(0, z1, x0, x1); scan(1, x0, z0, z1); scan(1, x1, z0, z1); const mid = (l: Line): [number, number] => [l.x + (l.v ? .5 : l.n / 2), l.z + (l.v ? l.n / 2 : .5)], out: Line[] = [];
  for (const l of all.sort((a, b) => b.n - a.n)) { if (out.length >= MOST) break; const [a, b] = mid(l); if (out.every(o => { const [c, d] = mid(o); return Math.hypot(a - c, b - d) >= APART; })) out.push(l); }
  if (out.length) return out; const e = exit(w, r); return e ? [e] : [];
}
/** ไม่มีถนนตัดขอบ: เดินจากกลางย่านออกไปทางไหนใกล้สุด ตั้งด่านตรงนั้น */
function exit(w: World, r: Rect): Line | null {
  const [x0, z0, x1, z1] = r, W = x1 - x0, D = z1 - z0, seen = new Uint8Array(W * D), Q: number[] = []; for (let k = 0; k < 40 && !Q.length; k++) { const x = x0 + (W >> 1) + (k % 7 - 3) * 3, z = z0 + (D >> 1) + ((k / 7) | 0) * 4 - 10; if (inR(r, x, z) && pass(w, x, z) && !w.bld[idx(x, z)]) Q.push((z - z0) * W + x - x0); }
  if (!Q.length) return null; seen[Q[0]] = 1; const hard = (k: number): boolean => k !== 0 && k !== E.opening && k !== E.gate && k !== E.door && k !== E.pdoor;
  for (let q = 0; q < Q.length; q++) {
    const c = Q[q], x = x0 + c % W, z = z0 + ((c / W) | 0), v = x === x0 || x === x1 - 1, h = z === z0 || z === z1 - 1;
    if (v || h) { const P = (k: number): boolean => pass(w, v ? x : x + k, v ? z + k : z); let a = 0, b = 0; while (b - a < 4) { const n = b - a; if (P(b + 1)) b++; if (b - a < 4 && P(a - 1)) a--; if (b - a === n) break; } return v ? { x, z: z + a, n: b - a + 1, v: 1 } : { x: x + a, z, n: b - a + 1, v: 0 }; }
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Z = z + b, j = (Z - z0) * W + X - x0; if (seen[j] || !pass(w, X, Z)) continue; const e = a > 0 ? w.kW[idx(X, Z)] : a < 0 ? w.kW[idx(x, z)] : b > 0 ? w.kN[idx(X, Z)] : w.kN[idx(x, z)]; if (hard(e)) continue; seen[j] = 1; Q.push(j); }
  }
  return null;
}
/** ช่องของด่าน: ริมถนนข้างละช่อง (ถนนกว้างข้างละสอง) เป็นแผงทึบ ตรงกลางเป็นตะแกรงลึกสองช่องที่คนกับรถข้ามได้ [x, z, ชนิด 0 แผง 1 ตะแกรง] */
export function gateCells(l: Line): [number, number, 0 | 1][] {
  const out: [number, number, 0 | 1][] = [], solid = l.n >= 7 ? 2 : l.n >= 5 ? 1 : 0; for (let k = -1; k <= l.n; k++) { const wall = k < solid || k >= l.n - solid; for (let d = 0; d < (wall ? 1 : 2); d++) out.push([l.v ? l.x + d : l.x + k, l.v ? l.z + k : l.z + d, wall ? 0 : 1]); } return out;
}

// ───────── สิ่งที่ทำได้ ─────────
export const GATE_NEED: [string, number][] = [['plank', 3], ['scrap', 2], ['nails', 6]], GATE_MEND: [string, number][] = [['scrap', 1], ['nails', 2]];
/** น้ำมันกี่ลิตรถึงจะเผารังได้ */
export const BURN_GAS = 3;
const O = (op: string, n: string, t = 0, ok = true, why = '', snd = 0): Op => ({ op, n, t, ok, why, snd });
/** ปุ่มของรัง เสาทางเข้า และจุดพัก คืน true ถ้าเป็นของพวกนี้ */
export function turfOps(s: State, me: Actor, o: Obj, r: Op[]): boolean {
  const id = OBJS[o.t].id, st = s.os.get(o.id), free = s.opt.free, build = 1 + levelOf(me.xp.build ?? 0) * .09, ham = free || !!hasTool(me.inv, 'hammer');
  if (id === 'nest') { if (st?.nest !== undefined) r.push(O('nestb', `รังกำลังไหม้ ${st.nest}%`, 0, false, 'ยันไว้จนกว่าจะไหม้หมด')); else { const gas = needsMet(me.inv, [['gascan', BURN_GAS]]); r.push(O('nestf', 'ราดน้ำมันแล้วเผารัง', 3, gas && !!hasTool(me.inv, 'fire'), gas ? 'ต้องมีไฟแช็ก' : `ต้องมีน้ำมันอย่างน้อย ${BURN_GAS} ลิตร`)); } return true; }
  if (id === 'gpost') {
    const hp = st?.gate ?? 0; if (!hp) r.push(O('gate', 'ตั้งด่านปิดทางเข้า', 8 / build / mul(me, 'hands', 1.5), ham && (free || needsMet(me.inv, GATE_NEED)), ham ? 'ต้องมีไม้กระดาน 3 เศษเหล็ก 2 ตะปู 6' : 'ต้องมีค้อน', 13));
    else if (hp < 100) r.push(O('gmend', `ซ่อมด่าน (${hp}%)`, 4 / build / mul(me, 'hands', 1.5), ham && (free || needsMet(me.inv, GATE_MEND)), ham ? 'ต้องมีเศษเหล็ก 1 ตะปู 2' : 'ต้องมีค้อน', 12));
    if (hp) r.push(O('gundo', 'รื้อด่าน', 3)); return true;
  }
  if (id === 'gblk' || id === 'ggrid') return true;
  if (id === 'restpt') { r.push(O('sleep', 'นอนพัก'), O('dis', 'เก็บจุดพัก', 3)); return true; }
  return false;
}
/** ตั้งจุดพักตรงนี้ได้ไหม ('' = ได้) */
export function restWhy(s: State, x: number, z: number): string {
  if (!s.opt.turf) return ''; const t = ownTurf(s.turf, x, z); if (!t) return 'ต้องตั้งในย่านที่ยึดคืนแล้ว'; return t.s < 2 ? 'ย่านนี้ยังไม่สงบ เผารังและปิดทางเข้าก่อน' : t.r ? 'ย่านนี้มีจุดพักอยู่แล้ว' : '';
}
