/** นิยามไอเท็มทั้งหมด — ลำดับในอาร์เรย์คือหมายเลขชนิดที่ใช้ส่งผ่านเครือข่าย (เพิ่มของใหม่ให้ต่อท้าย) */
import { FARM_ITEMS, FARM_LOOT } from './farmdata';
import { PACKS } from './packs';
export type Cat = 'weapon' | 'gun' | 'ammo' | 'food' | 'drink' | 'med' | 'tool' | 'mat' | 'wear' | 'seed' | 'quest';

export interface Melee {
  dmg: number; range: number; arc: number; time: number; stam: number;
  /** โอกาสล้ม, โอกาสคริติคอล, ฟันโดนได้กี่ตัว */
  kd: number; crit: number; multi: number; cond: number;
  kind: 'blunt' | 'blade' | 'stab'; two?: boolean;
}
export interface Gun {
  dmg: number; range: number; spread: number; time: number; mag: number; ammo: string;
  pellets?: number; noise: number; reload: number; two?: boolean; pierce?: number; /** ไม่ใช้ดินปืน: ไม่มีเขม่า ไม่ขัดลำ ไม่มีแรงถีบ และเก็บลูกคืนได้ */ bow?: boolean;
}
export interface Eat {
  h?: number; t?: number; rest?: number; stam?: number; panic?: number; sick?: number; hp?: number;
  time?: number; leaves?: string;
}
export interface Med {
  /** bandage: ปิดแผลห้ามเลือด, clean: ฆ่าเชื้อ, kit: ทั้งสองอย่าง, splint: ดามกระดูก, stitch: เย็บแผลลึก, pill: กินแล้วมีผลกับร่างกาย, iv: ให้ทางเส้นเลือด */
  kind: 'bandage' | 'clean' | 'kit' | 'pill' | 'serum' | 'splint' | 'stitch' | 'iv'; q: number; pain?: number; cureSick?: number;
  /** แก้ท้องเสีย แก้หวัด เพิ่มน้ำ เพิ่มเลือด และน้ำที่ต้องใช้ละลาย (อึก) */ gut?: number; flu?: number; th?: number; blood?: number; water?: number;
}
export interface ItemDef {
  id: string; n: string; w: number; cat: Cat; m: (string | number)[]; d?: string;
  /** ซ้อนกันได้กี่ชิ้น */
  st?: number;
  /** จำนวนครั้ง/หน่วยที่ใช้ได้ (ขวดน้ำ ไฟแช็ก แกลลอน ฯลฯ) */
  uses?: number; unit?: string;
  spoil?: number; raw?: boolean;
  eat?: Eat; melee?: Melee; gun?: Gun; med?: Med;
  tool?: string[]; bag?: number; armor?: { slot: 'head' | 'body'; def: number; bite: number }; /** ใส่แล้วอุ่นขึ้นกี่องศา และกันฝนได้กี่ส่วน */ warm?: number; dry?: number;
  light?: { r: number; cone: boolean }; throws?: 'fire' | 'noise' | 'stone' | 'blast';
  /** หาได้มาแล้วมีกี่หน่วย ไม่ใส่ = เต็ม */ c0?: number; /** ใส่แล้วลอยน้ำได้ */ swim?: boolean; /** ใส่แล้วเห็นในที่มืด */ nv?: boolean; /** ทาเลือดซอมบี้กลบกลิ่นคนได้ */ smell?: boolean;
  seed?: string; place?: string;
  /** ราคากลางเป็นบาท ไม่ใส่ = คิดจากหมวดและน้ำหนัก */ val?: number;
}

const L: ItemDef[] = [];
const I = (id: string, n: string, w: number, cat: Cat, m: (string | number)[], x: Partial<ItemDef> = {}): void => {
  L.push({ id, n, w, cat, m, ...x });
};
const mel = (dmg: number, range: number, arc: number, time: number, stam: number, kd: number, crit: number, multi: number, cond: number, kind: Melee['kind'], two = false): Melee =>
  ({ dmg, range, arc, time, stam, kd, crit, multi, cond, kind, two });

// ───────────── อาวุธระยะประชิด ─────────────
I('fist', 'มือเปล่า', 0, 'weapon', ['none'], { melee: mel(9, 1.15, 0.9, 0.5, 5, 0.12, 0.02, 1, 0, 'blunt') });
I('stick', 'ไม้หน้าสาม', 2, 'weapon', ['beam', 0xb98a54], { melee: mel(34, 1.55, 1.3, 0.78, 8, 0.4, 0.06, 2, 38, 'blunt', true), d: 'ของคู่บ้านคู่เมือง' });
I('nailbat', 'ไม้หน้าสามตอกตะปู', 2.2, 'weapon', ['nailbat', 0xa87a48], { melee: mel(50, 1.55, 1.3, 0.82, 9, 0.42, 0.14, 2, 32, 'blunt', true) });
I('bat', 'ไม้เบสบอล', 1.6, 'weapon', ['bat', 0xc9934f], { melee: mel(40, 1.6, 1.35, 0.7, 7.5, 0.5, 0.08, 3, 70, 'blunt', true) });
I('pestle', 'สากกะเบือ', 1.2, 'weapon', ['pestle', 0x8a5a33], { melee: mel(28, 1.2, 1.0, 0.55, 5, 0.35, 0.08, 1, 60, 'blunt'), d: 'ตำส้มตำก็ได้ ตำหัวซอมบี้ก็ดี' });
I('pan', 'กระทะเหล็ก', 1.5, 'weapon', ['pan', 0x33363b], { melee: mel(27, 1.25, 1.1, 0.62, 6, 0.55, 0.05, 1, 80, 'blunt'), tool: ['cook'] });
I('knife', 'มีดทำครัว', 0.3, 'weapon', ['knife', 0xd6dbe0, 0x2b2b2e], { melee: mel(25, 1.1, 0.7, 0.45, 4, 0.08, 0.24, 1, 26, 'stab'), tool: ['knife'] });
I('cleaver', 'มีดปังตอ', 0.8, 'weapon', ['cleaver', 0xc4cace, 0x6b4526], { melee: mel(40, 1.15, 0.9, 0.55, 5.5, 0.15, 0.18, 1, 45, 'blade'), tool: ['knife'] });
I('machete', 'มีดพร้า', 1.1, 'weapon', ['machete', 0xaab2b8, 0x5a3b20], { melee: mel(58, 1.45, 1.2, 0.66, 7, 0.2, 0.2, 2, 65, 'blade'), tool: ['knife', 'chop'] });
I('sickle', 'เคียวเกี่ยวข้าว', 0.6, 'weapon', ['sickle', 0xb6bdc2, 0x7a5230], { melee: mel(36, 1.2, 1.1, 0.55, 5, 0.1, 0.2, 1, 40, 'blade'), tool: ['knife', 'harvest'] });
I('axe', 'ขวาน', 2.4, 'weapon', ['axe', 0x9aa1a8, 0x8a5c33], { melee: mel(76, 1.5, 1.1, 0.95, 11, 0.4, 0.2, 2, 60, 'blade', true), tool: ['chop'] });
I('hoe', 'จอบ', 2.2, 'weapon', ['hoe', 0x6d7278, 0xa87a48], { melee: mel(48, 1.75, 1.1, 0.98, 10, 0.45, 0.1, 2, 55, 'blade', true), tool: ['dig'] });
I('shovel', 'พลั่ว', 2.3, 'weapon', ['shovel', 0x5c6a74, 0xa87a48], { melee: mel(44, 1.75, 1.25, 0.92, 9.5, 0.5, 0.06, 2, 70, 'blunt', true), tool: ['dig'] });
I('hammer', 'ค้อน', 0.9, 'weapon', ['hammer', 0x767c82, 0xb37b43], { melee: mel(32, 1.15, 0.9, 0.55, 5.5, 0.25, 0.12, 1, 70, 'blunt'), tool: ['hammer'] });
I('crowbar', 'ชะแลง', 1.7, 'weapon', ['crowbar', 0xa03328], { melee: mel(42, 1.4, 1.1, 0.7, 7, 0.4, 0.1, 2, 140, 'blunt'), tool: ['pry'] });
I('wrench', 'ประแจ', 1.1, 'weapon', ['wrench', 0x8d959c], { melee: mel(33, 1.2, 0.95, 0.58, 5.5, 0.35, 0.08, 1, 110, 'blunt'), tool: ['wrench'] });
I('spear', 'หอกไม้ไผ่', 1.4, 'weapon', ['spear', 0xb9b25a, 0xc8ced2], { melee: mel(46, 2.35, 0.55, 0.75, 7, 0.18, 0.18, 1, 20, 'stab', true), d: 'แทงได้ไกล แต่หักง่าย' });
I('sword', 'ดาบเหล็กน้ำพี้', 1.4, 'weapon', ['sword', 0xdfe6ea, 0x8f1f1f], { melee: mel(88, 1.6, 1.3, 0.62, 7, 0.25, 0.3, 3, 90, 'blade'), d: 'ของเก่าตกทอด คมกริบ' });

