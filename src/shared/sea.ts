/** ทะเล: น้ำที่ต่อเนื่องไปถึงขอบใต้ของแผนที่ แยกจากคลอง บ่อ และสระ
 *  ใช้ร่วมกันทั้งสีน้ำ เสียงคลื่น ตกปลา และทางเรือ คิดครั้งเดียวต่อแผนที่เมื่อมีคนใช้ */
import { FL, MAP } from './const';
import type { World } from './world';

/** ทะเลเริ่มได้ตั้งแต่แถวนี้ลงไป */
export const SEA_Z = 640;
const N = MAP * (MAP - SEA_Z), memo = new WeakMap<World, Sea>();
export interface Sea { /** ทีละช่องนับจากแถว SEA_Z: 1 น้ำที่ออกทะเลได้ 2 สะพานไม้ที่มีน้ำสองข้าง */ m: Uint8Array; /** แถวที่แม่น้ำพ้นตลิ่ง และกลางปากน้ำ */ mouth: number; mx: number }

export function sea(w: World): Sea {
  const old = memo.get(w); if (old) return old; const { floor, bld, river } = w, m = new Uint8Array(N), o = SEA_Z * MAP, st: number[] = [];
  for (let x = 0; x < MAP; x++) if (floor[o + N - MAP + x] === FL.water) { m[N - MAP + x] = 1; st.push(N - MAP + x); }
  while (st.length) { const i = st.pop()!, x = i % MAP; for (const j of [x ? i - 1 : -1, x < MAP - 1 ? i + 1 : -1, i - MAP, i + MAP]) if (j >= 0 && j < N && !m[j] && floor[o + j] === FL.water) { m[j] = 1; st.push(j); } }
  // สะพานท่าเรือไม่ใช่ฝั่ง น้ำใต้สะพานลึกเท่าข้าง ๆ
  const side = (i: number, d: number): boolean => { for (let k = 1; k <= 5; k++) { const j = i + d * k; if (j < 0 || j >= N) return false; if (m[j] === 1) return true; if (floor[o + j] !== FL.wood) return false; } return false; };
  for (let i = 0; i < N; i++) if (!m[i] && floor[o + i] === FL.wood && !bld[o + i] && ((side(i, 1) && side(i, -1)) || (side(i, MAP) && side(i, -MAP)))) m[i] = 2;
  let mouth = 690; while (mouth < 768 && !(m[(mouth - SEA_Z) * MAP + river.a[mouth] - 3] && m[(mouth - SEA_Z) * MAP + river.a[mouth] + river.w[mouth] + 2])) mouth++;
  const s = { m, mouth, mx: river.a[mouth] + river.w[mouth] / 2 }; memo.set(w, s); return s;
}
/** จุดนี้เป็นน้ำทะเลจริงไหม (แม่น้ำและคลองในป่าชายเลนยังไม่นับจนกว่าจะพ้นปากน้ำ) */
export function atSea(w: World, x: number, z: number): boolean {
  x = Math.floor(x); z = Math.floor(z); if (z < SEA_Z || z >= MAP || x < 0 || x >= MAP || w.floor[z * MAP + x] !== FL.water) return false;
  const s = sea(w); return s.m[(z - SEA_Z) * MAP + x] === 1 && (z >= s.mouth - 6 || x < w.river.a[z] - 60 || x > w.river.a[z] + w.river.w[z] + 3);
}
const by = (w: World, k: string, x: number, z: number, a: number, b: number): boolean => w.places.some(p => p.k === k && Math.abs(p.x - x) < a && Math.abs(p.z - z) < b);
/** น้ำแถวนี้เป็นแบบไหน: ทะเล สระว่ายน้ำ (ตักใช้ได้ แต่ไม่มีปลา) บ่อกุ้ง ว่าง = แม่น้ำหรือคลองตามเดิม */
export const bay = (w: World, x: number, z: number): 'sea' | 'pool' | 'shrimp' | '' => (z < SEA_Z ? '' : atSea(w, x, z) ? 'sea' : by(w, 'pool', x, z, 16, 12) ? 'pool' : by(w, 'shrimp', x, z, 96, 27) ? 'shrimp' : '');
