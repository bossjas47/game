/** จุดเริ่มต้นที่เลือกได้ตอนเปิดห้องใหม่ สูตรเดียวกันทั้งเซิร์ฟเวอร์และหน้าเว็บ ป้ายในแผนที่จึงตรงกันเสมอ */
import { E, ES } from './const';
import { hash } from './rng';
import { idx, type World } from './world';

export const STARTS: { n: string; d: string }[] = [
  { n: 'ตัวอำเภอ', d: 'ร้านค้าและตู้ของเยอะ ซอมบี้ก็เยอะตาม' },
  { n: 'หมู่บ้าน', d: 'บ้านดงใต้ ลานกว้างริมทุ่งนา ห่างร้านค้า' },
  { n: 'ริมแม่น้ำ', d: 'บ้านชาวประมงใกล้ท่าเรือ มีเรือและปลา ระวังน้ำหลาก' },
  { n: 'ป่าเขา', d: 'หน่วยพิทักษ์ป่า ไม้เยอะ เงียบ ของกินหายาก' },
  { n: 'ชานเมือง', d: 'บ้านจัดสรรริมตัวจังหวัด ห้างกับโรงพยาบาลใหญ่อยู่ใกล้ แต่ในเมืองซอมบี้แน่นมาก' },
  { n: 'ริมทะเล', d: 'บ้านชาวประมงปากน้ำ มีตลาดปลากับเรือ แล่นไปสามเกาะได้ ไกลจากตัวอำเภอ' },
];
/** ย้ายจุดเริ่มของเมืองนี้ k = ลำดับใน STARTS เรียกซ้ำได้ผลเดิม */
export function startAt(w: World, k: number, seed: number): void {
  if (!STARTS[k] || !k) return; const port = w.places.find(p => p.k === 'port'), vil = w.places.find(p => p.k === 'village');
  /* สี่จุดแรกเลือกจากแผ่นเดิมเท่านั้น บ้านแบบเดียวกันในผืนที่เปิดทีหลังต้องไม่ทำให้จุดเริ่มของห้องเดิมย้าย */
  const L = (k > 3 ? w.buildings : w.buildings.slice(0, w.lands[0]?.b)).filter(b => { const x = b.x + b.w / 2, z = b.z + b.d / 2; return k === 1 ? /^farm/.test(b.kind) && !!vil && Math.hypot(x - vil.x, z - vil.z) < 110 : k === 2 ? b.kind === 'fisher' && !!port && x > port.x : k === 4 ? /^house\d/.test(b.kind) && x > 520 && x < 580 && z > 100 && z < 346 : k === 5 ? b.kind === 'fisher' && x > 392 && x < 480 && z > 668 && z < 756 : b.kind === 'ranger'; }); if (!L.length) return;
  const b = L[hash(seed ^ Math.imul(k, 7919)) % L.length], cx = b.x + b.w / 2, cz = b.z + b.d / 2; let at: [number, number] | null = null, bd = 1e9;
  for (let z = b.z; z < b.z + b.d; z++) for (let x = b.x; x < b.x + b.w; x++) { const i = idx(x, z), d = (x + .5 - cx) ** 2 + (z + .5 - cz) ** 2; if (w.bld[i] === b.i && !w.block[i] && !w.at[i]?.length && d < bd) { bd = d; at = [x + .5, z + .5]; } }
  if (!at) return; /* บ้านตัวเองไม่มีประตูล็อก จะได้ไม่ติดอยู่ในบ้านตั้งแต่เริ่ม */ for (let z = b.z; z <= b.z + b.d; z++) for (let x = b.x; x <= b.x + b.w; x++) { const i = idx(x, z); if (w.kN[i] === E.door) w.sN[i] &= ~ES.locked; if (w.kW[i] === E.door) w.sW[i] &= ~ES.locked; }
  w.spawn = { x: at[0], z: at[1], b: b.i }; const l = w.places.find(p => p.k === 'home'); if (l) [l.x, l.z] = at;
}