// ───────────── ปืนและของขว้าง ─────────────
I('pistol', 'ปืนพก 9 มม.', 1, 'gun', ['pistol', 0x2c2f34], { gun: { dmg: 62, range: 17, spread: 0.075, time: 0.32, mag: 12, ammo: 'ammo9', noise: 42, reload: 1.7 } });
I('shotgun', 'ปืนลูกซอง', 3.2, 'gun', ['shotgun', 0x3a3d42, 0x7a4a26], { gun: { dmg: 34, range: 11, spread: 0.2, time: 0.95, mag: 5, ammo: 'shell', pellets: 7, noise: 58, reload: 2.8, two: true } });
I('rifle', 'ปืนไรเฟิล', 3.6, 'gun', ['rifle', 0x2f3337, 0x6d4425], { gun: { dmg: 130, range: 30, spread: 0.028, time: 1.05, mag: 5, ammo: 'ammo308', noise: 68, reload: 2.4, two: true, pierce: 2 } });
I('slingshot', 'หนังสติ๊ก', 0.3, 'gun', ['slingshot', 0x9a6b3c], { gun: { dmg: 30, range: 13, spread: 0.06, time: 0.85, mag: 1, ammo: 'stone', noise: 4, reload: 0.55 }, d: 'เงียบกริบ ใช้ก้อนหินเป็นกระสุน' });
I('ammo9', 'กระสุน 9 มม.', 0.012, 'ammo', ['ammo', 0xc9a24a, 0x2f5a9a], { st: 60 });
I('shell', 'กระสุนลูกซอง', 0.04, 'ammo', ['ammo', 0xc23a2c, 0xb08a3a], { st: 30 });
I('ammo308', 'กระสุนไรเฟิล', 0.025, 'ammo', ['ammo', 0xb98d3d, 0x3d6b3a], { st: 40 });
I('molotov', 'ระเบิดขวด', 0.8, 'weapon', ['molotov', 0x6a9a52, 0xd8d0c0], { st: 5, throws: 'fire', d: 'ต้องมีไฟแช็ก' });
I('cracker', 'ประทัด', 0.2, 'weapon', ['cracker', 0xd22c22], { st: 10, throws: 'noise', d: 'โยนล่อซอมบี้ไปทางอื่น ต้องมีไฟแช็ก' });

