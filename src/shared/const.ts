export const MAP = 1024;           // ด้านละกี่ช่อง (1 ช่อง = 1 เมตร)
/** แผ่นเดิมก่อนขยาย: ทุกอย่างใน 512×512 ช่องแรกอยู่ที่เดิมและใช้เลขเดิมเสมอ พื้นที่ใหม่ต่อออกไปทางตะวันออกและใต้เท่านั้น */
export const OLD = 512;
/** ตัวเมืองดงร้างกว้างเท่านี้ วางกลางแผ่นเดิม เริ่มที่ช่อง CX ทั้งสองแกน */
export const CORE = 256, CX = (OLD - CORE) / 2;
/** พื้นที่ใหม่ที่ยังสร้างไม่เสร็จ [x0, z0, x1, z1]: เดิน ขับ แล่นเรือ หรือวางของไม่ได้จนกว่าจะเปิด */
export const SHUT: readonly (readonly [number, number, number, number])[] = [[512, 0, 1024, 88], [512, 380, 1024, 1024], [0, 512, 512, 1024]];
/** เปิดแล้วกี่ผืนตามลำดับใน lands.ts (1 ตัวจังหวัด 2 ชายทะเล 3 เขาหินและทุ่ง) เซฟจำเลขนี้ไว้ ห้องเดิมจึงได้ของของผืนที่เปิดเพิ่มทีหลัง */
export const OPEN = 1;
export const shut = (x: number, z: number): boolean => (x >= OLD || z >= OLD) && SHUT.some(q => x >= q[0] && z >= q[1] && x < q[2] && z < q[3]);
/** เลขแทนอาคารของช่องที่อยู่ใต้หลังคาที่ผู้เล่นมุงเอง */
export const OWN = 65535;
export const CHUNK = 32;
export const MAX_PLAYERS = 7;
export const TICK_MS = 50;
export const SNAP_EVERY = 2;       // ส่งตำแหน่งทุกกี่ tick (10 ครั้ง/วินาที)
export const WALL_H = 2.7;
export const PLAYER_R = 0.27;
export const ZOMBIE_R = 0.27;
export const VIEW_R = 46;          // ระยะที่เซิร์ฟเวอร์ส่งซอมบี้ให้ผู้เล่นเห็น

export const SPEED = { sneak: 1.15, walk: 2.35, run: 4.5, aim: 1.5, crawl: 0.55 };

/** ชนิดพื้น */
export const FL = {
  grass: 0, dirt: 1, asphalt: 2, concrete: 3, sidewalk: 4, tile: 5, wood: 6, water: 7,
  paddy: 8, marble: 9, gravel: 10, cement: 11,
  sand: 12, mud: 13, salt: 14, rock: 15,
} as const;
/** ความสูงของพื้นแต่ละชนิด */
export const FLOOR_Y = [0, 0, 0, 0, 0.1, 0.12, 0.12, -0.55, -0.12, 0.12, 0, 0.12, 0, -0.06, -0.04, 0];

/** ชนิดขอบช่อง (กำแพง ประตู หน้าต่าง รั้ว) */
export const E = {
  none: 0, wall: 1, window: 2, door: 3, opening: 4, lowfence: 5, blockwall: 6, shutter: 7,
  gate: 8, glass: 9, rail: 10, pwall: 11, mesh: 12, pdoor: 13,
  pwin: 14,
} as const;
/** หน้าต่าง ทั้งของเมืองและที่ผู้เล่นสร้างเอง */
export const isWin = (k: number): boolean => k === 2 || k === 14;
/** บิตสถานะของขอบ: เปิด/แตก/ล็อก + จำนวนไม้ที่ตอกกั้น (3 บิต) + ชั้นแผ่นเหล็ก (2 บิต) */
export const ES = { open: 1, broken: 2, locked: 4, plankShift: 3, plankMask: 7 << 3, metalShift: 6, metalMask: 3 << 6 } as const;
export const planksOf = (s: number): number => (s & ES.plankMask) >> ES.plankShift;
export const metalOf = (s: number): number => (s & ES.metalMask) >> ES.metalShift;
/** ค่าแผ่นเหล็กที่ผู้เล่นเสริมเองไม่ได้ = ประตูบานนี้เป็นประตูเหล็กทั้งบาน */
export const STEEL = 3;
export const isSteel = (k: number, s: number): boolean => k === E.door && metalOf(s) === STEEL;

export const TAU = Math.PI * 2;
export const clamp = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const angDiff = (a: number, b: number): number => {
  let d = (b - a) % TAU;
  if (d > Math.PI) d -= TAU; else if (d < -Math.PI) d += TAU;
  return d;
};
export const dist2 = (ax: number, az: number, bx: number, bz: number): number => (ax - bx) ** 2 + (az - bz) ** 2;
/** มุมทิศทาง: 0 = หันไปทาง +z (ใต้), เพิ่มขึ้นทวนเข็มเมื่อมองจากด้านบน ตรงกับ rotation.y ของ three.js */
export const dirX = (a: number): number => Math.sin(a);
export const dirZ = (a: number): number => Math.cos(a);
export const angTo = (dx: number, dz: number): number => Math.atan2(dx, dz);
/** ชื่อทิศทีละ 45 องศา เริ่มจากมุม 0 = ใต้ */
export const DIR_N = ['ใต้', 'ตะวันออกเฉียงใต้', 'ตะวันออก', 'ตะวันออกเฉียงเหนือ', 'เหนือ', 'ตะวันตกเฉียงเหนือ', 'ตะวันตก', 'ตะวันตกเฉียงใต้'];
/** รัศมีรอบธงที่นับเป็นเขตฐาน */
export const BASE_R = 16;
/** ความสูงของพื้นบนหอคอย */
export const TOWER_H = 3;
/** สปอตไลต์: ส่องไกลกี่เมตร และครึ่งมุมของลำแสง */
export const SPOT_R = 20, SPOT_HALF = .4;

/** ท่าทางของผู้เล่น (หมายเลขที่ส่งผ่านเครือข่าย 0–63) */
export const ACT = {
  none: 0, swing: 1, swing2: 2, stab: 3, shove: 4, stomp: 5, throw: 6, shoot: 7, reload: 8, search: 9, craft: 10, eat: 11, drink: 12, heal: 13, climb: 14, hit: 15, punch: 16, dig: 17, fish: 18, revive: 19, saw: 20, puke: 21, cough: 22,
  wai: 30, wave: 31, point: 32, dance: 33, sit: 34, clap: 35, ram: 36, muay: 37,
} as const;
/** ท่า 30–37 + HOLD = ทำค้างไว้จนกว่าจะขยับ (ใช้ตอนถ่ายรูป) */
export const HOLD = 10;
