/** ย่านบนหน้าจอ: สีและป้ายของแต่ละย่านบนแผนที่ ทางเข้า รัง จุดพัก ฝูงเร่ร่อน รายการย่าน และที่เกิดใหม่ */
import { DIR_N } from '../../shared/const';
import { TIER_N } from '../../shared/haul';
import type { HerdS } from '../../shared/roam';
import { PART, TURFS, turfAt, turfName, type TurfRow } from '../../shared/turf';
import { ui } from '../icons';
import type { Sim } from '../world';

type Put = (x: number, z: number, k: string, n: string) => void;
/** สีตามสถานะ: ยังมีรัง เผาแล้ว สงบ */
const HUE = ['214,66,48', '226,158,44', '96,184,104'], ICON = ['skull', 'exit', 'shield'];
const open = (r: TurfRow): number => r.g.filter(q => q[2] <= 0).length;
/** สถานะของย่านเป็นข้อความสั้น ๆ */
export function turfSay(r: TurfRow): string {
  const n = open(r); if (r.s > 1) return r.r ? 'สงบแล้ว มีจุดพักทีม' : 'สงบแล้ว ตั้งจุดพักได้'; if (r.b !== undefined) return `รังกำลังไหม้ ${r.b}%`;
  return `${r.s ? 'เผารังแล้ว' : r.n ? 'เจอรังแล้ว ยังไม่ได้เผา' : 'ยังหารังไม่เจอ'} · ${n ? `ต้องปิดทางเข้าอีก ${n} ทาง` : 'ปิดทางเข้าครบแล้ว'}`;
}
/** กรอบสีของแต่ละย่าน วาดใต้ป้ายอื่น */
export function turfPaint(s: Sim, x: CanvasRenderingContext2D, p: (x: number, z: number) => [number, number]): void {
  for (const r of s.turf) { const [x0, z0, x1, z1] = TURFS[r.i].r, [a, b] = p(x0, z0), [c, d] = p(x1, z1); x.fillStyle = `rgba(${HUE[r.s]},${r.s > 1 ? .2 : .13})`; x.fillRect(a, b, c - a, d - b); x.lineWidth = 1.5; x.strokeStyle = `rgba(${HUE[r.s]},.85)`; x.strokeRect(a + 1, b + 1, c - a - 2, d - b - 2); }
  for (const h of s.roam) { const [a, b] = p(h.x, h.z), w = Math.PI / 2 - h.d * Math.PI / 4, X = Math.cos(w), Y = Math.sin(w); x.fillStyle = 'rgba(255,92,70,.95)'; x.beginPath(); x.moveTo(a + X * 44, b + Y * 44); x.lineTo(a + X * 30 - Y * 9, b + Y * 30 + X * 9); x.lineTo(a + X * 30 + Y * 9, b + Y * 30 - X * 9); x.closePath(); x.fill(); }
}
const ago = (h: number): string => (h < .15 ? 'เพิ่งเห็น' : h < 1 ? `เห็นเมื่อ ${Math.round(h * 60)} นาทีก่อน` : `เห็นเมื่อ ${Math.floor(h)} ชม.ก่อน`);
/** ป้ายบนแผนที่ v = ส่วนของโลกที่เห็นอยู่ [x0, z0, x1, z1] k = พิกเซลต่อเมตร คืนที่ของป้ายชื่อย่าน [x, z, ครึ่งความกว้างเป็นพิกเซล, ชื่อ] ไว้ให้ชื่อสถานที่หลบ */
export function turfMarks(s: Sim, L: Put, v: [number, number, number, number], k: number): [number, number, number, string][] {
  const seen = new Set<string>(), used: [number, number, number, string][] = []; for (const r of s.turf) {
    const [x0, z0, x1, z1] = TURFS[r.i].r, a = Math.max(x0, v[0]), b = Math.max(z0, v[1]), c = Math.min(x1, v[2]), d = Math.min(z1, v[3]), w = (c - a) * k, h = (d - b) * k;
    if (w > 118 && h > 70) { const n = turfName(s.w, r.i); L((a + c) / 2, b + 13 / k, 'tfn s' + r.s, `${ui(ICON[r.s])}${n}`); used.push([(a + c) / 2, b + 13 / k, n.length * 4 + 18, n]); } if (k < .8) continue; const dot = k < 2.4;
    for (const [x, z, hp] of r.g) { const q = x + ',' + z; if (seen.has(q)) continue; seen.add(q); L(x, z, 'tfg' + (hp > 0 ? hp > 40 ? ' on' : ' lo' : '') + (dot ? ' sm' : ''), dot ? '' : `${ui(hp > 0 ? 'shield' : 'exit')}${hp > 0 && hp < 100 ? hp + '%' : ''}`); }
    if (r.n && !r.s) L(r.n[0], r.n[1], 'tfg nst', `${ui('skull')}${r.b === undefined ? 'รัง' : `รังไหม้ ${r.b}%`}`); if (r.r) L(r.r[0], r.r[1], 'pl bs', `${ui('flag')}จุดพัก`);
  }
  for (const h of s.roam) { L(h.x, h.z, 'hrd', `${ui('skull')}<span>ฝูงราว ${h.n}<small>${ago(Math.max(0, s.hour - h.t))}</small></span>`); used.push([h.x, h.z, 52, '']); } return used;
}
/** หมวดที่ผู้เล่นกดกางหรือพับเอง */
const folds = new Map<number, boolean>();
export function foldPart(e: HTMLElement): boolean { const d = e.closest('.tfl > summary')?.parentElement as HTMLDetailsElement | null | undefined; if (!d) return false; folds.set(+d.dataset.p!, !d.open); return true; }
/** รายการย่านในแท็บเป้าหมาย: หมวดที่เรายืนอยู่กางไว้ */
export function turfList(s: Sim, way: (s: Sim, x: number, z: number) => string): string {
  const R = s.turf; if (!R.length) return ''; const here = turfAt(s.x, s.z), near = here < 0 ? 0 : TURFS[here].p, H = s.roam.map(h => herdRow(s, h, way)).join('');
  return `<h4>ยึดเมืองคืน สงบแล้ว ${R.filter(r => r.s > 1).length} จาก ${R.length} ย่าน</h4>${H}${PART.map((n, p) => { const L = R.filter(r => TURFS[r.i].p === p); return L.length ? `<details class="tfl" data-p="${p}"${folds.get(p) ?? p === near ? ' open' : ''}><summary>${n}<span>${L.filter(r => r.s > 1).length}/${L.length}</span></summary>${L.map(r => { const [x0, z0, x1, z1] = TURFS[r.i].r, [x, z] = r.n ?? [(x0 + x1) / 2, (z0 + z1) / 2]; return `<button class="dc tf s${r.s}" data-m="${x},${z}">${ui(ICON[r.s])}<span><b>${turfName(s.w, r.i)}</b><small>${turfSay(r)}</small><small>${TIER_N[TURFS[r.i].lv] ? `<i class="g${TURFS[r.i].lv}">${TIER_N[TURFS[r.i].lv]}</i> · ` : ''}${r.i === here ? 'อยู่ที่นี่' : way(s, x, z)}</small></span></button>`; }).join('')}</details>` : ''; }).join('')}`;
}
const herdRow = (s: Sim, h: HerdS, way: (s: Sim, x: number, z: number) => string): string => `<button class="dc tf s0" data-m="${h.x},${h.z}">${ui('skull')}<span><b>ฝูงเร่ร่อนราว ${h.n} ตัว</b><small>${ago(Math.max(0, s.hour - h.t))} กำลังไปทางทิศ${DIR_N[h.d]}</small><small>${way(s, h.x, h.z)}</small></span></button>`;
/** จุดพักที่เลือกเกิดใหม่ได้ [เลขวัตถุ, ชื่อย่าน] */
export const havens = (s: Sim): [number, string][] => s.turf.flatMap(r => (r.r && r.s > 1 ? [[r.r[2], turfName(s.w, r.i)] as [number, string]] : []));
/** ฝูงที่เพิ่งเห็นและอยู่ไม่ไกล ชี้ทิศไว้ที่ขอบจอ */
export function herdWay(s: Sim): [string, string, number, number, string] | null { for (const h of s.roam) if (s.hour - h.t < .3 && Math.hypot(h.x - s.x, h.z - s.z) < 130) return ['gang', 'skull', h.x, h.z, `ฝูง ${h.n} ตัว`]; return null; }