// ───────────── อาหาร ─────────────
I('noodle', 'บะหมี่กึ่งสำเร็จรูป', 0.06, 'food', ['pack', 0xe0452b, 0xf6d23a], { st: 10, eat: { h: 14, t: -8, time: 2 }, d: 'กินดิบได้ แต่ต้มแล้วอร่อยกว่าเยอะ' });
I('cannedfish', 'ปลากระป๋อง', 0.18, 'food', ['can', 0xc42a20, 0xf2d14a], { st: 6, eat: { h: 26, time: 2.5 } });
I('cannedfruit', 'ผลไม้กระป๋อง', 0.5, 'food', ['can', 0xf0a02c, 0x3d8f4b], { st: 4, eat: { h: 20, t: 12, time: 2.5 } });
I('chips', 'ขนมกรุบกรอบ', 0.07, 'food', ['pack', 0x2f7ed8, 0xf7e14d], { st: 8, eat: { h: 10, t: -6, time: 1.6 } });
I('cracker_s', 'ขนมปังกรอบ', 0.2, 'food', ['box', 0xd9a441, 0x8a2f24], { st: 6, eat: { h: 18, t: -8, time: 2 } });
I('choco', 'ช็อกโกแลต', 0.08, 'food', ['bar', 0x5a2f1c, 0xd9b25a], { st: 8, eat: { h: 12, stam: 15, panic: -10, time: 1.4 } });
I('rice', 'ข้าวสาร', 1, 'food', ['sack', 0xf3efe3, 0x2f6fb0], { st: 5, raw: true, d: 'ต้องหุงก่อน' });
I('egg', 'ไข่ไก่', 0.06, 'food', ['egg', 0xe3a878], { st: 12, spoil: 240, raw: true, eat: { h: 8, sick: 25, time: 1.5 } });
I('pork', 'เนื้อหมู', 0.4, 'food', ['meat', 0xd9777a, 0xf4d9cf], { st: 4, spoil: 40, raw: true, eat: { h: 14, sick: 55, time: 3 } });
I('fish', 'ปลาสด', 0.5, 'food', ['fish', 0x8fa3ad, 0xd8e0e2], { st: 4, spoil: 36, raw: true, eat: { h: 12, sick: 45, time: 3 } });
I('morning', 'ผักบุ้ง', 0.2, 'food', ['leaf', 0x3f8f3a], { st: 6, spoil: 90, eat: { h: 9, t: 3, time: 1.6 } });
I('chili', 'พริกขี้หนู', 0.05, 'food', ['chili', 0xd32a1e, 0x3e8a35], { st: 12, spoil: 260, eat: { h: 2, t: -14, rest: 10, stam: 20, time: 0.8 }, d: 'เผ็ดจนตาสว่าง' });
I('corn', 'ข้าวโพด', 0.3, 'food', ['corn', 0xf2c23a, 0x5f9a3c], { st: 6, spoil: 170, eat: { h: 13, time: 2 } });
I('pumpkin', 'ฟักทอง', 1.6, 'food', ['round', 0xd9822b, 0x4f7a36], { st: 2, spoil: 700, eat: { h: 26, time: 4 } });
I('banana', 'กล้วยน้ำว้า', 0.15, 'food', ['banana', 0xf0cf45], { st: 10, spoil: 130, eat: { h: 11, t: 3, stam: 10, time: 1.4 } });
I('mango', 'มะม่วง', 0.3, 'food', ['round', 0xf2b134, 0x7fae3f], { st: 6, spoil: 130, eat: { h: 12, t: 9, time: 1.8 } });
I('coconut', 'มะพร้าวน้ำหอม', 1.1, 'food', ['round', 0x7fb04a, 0xe8efd8], { st: 3, spoil: 400, eat: { h: 14, t: 30, time: 3 }, d: 'ต้องมีมีดเปิด' });
I('fishsauce', 'น้ำปลา', 0.7, 'food', ['bottle', 0x8a3a18, 0xe8c23c], { uses: 6, unit: 'ครั้ง', d: 'เครื่องปรุงคู่ครัว' });
// อาหารปรุงสุก
I('ricecook', 'ข้าวสวย', 0.4, 'food', ['bowl', 0xf4f2ea, 0x4a8fc4], { st: 3, spoil: 40, eat: { h: 28, time: 3 } });
I('friedrice', 'ข้าวผัด', 0.45, 'food', ['bowl', 0xe3a94d, 0xd8523a], { st: 3, spoil: 40, eat: { h: 52, panic: -15, stam: 20, time: 3.5 } });
I('noodlesoup', 'บะหมี่ต้มใส่ไข่', 0.5, 'food', ['bowl', 0xe8bd4a, 0xe6e0d2], { st: 2, spoil: 14, eat: { h: 40, t: 18, panic: -15, time: 3.5 } });
I('tomyum', 'ต้มยำปลากระป๋อง', 0.6, 'food', ['bowl', 0xd8562a, 0xf0ede2], { st: 2, spoil: 30, eat: { h: 46, t: 20, rest: 10, panic: -20, time: 3.5 } });
I('omelet', 'ไข่เจียว', 0.2, 'food', ['bowl', 0xf0b93a, 0xf4f0e4], { st: 3, spoil: 36, eat: { h: 28, panic: -8, time: 2.5 } });
I('grillpork', 'หมูย่าง', 0.35, 'food', ['skewer', 0x9a4a2a], { st: 4, spoil: 60, eat: { h: 42, panic: -12, time: 3 } });
I('grillfish', 'ปลาเผา', 0.45, 'food', ['fish', 0xb98a5a, 0xf0e4cc], { st: 4, spoil: 50, eat: { h: 40, panic: -10, time: 3 } });
I('grillcorn', 'ข้าวโพดปิ้ง', 0.3, 'food', ['corn', 0xe0962c, 0xb58a4a], { st: 6, spoil: 90, eat: { h: 26, panic: -6, time: 2.5 } });
I('stirveg', 'ผัดผักบุ้งไฟแดง', 0.35, 'food', ['bowl', 0x4b8f35, 0xf0ede2], { st: 3, spoil: 36, eat: { h: 32, t: 4, panic: -10, time: 3 } });

// ───────────── เครื่องดื่ม ─────────────
I('water', 'ขวดน้ำดื่ม', 0.1, 'drink', ['bottle', 0xbfe3f2, 0x3a86c8], { uses: 5, unit: 'อึก', d: 'เติมน้ำใหม่ได้จากก๊อก โอ่ง หรือคลอง' });
I('soda', 'น้ำอัดลม', 0.35, 'drink', ['can', 0xc41f2a, 0xf2f2f2], { st: 6, eat: { t: 26, h: 3, stam: 10, time: 1.6 } });
I('energy', 'เครื่องดื่มชูกำลัง', 0.2, 'drink', ['vial', 0x7a3b16, 0xe8b93a], { st: 8, eat: { t: 12, rest: 18, stam: 60, time: 1.2 }, d: 'ดีดไปอีกพักใหญ่' });
I('coffee', 'กาแฟกระป๋อง', 0.2, 'drink', ['can', 0x6b4022, 0xe8d9b8], { st: 6, eat: { t: 14, rest: 24, time: 1.4 } });
I('liquor', 'เหล้าขาว', 0.7, 'drink', ['bottle', 0xe6eef0, 0xc8322a], { uses: 4, unit: 'จอก', med: { kind: 'clean', q: 0.7 }, d: 'ล้างแผลได้ ทำระเบิดขวดได้ ดื่มแล้วหายกลัวแต่มึน' });

// ───────────── ยาและเวชภัณฑ์ ─────────────
I('rag', 'เศษผ้า', 0.08, 'mat', ['cloth', 0xc9c2b4], { st: 20, med: { kind: 'bandage', q: 0.45 }, d: 'พันแผลได้แก้ขัด' });
I('bandage', 'ผ้าพันแผล', 0.05, 'med', ['roll', 0xf5f2ea], { st: 10, med: { kind: 'bandage', q: 1 } });
I('betadine', 'เบตาดีน', 0.12, 'med', ['vial', 0x5a2416, 0xf0d23a], { uses: 5, unit: 'ครั้ง', med: { kind: 'clean', q: 1 } });
I('para', 'พาราเซตามอล', 0.05, 'med', ['pills', 0xf4f4f4, 0x2f8f5a], { uses: 6, unit: 'เม็ด', med: { kind: 'pill', q: 1, pain: 45, cureSick: 6 } });
I('antibio', 'ยาแก้อักเสบ', 0.05, 'med', ['pills', 0xd8452e, 0xf0c23a], { uses: 4, unit: 'เม็ด', med: { kind: 'pill', q: 1, cureSick: 55, gut: 40 } });
I('firstaid', 'กระเป๋าพยาบาล', 1, 'med', ['kit', 0x1f8f52, 0xffffff], { uses: 5, unit: 'ครั้ง', med: { kind: 'kit', q: 1.2 } });
I('inhaler', 'ยาดม', 0.03, 'med', ['vial', 0x2f9a6a, 0xf0f0e8], { uses: 12, unit: 'สูด', eat: { panic: -35, rest: 4, time: 0.8 }, d: 'สูดแล้วสดชื่น หายตกใจ' });
I('serum', 'เซรั่มต้านไวรัส', 0.1, 'med', ['syringe', 0x4ad0c0], { med: { kind: 'serum', q: 1 }, d: 'รักษาการติดเชื้อจากรอยกัด หายากมาก' });

