/** ลายนิ้วมือของแผ่นเดิม 512×512 (หรือกรอบอื่นที่บอกมา) รวมสิ่งที่ผู้เล่นสร้าง ใช้ตรวจว่าห้องเดิมบนแผนที่ 1024×1024 เหมือนที่โค้ดเก่าเห็นทุกช่อง
 *  S = ความกว้างแผนที่ของโค้ดที่เรียก (512 หรือ 1024) ห้ามอ้างถึงค่าคงที่ของเกมในไฟล์นี้ */
interface Thing { id: number; t: number; x: number; z: number; r: number; v: number }
interface Land {
  floor: ArrayLike<number>; kN: ArrayLike<number>; kW: ArrayLike<number>; sN: ArrayLike<number>; sW: ArrayLike<number>; bld: ArrayLike<number>; room: ArrayLike<number>; roof: ArrayLike<number>; objs: Map<number, Thing>;
  under: Map<number, number>; paint: Map<number, number>; tints: Map<number, number[]>; notes: Map<number, string>;
}
/** skip = วัตถุที่ตั้งใจให้ต่างได้ hole = ช่องพื้นที่ตั้งใจให้ต่างได้ */
export function landPrint(w: Land, S: number, skip: (o: Thing) => boolean = () => false, hole: (x: number, z: number) => boolean = () => false, box: readonly [number, number, number, number] = [0, 0, 512, 512], ids = (id: number): boolean => id < 30000 || id >= 100000): string {
  let a = 2166136261, b = 5381; const add = (v: number): void => { a = Math.imul(a ^ v, 16777619); b = (Math.imul(b, 33) + v) | 0; }, str = (s: string): void => { for (let i = 0; i < s.length; i++) add(s.charCodeAt(i)); }, at = (i: number): string => `${i % S},${Math.floor(i / S)}`;
  for (const g of [w.floor, w.kN, w.kW, w.sN, w.sW, w.bld, w.room, w.roof]) for (let z = box[1]; z < box[3]; z++) for (let x = box[0]; x < box[2]; x++) add(g === w.floor && hole(x, z) ? 0 : g[z * S + x]);
  for (const o of [...w.objs.values()].sort((p, r) => p.id - r.id)) if (ids(o.id) && !skip(o)) str([o.id, o.t, o.x, o.z, o.r, o.v].join());
  str([...w.under].map(([i, f]) => at(i) + ':' + (hole(i % S, Math.floor(i / S)) ? 0 : f)).sort().join()); str([...w.paint].map(([e, c]) => `${at(e >> 1)},${e & 1}:${c}`).sort().join()); str([...w.tints].filter(q => q[1][0] || q[1][1]).map(q => q.join()).sort().join()); str([...w.notes].map(q => q.join()).sort().join());
  return (a >>> 0).toString(36) + '-' + (b >>> 0).toString(36);
}
