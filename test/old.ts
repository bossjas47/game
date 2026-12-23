/** ลายนิ้วมือของตัวเมืองเดิม: ใช้ตรวจว่าเมือง 256×256 ที่ย้ายมาอยู่กลางแผนที่ใหม่ยังเหมือนเดิมทุกช่อง
 *  รับแผนที่ได้ทั้งแบบเก่า (S = 256, o = 0) และแบบใหม่ (S = 512, o = 128) จึงห้ามอ้างถึงค่าคงที่ของเกมในไฟล์นี้ */
interface Thing { id: number; t: number; x: number; z: number; r: number; v: number; loot?: string }
interface Town {
  floor: ArrayLike<number>; kN: ArrayLike<number>; kW: ArrayLike<number>; sN: ArrayLike<number>; sW: ArrayLike<number>; bld: ArrayLike<number>; room: ArrayLike<number>; objs: Map<number, Thing>;
  buildings: { x: number; z: number }[]; lamps: { x: number; z: number }[]; vehs: { x: number; z: number }[]; rooms: { cx: number; cz: number }[]; spawn: { x: number; z: number }; quest: { radio: number; helix: number; heliz: number };
}
export interface Cut { h2: number; v2: number }
/** แนวถนนใหม่ที่ตัดเข้าขอบเมืองเดิม (พิกัดเดิม) มีแต่ในแนวนี้ที่ต่างจากเมืองเดิมได้ */
export const cut = (q: Cut, x: number, z: number): boolean => ((z < 14 || z >= 242) && x >= q.v2 - 1 && x < q.v2 + 7) || (x < 24 && z >= q.h2 + 1 && z < q.h2 + 4);

/** foot = ขนาดของวัตถุชนิดนี้, n = จำนวนอาคาร/ไฟ/รถ/ห้องของเมืองเดิม, has = วัตถุนี้นับด้วยไหม */
export function townPrint(w: Town, S: number, o: number, q: Cut, foot: (t: number, r: number) => [number, number], n: { b: number; l: number; v: number; r: number }, has: (o: Thing) => boolean = () => true): string {
  let a = 2166136261, b = 5381; const add = (v: number): void => { a = Math.imul(a ^ v, 16777619); b = (Math.imul(b, 33) + v) | 0; }, str = (s: string): void => { for (let i = 0; i < s.length; i++) add(s.charCodeAt(i)); };
  for (const g of [w.floor, w.kN, w.kW, w.sN, w.sW, w.bld, w.room]) for (let z = 0; z < 256; z++) for (let x = 0; x < 256; x++) if (!cut(q, x, z)) add(g[(z + o) * S + x + o]);
  for (const k of [...w.objs.values()].sort((p, r) => p.id - r.id)) { if (!has(k)) continue; const [W, D] = foot(k.t, k.r); let hit = false; for (let z = k.z - o; z < k.z - o + D; z++) for (let x = k.x - o; x < k.x - o + W; x++) if (cut(q, x, z)) hit = true; if (!hit) str([k.id, k.t, k.x - o, k.z - o, k.r, k.v, k.loot ?? ''].join()); }
  const at = (l: { x: number; z: number }[], m: number): void => str(JSON.stringify(l.slice(0, m).map(e => ({ ...e, x: +(e.x - o).toFixed(3), z: +(e.z - o).toFixed(3) })))); at(w.buildings, n.b); at(w.lamps, n.l); at(w.vehs, n.v); at([w.spawn], 1);
  str(JSON.stringify(w.rooms.slice(0, n.r).map(e => ({ ...e, cx: +(e.cx - o).toFixed(3), cz: +(e.cz - o).toFixed(3) })))); str([w.quest.radio, w.quest.helix - o, w.quest.heliz - o].join());
  return (a >>> 0).toString(36) + '-' + (b >>> 0).toString(36);
}