// ───────────── เครื่องมือ ─────────────
I('saw', 'เลื่อย', 0.9, 'tool', ['saw', 0xc2c8cc, 0xc8782e], { tool: ['saw'] });
I('screwdriver', 'ไขควง', 0.25, 'weapon', ['screwdriver', 0xd8c23a, 0xb8bec4], { melee: mel(20, 1.05, 0.6, 0.42, 3.5, 0.05, 0.22, 1, 30, 'stab'), tool: ['screw'] });
I('flashlight', 'ไฟฉาย', 0.35, 'tool', ['flashlight', 0xd8a02a, 0x2b2b2e], { uses: 100, unit: '%', light: { r: 17, cone: true } });
I('battery', 'ถ่านไฟฉาย', 0.1, 'mat', ['battery', 0x2b2b2e, 0xd8a02a], { st: 8 });
I('lighter', 'ไฟแช็ก', 0.04, 'tool', ['lighter', 0x2f8fd8, 0xc8ced2], { uses: 25, unit: 'ครั้ง', tool: ['fire'] });
I('pot', 'หม้อ', 1, 'tool', ['pot', 0xb8bfc4], { tool: ['cook', 'boil'] });
I('rod', 'คันเบ็ด', 0.8, 'tool', ['rod', 0x8a6a3a], { tool: ['fishing'] });
I('torch', 'คบไฟ', 0.8, 'tool', ['torch', 0x8a5c33, 0xf08a2a], { uses: 100, unit: '%', light: { r: 9, cone: false } });
I('tape', 'เทปกาว', 0.2, 'mat', ['tape', 0x9aa0a6], { uses: 4, unit: 'ครั้ง', d: 'ซ่อมอาวุธที่ถืออยู่' });
I('gascan', 'แกลลอนน้ำมัน', 0.8, 'tool', ['jerry', 0xc8322a], { uses: 20, unit: 'ลิตร', tool: ['gas'] });

// ───────────── วัสดุ ─────────────
I('plank', 'ไม้กระดาน', 1.6, 'mat', ['plank', 0xc29a62], { st: 10 });
I('bamboo', 'ลำไม้ไผ่', 1, 'mat', ['bamboo', 0x9aa84a], { st: 10 });
I('nails', 'ตะปู', 0.01, 'mat', ['nails', 0x9aa1a8, 0xb07a3a], { st: 100 });
I('scrap', 'เศษเหล็ก', 0.6, 'mat', ['scrap', 0x7f868c], { st: 10 });
I('rope', 'เชือก', 0.4, 'mat', ['roll', 0xc9ad74], { st: 5 });
I('wire', 'สายไฟ', 0.3, 'mat', ['roll', 0x2f6fd0], { st: 5 });
I('stone', 'ก้อนหิน', 0.15, 'mat', ['stone', 0x8d8f8a], { st: 20, throws: 'stone' });
I('elec', 'ชิ้นส่วนอิเล็กทรอนิกส์', 0.2, 'mat', ['board', 0x2f8a4a, 0xc9a24a], { st: 10 });
I('bottle', 'ขวดแก้วเปล่า', 0.3, 'mat', ['bottle', 0x5f8f5a, 0x4a7446], { st: 6 });
I('generator', 'เครื่องปั่นไฟ', 14, 'tool', ['gen', 0xd8a02a, 0x33363b], { place: 'gen', d: 'วางนอกบ้าน เติมน้ำมัน แล้วทั้งหลังจะมีไฟ' });

// ───────────── เมล็ดพันธุ์ ─────────────
I('s_morning', 'เมล็ดผักบุ้ง', 0.02, 'seed', ['seeds', 0x3f8f3a], { st: 20, seed: 'morning' });
I('s_chili', 'เมล็ดพริก', 0.02, 'seed', ['seeds', 0xd32a1e], { st: 20, seed: 'chili' });
I('s_corn', 'เมล็ดข้าวโพด', 0.02, 'seed', ['seeds', 0xf2c23a], { st: 20, seed: 'corn' });
I('s_pumpkin', 'เมล็ดฟักทอง', 0.02, 'seed', ['seeds', 0xd9822b], { st: 20, seed: 'pumpkin' });

// ───────────── เครื่องแต่งกาย / กระเป๋า ─────────────
I('plasticbag', 'ถุงหูหิ้ว', 0.05, 'wear', ['bagp', 0xf2f2f2, 0xd8452e], { bag: 3 });
I('yam', 'ย่ามผ้าทอ', 0.3, 'wear', ['yam', 0xa83a4a, 0xf0c860], { bag: 6 });
I('schoolbag', 'กระเป๋านักเรียน', 0.7, 'wear', ['backpack', 0x24407a, 0x182c55], { bag: 9 });
I('hikingbag', 'เป้เดินป่า', 1.4, 'wear', ['backpack', 0x4a6a3a, 0x2f4526], { bag: 16 });
I('helmet', 'หมวกกันน็อก', 1.2, 'wear', ['helmet', 0xd8452e], { armor: { slot: 'head', def: 0.55, bite: 0.7 } });
I('hardhat', 'หมวกนิรภัย', 0.5, 'wear', ['hardhat', 0xf0c23a], { armor: { slot: 'head', def: 0.35, bite: 0.25 } });
I('jacket', 'แจ็กเก็ตยีนส์', 1.3, 'wear', ['jacket', 0x3f5f8f], { armor: { slot: 'body', def: 0.25, bite: 0.35 }, warm: 3 });
I('vest', 'เสื้อเกราะตำรวจ', 2.6, 'wear', ['vest', 0x23282e], { armor: { slot: 'body', def: 0.5, bite: 0.45 }, warm: 2 });
I('takrut', 'ตะกรุดหลวงปู่', 0.05, 'wear', ['takrut', 0xd8b04a], { d: 'พกติดตัวไว้ บางทีก็แคล้วคลาดจากเขี้ยว' });

// ───────────── ของภารกิจ (ซ่อมวิทยุ) ─────────────
I('q_coil', 'ขดลวดเสาอากาศ', 1, 'quest', ['coil', 0xc8783a], { d: 'ชิ้นส่วนวิทยุสื่อสาร 1/4' });
I('q_amp', 'ภาคขยายสัญญาณ', 1.5, 'quest', ['amp', 0x3a4a5a, 0xd8a02a], { d: 'ชิ้นส่วนวิทยุสื่อสาร 2/4' });
I('q_mic', 'ไมโครโฟนตั้งโต๊ะ', 0.6, 'quest', ['mic', 0x2b2b2e, 0xc8ced2], { d: 'ชิ้นส่วนวิทยุสื่อสาร 3/4' });
I('q_battery', 'แบตเตอรี่รถบรรทุก', 5, 'quest', ['carbat', 0x23262a, 0xd8452e], { d: 'ชิ้นส่วนวิทยุสื่อสาร 4/4' });

// ───────────── จากสัตว์ (ต่อท้ายเพื่อไม่ให้หมายเลขเดิมเลื่อน) ─────────────
I('chicken', 'ไก่สด', 1, 'food', ['meat', 0xe8b8a0, 0xf4dccb], { st: 3, spoil: 36, raw: true, eat: { h: 14, sick: 55, time: 3 } });
I('grillchicken', 'ไก่ย่าง', 0.8, 'food', ['skewer', 0xb8742a], { st: 3, spoil: 60, eat: { h: 58, panic: -16, time: 3.5 } });
I('dogfood', 'อาหารหมา', 0.5, 'food', ['pack', 0xb5522a, 0xf0d48a], { st: 4, d: 'ป้อนหมาจรจัดให้เชื่อง แล้วมันจะตามไปช่วยเห่าเตือน' });
I('duckm', 'เป็ดสด', 1.2, 'food', ['meat', 0xd89a88, 0xf0d8c4], { st: 3, spoil: 36, raw: true, eat: { h: 14, sick: 55, time: 3 } });
I('grillduck', 'เป็ดย่าง', 0.9, 'food', ['skewer', 0x8a4420], { st: 3, spoil: 60, eat: { h: 62, panic: -18, time: 3.5 } });

// ───────────── ของสำหรับระบบร่างกาย ปืน และรถแบบสมจริง ─────────────
I('splint', 'เฝือกไม้ดาม', 0.5, 'med', ['splint', 0xc29a62, 0xe8e2d2], { st: 4, med: { kind: 'splint', q: 1 }, d: 'ดามแขนขาหรือซี่โครงที่หัก' });
I('suture', 'ชุดเย็บแผล', 0.1, 'med', ['kit', 0x2f6fb0, 0xffffff], { uses: 4, unit: 'ครั้ง', med: { kind: 'stitch', q: 1 }, d: 'เย็บปิดแผลลึก เจ็บมากแต่หยุดเลือดได้' });
I('ors', 'ผงเกลือแร่', 0.02, 'med', ['pack', 0xf08a2a, 0xffffff], { st: 10, med: { kind: 'pill', q: 1, gut: 26, th: 32, water: 1 }, d: 'ละลายน้ำ 1 อึก ดื่มเมื่อท้องเสียหรือขาดน้ำ' });
I('coldmed', 'ยาแก้หวัด', 0.05, 'med', ['pills', 0xf4f4f4, 0xd8a02a], { uses: 4, unit: 'เม็ด', med: { kind: 'pill', q: 1, flu: 45 }, d: 'ลดไอจาม กินแล้วง่วงนิดหน่อย' });
I('saline', 'น้ำเกลือพร้อมสาย', 1, 'med', ['bottle', 0xe6f0f4, 0x2f8fd8], { st: 2, med: { kind: 'iv', q: 1, blood: 22, th: 40 }, d: 'ให้ทางเส้นเลือดเมื่อเสียเลือดหรือขาดน้ำหนัก คนทำต้องมีปฐมพยาบาลระดับ 2' });
I('mask', 'หน้ากากอนามัย', 0.02, 'med', ['cloth', 0x7fb8d8], { uses: 24, unit: 'ชม.', d: 'พกไว้จะสวมให้เองเมื่ออยู่ใกล้ศพเน่าหรือคนเป็นหวัด' });
I('pakaoma', 'ผ้าขาวม้า', 0.25, 'wear', ['cloth', 0xc2453a], { uses: 4, unit: 'ครั้ง', d: 'เช็ดตัวให้แห้ง ผึ่งไว้แล้วใช้ใหม่ได้' });
I('raincoat', 'เสื้อกันฝน', 0.5, 'wear', ['jacket', 0xe0b92e], { armor: { slot: 'body', def: 0.04, bite: 0.06 }, warm: 1.5, dry: 0.9, d: 'กันฝนได้เกือบหมด แต่ใส่กลางแดดแล้วอบ' });
I('dirtyrag', 'ผ้าเปื้อนเลือด', 0.08, 'mat', ['cloth', 0x7a3a30], { st: 20, d: 'ต้มให้สะอาดแล้วใช้เป็นเศษผ้าได้อีก' });
I('gunkit', 'ชุดล้างปืน', 0.4, 'tool', ['kit', 0x3a4a3a, 0xc9a24a], { uses: 6, unit: 'ครั้ง', d: 'ถือปืนไว้แล้วกดใช้ ปืนสะอาดจะไม่ขัดลำ' });
I('carbatt', 'แบตเตอรี่รถยนต์', 9, 'tool', ['carbat', 0x2a2f36, 0x2f6fb0], { d: 'เปลี่ยนให้รถที่แบตหมด ต้องใช้ประแจ' });
I('tire', 'ยางรถ', 7, 'tool', ['tire', 0x1c1d1f], { d: 'เปลี่ยนยางที่แบน ต้องใช้ประแจ' });
I('walkie', 'วิทยุสื่อสาร', 0.35, 'tool', ['walkie', 0x23282b, 0xd8a02a], { uses: 100, unit: '%', d: 'เปิดเครื่องไว้แล้วคุยกับเพื่อนที่มีวิทยุได้ทั้งเมือง ใส่ถ่านไฟฉาย เสียงจากวิทยุเรียกซอมบี้ใกล้ ๆ ได้' });
I('furn_s', 'ของแต่งบ้าน', 4, 'mat', ['bundle', 0xb98a56, 0xd8c8a4], { d: 'กดวางลงแล้วเลือกที่ตั้งได้เลย' });
I('furn_m', 'เครื่องเรือน', 9, 'mat', ['bundle', 0x9a6b3e, 0xd8c8a4], { d: 'กดวางลงแล้วเลือกที่ตั้งได้เลย' });
I('furn_l', 'เครื่องเรือนชิ้นใหญ่', 15, 'mat', ['bundle', 0x7a5232, 0xd8c8a4], { d: 'หนักมาก ใส่ท้ายรถดีกว่าแบก กดวางลงแล้วเลือกที่ตั้งได้เลย' });

// ───────────── เงินและของเล่นกับเพื่อน ─────────────
I('baht', 'เงินสด', 0, 'mat', ['cash', 0x6f9f78, 0xd9e6cf], { st: 99999, val: 1, d: 'ใช้ซื้อของจากรถพุ่มพวงที่แวะมาทุกสองวัน' });
I('firework', 'พลุไฟ', 0.5, 'tool', ['firework', 0xd22c4a, 0xf2c23a], { st: 5, val: 90, d: 'ตั้งแล้วจุด เห็นได้ทั้งเมือง ซอมบี้จะแห่ไปที่จุดนั้น ต้องมีไฟแช็ก' });

L.push(...FARM_ITEMS); for (const p of PACKS) L.push(...p.items ?? []);
export const ITEMS: readonly ItemDef[] = L;
const byId = new Map(L.map((d, i) => [d.id, i]));
/** หมายเลขชนิดจาก id */
export const T = (id: string): number => {
  const i = byId.get(id);
  if (i === undefined) throw new Error('unknown item ' + id);
  return i;
};
export const def = (t: number): ItemDef => L[t];

export interface Item { u: number; t: number; n: number; /** ความทน/จำนวนครั้ง/กระสุนในแม็ก */ c?: number; /** ชั่วโมงเกมที่เกิด (ใช้คิดของเน่า) */ f?: number; /** ปืน: คราบเขม่า 0–1 */ d?: number; /** ปืน: ขัดลำอยู่ */ j?: number; /** เครื่องเรือนที่ยกมา: ชนิดวัตถุ แบบ และแก๊สที่เหลือในเตา */ o?: number[]; /** วิทยุ: เปิดเครื่องอยู่ */ on?: number }
export const maxC = (d: ItemDef): number | undefined => d.melee?.cond || d.uses || undefined;
export const itemWeight = (it: Item): number => {
  const d = L[it.t];
  if (d.id === 'water') return 0.1 + (it.c ?? 0) * 0.12;
  if (d.id === 'gascan') return 0.8 + (it.c ?? 0) * 0.35;
  return d.w * it.n;
};
export const hasTool = (inv: readonly Item[], tool: string): Item | undefined =>
  inv.find(it => L[it.t].tool?.includes(tool) && (L[it.t].uses === undefined || (it.c ?? 1) > 0));
/** ความสด 1 = ใหม่, 0 = เน่า */
export const freshness = (it: Item, hour: number): number => {
  const s = L[it.t].spoil;
  return s ? Math.min(1, Math.max(0, 1 - (hour - (it.f ?? hour)) / s)) : 1;
};

// ───────────── ตารางของที่พบในที่เก็บของ: [id, น้ำหนักสุ่ม, ต่ำสุด, สูงสุด] ─────────────
export type Loot = { rolls: [number, number]; none: number; t: [string, number, number?, number?][] };
export const LOOT: Record<string, Loot> = {
  kitchen: { rolls: [1, 4], none: .12, t: [['noodle', 14, 1, 4], ['cannedfish', 11, 1, 3], ['rice', 8, 1, 2], ['fishsauce', 6], ['knife', 6], ['cleaver', 3], ['pan', 4], ['pot', 5], ['pestle', 4], ['chips', 5, 1, 2], ['cracker_s', 5], ['water', 6], ['lighter', 4], ['bottle', 4, 1, 2], ['plasticbag', 4], ['chili', 3, 1, 4], ['cannedfruit', 4], ['coffee', 4, 1, 2], ['dogfood', 3, 1, 2]] },
  fridge: { rolls: [1, 5], none: .08, t: [['egg', 10, 2, 6], ['pork', 9, 1, 2], ['fish', 6], ['morning', 8, 1, 3], ['water', 10], ['soda', 8, 1, 3], ['mango', 6, 1, 3], ['coconut', 3], ['chili', 6, 2, 6], ['corn', 4, 1, 2], ['energy', 5, 1, 2], ['choco', 3], ['liquor', 3]] },
  wardrobe: { rolls: [1, 3], none: .2, t: [['rag', 14, 2, 5], ['jacket', 4], ['schoolbag', 5], ['yam', 5], ['hikingbag', 1.2], ['helmet', 2.5], ['bat', 1.5], ['takrut', .8], ['sword', .35], ['rope', 1.5], ['pakaoma', 5], ['raincoat', 2.5]] },
  drawer: { rolls: [1, 2], none: .28, t: [['battery', 8, 1, 3], ['flashlight', 5], ['lighter', 5], ['para', 5], ['inhaler', 7], ['nails', 4, 5, 15], ['tape', 3], ['screwdriver', 3], ['rag', 4, 1, 2], ['bandage', 3], ['choco', 3], ['ammo9', .8, 4, 10], ['takrut', .6], ['cracker', 1.4, 1, 3], ['s_chili', 2, 2, 5], ['coldmed', 2.5], ['ors', 2.5, 1, 3], ['mask', 2]] },
  desk: { rolls: [0, 2], none: .3, t: [['battery', 6, 1, 2], ['elec', 4, 1, 2], ['tape', 5], ['inhaler', 5], ['coffee', 6, 1, 2], ['lighter', 4], ['para', 4], ['choco', 4], ['chips', 4], ['flashlight', 2.5], ['mask', 3], ['coldmed', 2]] },
  bath: { rolls: [0, 2], none: .35, t: [['para', 9], ['bandage', 6, 1, 2], ['betadine', 6], ['rag', 6, 1, 3], ['inhaler', 6], ['antibio', 1.5], ['ors', 5, 1, 3], ['coldmed', 5], ['mask', 3], ['pakaoma', 3]] },
  laundry: { rolls: [1, 2], none: .2, t: [['rag', 14, 2, 5], ['jacket', 3], ['rope', 3], ['pakaoma', 7], ['raincoat', 2]] },
  shop: { rolls: [2, 5], none: .1, t: [['ors', 4, 1, 4], ['coldmed', 3], ['mask', 4], ['raincoat', 3], ['noodle', 14, 2, 6], ['cannedfish', 10, 1, 4], ['chips', 10, 1, 4], ['cracker_s', 7, 1, 2], ['rice', 6, 1, 3], ['soda', 6, 1, 4], ['water', 8], ['energy', 5, 1, 3], ['choco', 5, 1, 3], ['lighter', 4], ['battery', 4, 1, 4], ['fishsauce', 4], ['inhaler', 3], ['cannedfruit', 5, 1, 2], ['cracker', 1.5, 1, 4], ['plasticbag', 4], ['liquor', 2.5], ['s_morning', 2, 2, 6], ['s_corn', 1.5, 2, 5], ['dogfood', 4, 1, 3]] },
  cooler: { rolls: [2, 5], none: .08, t: [['water', 14], ['soda', 12, 1, 4], ['energy', 8, 1, 4], ['coffee', 8, 1, 3], ['liquor', 4], ['egg', 3, 2, 6]] },
  cash: { rolls: [0, 2], none: .35, t: [['lighter', 6], ['inhaler', 7], ['battery', 5, 1, 3], ['choco', 4], ['plasticbag', 8], ['ammo9', .8, 4, 8], ['bat', .8], ['stick', 2]] },
  crate: { rolls: [1, 4], none: .15, t: [['plank', 9, 1, 3], ['nails', 8, 10, 30], ['rope', 5], ['scrap', 7, 1, 3], ['cannedfish', 5, 2, 5], ['noodle', 5, 2, 6], ['bottle', 5, 1, 4], ['wire', 3], ['gascan', 1.5], ['crowbar', 1.8], ['tape', 3]] },
  boxes: { rolls: [1, 3], none: .2, t: [['rag', 6, 1, 4], ['noodle', 6, 2, 5], ['bottle', 5, 1, 3], ['battery', 4, 1, 3], ['elec', 4, 1, 2], ['tape', 4], ['nails', 5, 5, 20], ['chips', 5, 1, 4], ['cracker', 2, 1, 4], ['pot', 2], ['rope', 3]] },
  rice: { rolls: [1, 2], none: .1, t: [['rice', 20, 1, 4], ['s_corn', 3, 2, 6], ['s_pumpkin', 2, 2, 5], ['s_morning', 3, 3, 8]] },
  locker: { rolls: [1, 3], none: .2, t: [['jacket', 5], ['rag', 6, 1, 3], ['helmet', 3], ['flashlight', 5], ['schoolbag', 4], ['water', 4], ['vest', 1.6], ['ammo9', 2.5, 4, 12], ['bat', 2], ['choco', 3], ['hardhat', 2], ['raincoat', 3], ['mask', 2], ['gunkit', 1.2]] },
  guns: { rolls: [2, 4], none: 0, t: [['walkie', 7], ['gunkit', 6], ['pistol', 7], ['shotgun', 4], ['rifle', 2], ['ammo9', 12, 10, 24], ['shell', 9, 6, 14], ['ammo308', 5, 5, 12], ['vest', 4]] },
  office: { rolls: [0, 2], none: .35, t: [['tape', 6], ['battery', 5, 1, 2], ['elec', 4, 1, 2], ['coffee', 5], ['inhaler', 4], ['flashlight', 2], ['para', 3]] },
  med: { rolls: [2, 5], none: .05, t: [['suture', 6], ['ors', 7, 1, 4], ['coldmed', 5], ['saline', 4.5, 1, 2], ['mask', 5], ['splint', 4, 1, 2], ['bandage', 14, 1, 4], ['betadine', 9], ['para', 9], ['antibio', 6], ['firstaid', 3.5], ['inhaler', 5], ['serum', .55]] },
  tools: { rolls: [1, 4], none: .1, t: [['carbatt', 2.2], ['tire', 3], ['hammer', 8], ['saw', 6], ['wrench', 7], ['screwdriver', 7], ['nails', 10, 10, 40], ['tape', 7], ['crowbar', 3.5], ['axe', 1.8], ['wire', 6], ['scrap', 7, 1, 4], ['elec', 4, 1, 3], ['gascan', 3], ['hardhat', 2.5], ['battery', 4, 1, 4]] },
  hardware: { rolls: [2, 5], none: .05, t: [['raincoat', 3], ['nails', 14, 20, 60], ['hammer', 8], ['saw', 7], ['axe', 3], ['shovel', 5], ['hoe', 5], ['rope', 6, 1, 2], ['wire', 5, 1, 2], ['tape', 6], ['machete', 4], ['hardhat', 4], ['flashlight', 4], ['battery', 5, 2, 6], ['scrap', 4, 1, 3], ['crowbar', 3], ['s_corn', 3, 3, 8], ['s_pumpkin', 2, 2, 6], ['s_chili', 3, 3, 8], ['generator', .5], ['gascan', 2]] },
  lumber: { rolls: [2, 3], none: 0, t: [['plank', 20, 2, 6], ['bamboo', 5, 1, 4], ['stick', 6]] },
  market: { rolls: [1, 4], none: .15, t: [['morning', 10, 1, 4], ['chili', 9, 3, 8], ['mango', 8, 1, 4], ['banana', 9, 2, 6], ['coconut', 5, 1, 2], ['corn', 7, 1, 4], ['pumpkin', 5], ['pork', 5, 1, 2], ['fish', 6, 1, 2], ['egg', 5, 2, 8], ['fishsauce', 4], ['cleaver', 2.5], ['knife', 3], ['s_morning', 4, 3, 8], ['s_chili', 4, 3, 8], ['sickle', 1.5], ['plasticbag', 5]] },
  cart: { rolls: [1, 3], none: .2, t: [['pork', 5, 1, 2], ['egg', 6, 2, 5], ['fishsauce', 6], ['noodle', 5, 1, 3], ['pan', 4], ['pot', 4], ['cleaver', 3], ['lighter', 4], ['water', 4], ['chili', 4, 2, 5], ['grillpork', 2, 1, 2]] },
  trash: { rolls: [0, 2], none: .4, t: [['bottle', 9, 1, 2], ['rag', 6, 1, 2], ['scrap', 5], ['plasticbag', 6], ['noodle', 1.5], ['banana', 1.5], ['lighter', 1]] },
  clothes: { rolls: [1, 3], none: .15, t: [['pakaoma', 6], ['raincoat', 4], ['rag', 12, 2, 5], ['jacket', 6], ['schoolbag', 5], ['yam', 5], ['hikingbag', 2.2], ['helmet', 2], ['rope', 1.5]] },
  electronics: { rolls: [1, 3], none: .15, t: [['walkie', 3.5], ['elec', 12, 1, 3], ['battery', 8, 1, 4], ['wire', 7], ['flashlight', 4], ['screwdriver', 4], ['tape', 3], ['energy', 3, 1, 2], ['chips', 3]] },
  trunk: { rolls: [0, 3], none: .25, t: [['walkie', .8], ['tire', 4], ['carbatt', .9], ['raincoat', 2], ['gascan', 5], ['wrench', 5], ['tape', 4], ['water', 5], ['rope', 4], ['crowbar', 3], ['scrap', 5, 1, 2], ['flashlight', 3], ['stick', 3], ['rag', 4, 1, 3], ['shotgun', .3], ['shell', .6, 3, 8], ['firstaid', .8]] },
  vending: { rolls: [2, 4], none: 0, t: [['soda', 10, 1, 3], ['water', 10], ['coffee', 7, 1, 2], ['energy', 5, 1, 2]] },
  corpse: { rolls: [0, 1], none: .52, t: [['rag', 12, 1, 2], ['lighter', 4], ['inhaler', 4], ['battery', 3], ['choco', 3], ['chips', 3], ['para', 2], ['cracker', 1], ['nails', 3, 2, 8], ['stone', 2, 1, 4]] },
  c_police: { rolls: [1, 2], none: .1, t: [['walkie', 5], ['gunkit', 1.5], ['ammo9', 12, 3, 10], ['pistol', 2.2], ['vest', 1.8], ['flashlight', 4], ['shell', 2, 2, 5]] },
  c_nurse: { rolls: [1, 2], none: .15, t: [['mask', 6], ['suture', 2.2], ['ors', 4, 1, 2], ['saline', 1.2], ['bandage', 10, 1, 2], ['para', 6], ['betadine', 5], ['antibio', 2.5]] },
  c_worker: { rolls: [0, 2], none: .25, t: [['nails', 8, 4, 15], ['hammer', 2.5], ['screwdriver', 3], ['tape', 3], ['hardhat', 4], ['energy', 5], ['wire', 2]] },
  c_farmer: { rolls: [0, 2], none: .25, t: [['pakaoma', 5], ['s_morning', 5, 2, 5], ['s_corn', 4, 2, 5], ['s_chili', 4, 2, 5], ['sickle', 2.5], ['rope', 2], ['banana', 4, 1, 3], ['lighter', 3]] },
  c_vendor: { rolls: [0, 2], none: .25, t: [['fishsauce', 4], ['chili', 4, 2, 5], ['plasticbag', 5], ['knife', 2], ['egg', 3, 1, 4], ['lighter', 3]] },
  c_rider: { rolls: [0, 2], none: .2, t: [['energy', 6], ['soda', 4], ['helmet', 4], ['noodlesoup', 1.5], ['water', 3], ['choco', 3]] },
  // พื้นที่รอบนอก
  army: { rolls: [1, 3], none: .22, t: [['cannedfish', 9, 2, 5], ['cannedfruit', 5, 1, 3], ['water', 8, 1, 2], ['bandage', 6, 1, 3], ['ammo9', 6, 6, 18], ['shell', 3, 4, 8], ['ammo308', 3, 3, 8], ['flashlight', 4], ['battery', 5, 1, 4], ['helmet', 4], ['vest', 2], ['gunkit', 2.5], ['rope', 3], ['knife', 3], ['firstaid', 2], ['walkie', 1.5], ['jacket', 4], ['raincoat', 3], ['shovel', 2]] },
  ammo: { rolls: [2, 4], none: .08, t: [['ammo9', 12, 12, 30], ['shell', 9, 6, 16], ['ammo308', 8, 6, 16], ['gunkit', 6], ['vest', 4], ['pistol', 3], ['shotgun', 1.8], ['rifle', 1.6], ['walkie', 3]] },
  cargo: { rolls: [1, 4], none: .2, t: [['rice', 7, 2, 4], ['cannedfish', 8, 3, 8], ['cannedfruit', 5, 2, 5], ['water', 6, 2, 5], ['noodle', 6, 4, 10], ['rope', 5, 1, 3], ['nails', 5, 20, 50], ['scrap', 5, 1, 4], ['wire', 4, 1, 3], ['elec', 4, 1, 4], ['gascan', 2.5], ['tire', 2], ['carbatt', 1.2], ['raincoat', 3, 1, 2], ['tape', 4, 1, 3], ['fishsauce', 4, 2, 5], ['generator', .4]] },
  fishery: { rolls: [1, 3], none: .28, t: [['fish', 11, 1, 4], ['rope', 7, 1, 2], ['rod', 3.5], ['knife', 4], ['cleaver', 2], ['fishsauce', 5, 1, 3], ['raincoat', 3], ['gascan', 2.5], ['nails', 3, 5, 20], ['plasticbag', 4], ['flashlight', 2], ['bottle', 4, 1, 3], ['liquor', 2]] },
  camp: { rolls: [1, 3], none: .25, t: [['cannedfish', 7, 1, 3], ['noodle', 6, 1, 3], ['water', 6], ['lighter', 5], ['flashlight', 5], ['battery', 4, 1, 2], ['rope', 5], ['knife', 4], ['machete', 2.5], ['bandage', 4, 1, 2], ['hikingbag', 1.4], ['raincoat', 4], ['torch', 3], ['pot', 2], ['axe', 1.2], ['stone', 3, 2, 5], ['ors', 3, 1, 2]] },
  c_soldier: { rolls: [1, 2], none: .2, t: [['ammo9', 9, 3, 12], ['ammo308', 4, 2, 6], ['shell', 3, 2, 6], ['cannedfish', 5], ['knife', 3], ['bandage', 4], ['helmet', 2.5], ['vest', 1.3], ['pistol', 1], ['gunkit', 1], ['walkie', .8], ['lighter', 4], ['takrut', .5]] },
};
/** เงินสดตามลิ้นชักร้านค้า กระเป๋าสตางค์ และลิ้นชักบ้าน */
for (const [k, w, a, b] of [['cash', 22, 40, 260], ['drawer', 6, 20, 120], ['desk', 4, 20, 100], ['wardrobe', 3, 20, 140], ['locker', 2, 20, 80], ['corpse', 14, 5, 60], ['c_vendor', 9, 20, 120], ['c_rider', 9, 20, 100], ['c_police', 5, 40, 160], ['c_nurse', 5, 20, 120], ['c_worker', 6, 10, 80], ['c_farmer', 5, 10, 60], ['c_soldier', 4, 40, 160], ['trunk', 2, 20, 120]] as const) LOOT[k].t.push(['baht', w, a, b]);
for (const [k, w, a, b] of [['shop', 1.2, 1, 2], ['boxes', 1, 1, 2]] as const) LOOT[k].t.push(['firework', w, a, b]);
for (const k in FARM_LOOT) LOOT[k].t.push(...FARM_LOOT[k]);
for (const p of PACKS) { Object.assign(LOOT, p.loot); for (const k in p.more) LOOT[k].t.push(...p.more[k]); }
for (const k in LOOT) for (const r of LOOT[k].t) T(r[0]); // ตรวจ id ผิดตั้งแต่โหลด
