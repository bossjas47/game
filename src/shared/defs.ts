/** นิยามวัตถุที่วางในโลก (เฟอร์นิเจอร์ ต้นไม้ เสาไฟ ของที่ผู้เล่นสร้าง) */
import { FARM_OBJS } from './farmdata';
import { PACKS } from './packs';
export interface ObjDef {
  id: string; n: string; w: number; d: number; h: number;
  /** 0 เดินผ่านได้, 1 เต็มพื้นที่ (เว้นขอบ m), 2 เสา/ลำต้นรัศมี m */
  solid: 0 | 1 | 2; m: number;
  /** หันหลังชนผนัง / หันหน้าไปหน้าอาคาร / ไม่สนใจทิศ */
  o: 'wall' | 'front' | 'free';
  cont?: string; cap?: number;
  sleep?: number; tap?: boolean; jar?: number; heat?: boolean;
  /** ของที่ได้เมื่อรื้อ */
  dis?: [string, number][];
  /** พลังชีวิตของสิ่งที่ผู้เล่นสร้าง */
  hp?: number;
}
const L: ObjDef[] = [];
const O = (id: string, n: string, w: number, d: number, h: number, solid: 0 | 1 | 2, m: number, o: ObjDef['o'], x: Partial<ObjDef> = {}): void => {
  L.push({ id, n, w, d, h, solid, m, o, ...x });
};
const wood = (p: number, n = 0): [string, number][] => n ? [['plank', p], ['nails', n]] : [['plank', p]];

// ในบ้าน
O('bed1', 'เตียง', 1, 2, .6, 1, .06, 'wall', { sleep: 1, dis: [['plank', 2], ['rag', 3]] });
O('bed2', 'เตียงใหญ่', 2, 2, .6, 1, .08, 'wall', { sleep: 1.15, dis: [['plank', 3], ['rag', 5]] });
O('wardrobe', 'ตู้เสื้อผ้า', 2, 1, 2, 1, .12, 'wall', { cont: 'wardrobe', cap: 30, dis: wood(4, 6) });
O('drawer', 'ตู้ลิ้นชัก', 1, 1, .9, 1, .14, 'wall', { cont: 'drawer', cap: 15, dis: wood(2, 4) });
O('sofa', 'โซฟา', 2, 1, .8, 1, .1, 'wall', { sleep: .75, dis: [['plank', 1], ['rag', 4]] });
O('tv', 'โทรทัศน์', 1, 1, 1.1, 1, .16, 'wall', { dis: [['elec', 2], ['wire', 1]] });
O('table2', 'โต๊ะ', 2, 1, .75, 1, .12, 'free', { dis: wood(3, 4) });
O('table1', 'โต๊ะเล็ก', 1, 1, .72, 1, .14, 'free', { dis: wood(1, 2) });
O('stool', 'เก้าอี้พลาสติก', 1, 1, .45, 2, .2, 'free');
O('desk', 'โต๊ะทำงาน', 2, 1, .78, 1, .1, 'wall', { cont: 'desk', cap: 15, dis: wood(3, 4) });
O('fridge', 'ตู้เย็น', 1, 1, 1.75, 1, .12, 'wall', { cont: 'fridge', cap: 30, dis: [['scrap', 2], ['elec', 1]] });
O('counter', 'ตู้ครัว', 1, 1, .9, 1, .03, 'wall', { cont: 'kitchen', cap: 20, dis: wood(2, 4) });
O('stove', 'เตาแก๊ส', 1, 1, .92, 1, .03, 'wall', { heat: true, cont: 'kitchen', cap: 12, dis: [['scrap', 2]] });
O('sink', 'อ่างล้างจาน', 1, 1, .9, 1, .03, 'wall', { tap: true, dis: [['scrap', 1]] });
O('toilet', 'ส้วม', 1, 1, .7, 1, .22, 'wall');
O('washb', 'อ่างล้างหน้า', 1, 1, 1.6, 1, .2, 'wall', { tap: true, cont: 'bath', cap: 6 });
O('tub', 'ถังน้ำในห้องน้ำ', 1, 1, .8, 1, .14, 'wall', { jar: 40 });
O('washer', 'เครื่องซักผ้า', 1, 1, .95, 1, .12, 'wall', { cont: 'laundry', cap: 12, dis: [['scrap', 2], ['elec', 1]] });
O('plant', 'กระถางต้นไม้', 1, 1, .9, 2, .22, 'free');
O('fan', 'พัดลม', 1, 1, 1.1, 2, .16, 'free', { dis: [['elec', 1], ['scrap', 1]] });
O('altar', 'โต๊ะหมู่', 2, 1, 1.1, 1, .14, 'wall');
// ร้านค้า
O('shelf', 'ชั้นวางของ', 1, 1, 1.5, 1, .08, 'free', { cont: 'shop', cap: 25, dis: [['scrap', 1], ['plank', 1]] });
O('cooler', 'ตู้แช่', 1, 1, 1.95, 1, .05, 'wall', { cont: 'cooler', cap: 25, dis: [['scrap', 2], ['elec', 1]] });
O('cashier', 'เคาน์เตอร์คิดเงิน', 1, 1, 1, 1, .05, 'front', { cont: 'cash', cap: 12, dis: wood(2, 3) });
O('crate', 'ลังไม้', 1, 1, .85, 1, .1, 'free', { cont: 'crate', cap: 35, dis: wood(2, 4) });
O('boxes', 'กล่องกระดาษ', 1, 1, .95, 1, .12, 'free', { cont: 'boxes', cap: 20 });
O('sacks', 'กระสอบข้าวสาร', 1, 1, .8, 1, .1, 'free', { cont: 'rice', cap: 40 });
O('rack', 'ราวเสื้อผ้า', 1, 1, 1.5, 1, .15, 'free', { cont: 'clothes', cap: 20, dis: [['scrap', 1], ['rag', 3]] });
O('pcdesk', 'โต๊ะคอมพิวเตอร์', 1, 1, 1.2, 1, .08, 'wall', { cont: 'electronics', cap: 12, dis: [['elec', 2], ['plank', 1]] });
O('bchair', 'เก้าอี้ตัดผม', 1, 1, 1.2, 1, .2, 'front', { dis: [['scrap', 2], ['rag', 1]] });
O('vending', 'ตู้กดน้ำ', 1, 1, 1.9, 1, .08, 'wall', { cont: 'vending', cap: 15, dis: [['scrap', 3], ['elec', 2]] });
O('noodlecart', 'รถเข็นก๋วยเตี๋ยว', 2, 1, 1.9, 1, .08, 'front', { cont: 'cart', cap: 20, heat: true, dis: [['scrap', 3], ['plank', 1]] });
// สถานที่ราชการ
O('locker', 'ล็อกเกอร์', 1, 1, 1.85, 1, .08, 'wall', { cont: 'locker', cap: 20, dis: [['scrap', 2]] });
O('gunrack', 'ตู้ปืน', 1, 1, 1.9, 1, .08, 'wall', { cont: 'guns', cap: 30 });
O('filecab', 'ตู้เอกสาร', 1, 1, 1.35, 1, .1, 'wall', { cont: 'office', cap: 15, dis: [['scrap', 2]] });
O('hbed', 'เตียงคนไข้', 1, 2, .85, 1, .07, 'wall', { sleep: 1.05, dis: [['scrap', 2], ['rag', 3]] });
O('medcab', 'ตู้ยา', 1, 1, 1.8, 1, .1, 'wall', { cont: 'med', cap: 15, dis: [['scrap', 1]] });
O('bench', 'ม้านั่ง', 2, 1, .5, 1, .22, 'free', { dis: wood(2, 2) });
O('sdesk', 'โต๊ะนักเรียน', 1, 1, .75, 1, .16, 'front', { dis: wood(1, 2) });
O('board', 'กระดานดำ', 3, 1, 1.9, 0, 0, 'wall');
O('reception', 'เคาน์เตอร์ต้อนรับ', 2, 1, 1.05, 1, .05, 'front', { cont: 'desk', cap: 15, dis: wood(3, 4) });
// อู่/โกดัง
O('toolcab', 'ตู้เครื่องมือช่าง', 1, 1, 1.2, 1, .1, 'wall', { cont: 'tools', cap: 30, dis: [['scrap', 2]] });
O('workbench', 'โต๊ะช่าง', 2, 1, .95, 1, .06, 'wall', { cont: 'tools', cap: 30, dis: wood(3, 4) });
O('tires', 'กองยาง', 1, 1, .8, 1, .12, 'free');
O('lumber', 'กองไม้', 3, 1, .8, 1, .08, 'free', { cont: 'lumber', cap: 60 });
O('barrel', 'ถังน้ำมัน', 1, 1, .95, 1, .18, 'free');
O('hshelf', 'ชั้นวัสดุก่อสร้าง', 2, 1, 2, 1, .08, 'free', { cont: 'hardware', cap: 40, dis: [['scrap', 2], ['plank', 2]] });
O('pump', 'ตู้จ่ายน้ำมัน', 1, 1, 1.6, 1, .14, 'front');
O('gen', 'เครื่องปั่นไฟ', 1, 1, .8, 1, .12, 'free', { hp: 200 });
// กลางแจ้ง
O('stall', 'แผงตลาด', 2, 1, .95, 1, .04, 'front', { cont: 'market', cap: 25, dis: wood(2, 2) });
O('cart', 'รถเข็นขายของ', 2, 1, 2, 1, .06, 'front', { cont: 'cart', cap: 20, dis: [['scrap', 2], ['plank', 1]] });
O('jar', 'โอ่งน้ำฝน', 1, 1, 1, 1, .1, 'free', { jar: 60, hp: 120 });
O('spirit', 'ศาลพระภูมิ', 1, 1, 1.9, 2, .24, 'front');
O('trash', 'ถังขยะ', 1, 1, .9, 2, .28, 'free', { cont: 'trash', cap: 10 });
O('pole', 'เสาไฟฟ้า', 1, 1, 8, 2, .17, 'free');
O('lamp', 'เสาไฟถนน', 1, 1, 5, 2, .12, 'front');
O('mango', 'ต้นมะม่วง', 1, 1, 5, 2, .24, 'free');
O('raintree', 'ต้นจามจุรี', 1, 1, 9, 2, .42, 'free');
O('banana', 'กอกล้วย', 1, 1, 3, 2, .3, 'free');
O('coconut', 'ต้นมะพร้าว', 1, 1, 8, 2, .18, 'free');
O('bamboo', 'กอไผ่', 1, 1, 6, 2, .42, 'free');
O('bush', 'พุ่มไม้', 1, 1, .8, 0, 0, 'free');
O('bike', 'มอเตอร์ไซค์พัง', 1, 2, 1.05, 1, .24, 'free', { dis: [['scrap', 2], ['wire', 1]] });
O('wreck', 'ซากรถ', 2, 4, 1.4, 1, .08, 'free', { cont: 'trunk', cap: 40, dis: [['scrap', 4], ['wire', 1]] });
O('hay', 'กองฟาง', 2, 2, 1.3, 1, .15, 'free');
O('flag', 'เสาธง', 1, 1, 7, 2, .1, 'free');
O('mast', 'เสาส่งสัญญาณ', 2, 2, 22, 1, .15, 'free');
O('radio', 'เครื่องส่งวิทยุอำเภอ', 2, 1, 1.5, 1, .08, 'wall');
O('sign', 'ป้าย', 1, 1, 2.2, 2, .08, 'front');
O('scare', 'หุ่นไล่กา', 1, 1, 1.8, 2, .1, 'front', { dis: [['rag', 2], ['stick', 1]] });
O('watertank', 'แท็งก์น้ำ', 1, 1, 2.1, 1, .05, 'free', { jar: 120 });
O('umbrella', 'โต๊ะร่ม', 1, 1, 2.3, 1, .12, 'free');
O('cone', 'กรวยจราจร', 1, 1, .7, 0, 0, 'free');
O('barrier', 'แผงกั้นจราจร', 2, 1, 1, 1, .3, 'front', { dis: [['scrap', 1]] });
O('booth', 'ป้อมยาม', 1, 1, 2.2, 1, .04, 'front');
// ผู้เล่นสร้าง
O('spikes', 'ขวากไม้ไผ่', 1, 1, .7, 0, 0, 'free', { hp: 260 });
O('canline', 'ราวกระป๋องเตือนภัย', 1, 1, .4, 0, 0, 'free', { hp: 30 });
O('campfire', 'กองไฟ', 1, 1, .4, 0, 0, 'free', { heat: true, hp: 60 });
O('pcrate', 'ลังเก็บของ', 1, 1, .85, 1, .1, 'free', { cont: 'none', cap: 80, hp: 260, dis: wood(2, 3) });
O('mat', 'เสื่อนอน', 1, 2, .06, 0, 0, 'free', { sleep: .9, hp: 40 });
O('plot', 'แปลงผัก', 1, 1, .2, 0, 0, 'free', { hp: 50 });
O('torchstand', 'เสาคบไฟ', 1, 1, 1.6, 2, .1, 'free', { hp: 50 });
// ของประดับเพิ่ม
O('rug', 'พรม', 2, 2, .02, 0, 0, 'free');
O('lotus', 'กอบัว', 1, 1, .4, 0, 0, 'free');
O('tuktuk', 'ซากตุ๊กตุ๊ก', 2, 3, 1.8, 1, .25, 'free', { cont: 'trunk', cap: 20, dis: [['scrap', 3]] });
O('buoy', 'ป้ายหมู่บ้าน', 1, 1, 3, 2, .1, 'front');
O('grave', 'หลุมศพ', 1, 2, .3, 0, 0, 'free');
// ป้อมฐาน
O('baseflag', 'ธงฐาน', 1, 1, 2.6, 2, .1, 'free', { hp: 2000 });
O('spot', 'สปอตไลต์', 1, 1, 1.9, 2, .18, 'free', { hp: 200 });
O('tower', 'หอคอย', 2, 2, 3.2, 1, .12, 'free', { hp: 1600 });
// เนื้อเรื่อง
O('note', 'จดหมาย', 1, 1, .05, 0, 0, 'free');
O('stash', 'กล่องที่ซ่อนไว้', 1, 1, .35, 0, 0, 'free', { cont: 'none', cap: 30 });
// พื้นที่รอบนอก (เลขชนิดอยู่ในเซฟ ของใหม่ต้องต่อท้ายเสมอ)
O('rock', 'ก้อนหิน', 2, 2, 1.5, 1, .22, 'free');
O('cliff', 'ผาหินปูน', 4, 4, 7, 1, .15, 'free');
O('teak', 'ต้นสัก', 1, 1, 11, 2, .26, 'free');
O('log', 'ขอนไม้', 3, 1, .6, 1, .2, 'free', { dis: [['plank', 3], ['stick', 2]] });
O('stump', 'ตอไม้', 1, 1, .5, 2, .3, 'free');
O('fern', 'กอเฟิร์น', 1, 1, .7, 0, 0, 'free');
O('mound', 'จอมปลวก', 1, 1, 1.5, 2, .42, 'free');
O('tent', 'เต็นท์', 2, 3, 1.5, 1, .15, 'free', { sleep: .85, cont: 'camp', cap: 20 });
O('sandbag', 'กระสอบทราย', 2, 1, .9, 1, .14, 'free', { hp: 420, dis: [['rag', 1]] });
O('box20', 'ตู้คอนเทนเนอร์', 3, 6, 2.6, 1, .2, 'free', { cont: 'cargo', cap: 60 });
O('army6', 'ซากรถทหาร', 3, 7, 2.9, 1, .22, 'free', { cont: 'army', cap: 60, dis: [['scrap', 6], ['wire', 2]] });
O('coach', 'ซากรถบัส', 3, 9, 3, 1, .18, 'free', { cont: 'trunk', cap: 60, dis: [['scrap', 6], ['rag', 6]] });
O('jersey', 'แบริเออร์คอนกรีต', 2, 1, .85, 1, .24, 'free');
O('crane', 'เครนท่าเรือ', 3, 3, 13, 1, .2, 'free');
O('nets', 'ราวตากอวน', 3, 1, 1.7, 1, .38, 'free', { dis: [['rope', 3], ['stick', 2]] });
O('logs', 'กองซุง', 5, 3, 1.7, 1, .15, 'free', { cont: 'lumber', cap: 80 });
O('hulk', 'เรือพัง', 2, 5, 1.1, 1, .2, 'free', { cont: 'fishery', cap: 25, dis: wood(5, 6) });
O('silo', 'ไซโลอาหารสัตว์', 4, 4, 10, 1, .2, 'free');
O('pipe', 'ท่อน้ำทิ้งโรงงาน', 2, 4, 1.1, 1, .2, 'free');
O('bollard', 'เสาผูกเรือ', 1, 1, .8, 2, .16, 'free');
// หน้าน้ำหลาก
O('hishelf', 'ชั้นยกของหนีน้ำ', 2, 1, 1.75, 1, .1, 'free', { cont: 'none', cap: 60, hp: 260, dis: wood(3, 4) });
// ของเล่นกับเพื่อน
O('speaker', 'ลำโพงเปิดเพลง', 1, 1, 1.15, 1, .16, 'free', { hp: 120, dis: [['elec', 1], ['plank', 1]] });
O('goal', 'ประตูบอล', 3, 1, 1.7, 0, 0, 'free', { dis: [['bamboo', 2]] });
O('kickoff', 'จุดเขี่ยบอล', 1, 1, .05, 0, 0, 'free', { dis: [['rag', 1]] });
// แต่งบ้าน
O('hammock', 'เปลญวน', 1, 2, 1.1, 1, .14, 'free', { sleep: .85, hp: 60 });
O('bamset', 'ชุดโต๊ะไม้ไผ่', 2, 2, .75, 1, .2, 'free', { hp: 80 });
O('books', 'ชั้นหนังสือ', 1, 1, 1.75, 1, .06, 'wall', { cont: 'none', cap: 20, hp: 80 });
O('frame', 'กรอบรูป', 1, 1, 1.7, 0, 0, 'wall', { hp: 20 });
O('curtain', 'ผ้าม่าน', 1, 1, 2, 0, 0, 'wall', { hp: 20 });
O('wshelf', 'ชั้นติดผนัง', 1, 1, 1.6, 0, 0, 'wall', { cont: 'none', cap: 10, hp: 40 });
O('pots', 'กระถางดอกไม้', 1, 1, .6, 2, .24, 'free', { hp: 30 });
O('lights', 'ไฟราว', 3, 1, 2.3, 0, 0, 'free', { hp: 20 });
O('flamp', 'โคมไฟตั้งพื้น', 1, 1, 1.5, 2, .14, 'wall', { hp: 30 });
O('rug2', 'พรมกลม', 2, 2, .02, 0, 0, 'free', { hp: 20 });
O('rug3', 'เสื่อกก', 2, 1, .02, 0, 0, 'free', { hp: 20 });
O('lantern', 'โคมกระดาษ', 1, 1, 2.2, 0, 0, 'free', { hp: 10 });
O('chime', 'โมบายไม้ไผ่', 1, 1, 2.2, 0, 0, 'free', { hp: 10 });
O('aqua', 'ตู้ปลา', 1, 1, 1.25, 1, .08, 'wall', { hp: 40 });
O('nboard', 'กระดานข่าว', 1, 1, 1.7, 0, 0, 'wall', { hp: 40 });
O('chick', 'ไก่ปูนปั้น', 1, 1, .7, 2, .22, 'free', { hp: 60 });
O('mailbox', 'ตู้จดหมาย', 1, 1, 1.2, 2, .14, 'front', { cont: 'none', cap: 3, hp: 40 });
O('arch', 'ซุ้มประตูไม้', 3, 1, 2.6, 0, 0, 'free', { hp: 200 });
O('mysign', 'ป้ายเขียนเอง', 1, 1, 1.3, 2, .1, 'free', { hp: 60 });
O('hpost', 'เสาเรือน', 1, 1, 2.5, 2, .12, 'free', { hp: 300 });
O('cushion', 'หมอนขวาน', 1, 1, .4, 0, 0, 'free', { hp: 20 });
O('clock', 'นาฬิกาแขวน', 1, 1, 2, 0, 0, 'wall', { hp: 20 });

L.push(...FARM_OBJS); for (const p of PACKS) L.push(...p.objs ?? []);
export const OBJS: readonly ObjDef[] = L;
const idx = new Map(L.map((d, i) => [d.id, i]));
export const OT = (id: string): number => {
  const i = idx.get(id);
  if (i === undefined) throw new Error('unknown object ' + id);
  return i;
};

/** ขนาดพื้นที่วางหลังหมุน */
export const footprint = (d: ObjDef, r: number): [number, number] => (r & 1 ? [d.d, d.w] : [d.w, d.d]);

/** สเปกรถที่ขับได้ */
export interface VehDef {
  id: string; n: string; seats: [number, number, number][]; /** ครึ่งกว้าง ครึ่งยาว */ hw: number; hl: number;
  top: number; acc: number; turn: number; tank: number; use: number; hp: number; cap: number; noise: number; mass: number; open: boolean;
}
export interface VehDef { /** เรือ: ลอยได้เฉพาะบนน้ำ ไม่ใช้กุญแจ แบตเตอรี่ และยาง */ boat?: 'oar' | 'motor'; /** จักรยาน: ถีบเอง ไม่มีเครื่อง */ pedal?: boolean; /** รถเข็น: เดินเข็น ไม่มีที่นั่ง */ cart?: boolean; /** ชื่อที่เก็บของของรถที่ไม่มีเครื่องยนต์ (ไม่มีของให้ค้นตอนแรก) */ box?: string }
export const VEHS: VehDef[] = [
  { id: 'pickup', n: 'รถกระบะ', hw: .92, hl: 2.45, top: 15, acc: 5.5, turn: 1.5, tank: 60, use: .02, hp: 700, cap: 90, noise: 26, mass: 1, open: false,
    seats: [[-.42, .55, .45], [.42, .55, .45], [-.42, .75, -.75], [.42, .75, -.75], [-.42, .75, -1.35], [.42, .75, -1.35], [-.42, .75, -1.95], [.42, .75, -1.95]] },
  { id: 'sedan', n: 'รถเก๋ง', hw: .88, hl: 2.1, top: 17, acc: 6, turn: 1.6, tank: 45, use: .016, hp: 520, cap: 50, noise: 22, mass: .85, open: false,
    seats: [[-.4, .4, .3], [.4, .4, .3], [-.4, .4, -.55], [.4, .4, -.55]] },
  { id: 'tuktuk', n: 'ตุ๊กตุ๊ก', hw: .68, hl: 1.4, top: 11.5, acc: 4.6, turn: 2.2, tank: 25, use: .011, hp: 320, cap: 25, noise: 28, mass: .5, open: true,
    seats: [[0, .62, .1], [-.3, .7, -.82], [.3, .7, -.82]] },
  { id: 'moto', n: 'มอเตอร์ไซค์', hw: .32, hl: .95, top: 16, acc: 7.5, turn: 2.8, tank: 8, use: .006, hp: 170, cap: 8, noise: 24, mass: .22, open: true,
    seats: [[0, .78, -.16], [0, .84, -.58]] },
  { id: 'rowboat', n: 'เรือพาย', hw: .56, hl: 1.85, top: 3, acc: 1.7, turn: 1.25, tank: 1, use: 0, hp: 300, cap: 60, noise: 0, mass: .3, open: true, boat: 'oar',
    seats: [[0, .33, -1.02], [0, .31, -.12], [0, .31, .5], [0, .34, 1.08]] },
  { id: 'longtail', n: 'เรือหางยาว', hw: .64, hl: 3.05, top: 9, acc: 3, turn: 1.1, tank: 20, use: .012, hp: 400, cap: 90, noise: 30, mass: .5, open: true, boat: 'motor',
    seats: [[0, .4, -1.95], [-.26, .33, -.95], [.26, .33, -.95], [-.26, .33, .02], [.26, .33, .02], [0, .33, 1.2]] },
  { id: 'bicycle', n: 'จักรยาน', hw: .26, hl: .88, top: 7.6, acc: 3.4, turn: 2.9, tank: 1, use: 0, hp: 120, cap: 9, noise: 0, mass: .09, open: true, pedal: true, box: 'ตะกร้าจักรยาน',
    seats: [[0, .9, -.3], [0, .74, -.66]] },
  { id: 'pushcart', n: 'รถเข็น', hw: .36, hl: .62, top: 3, acc: 3, turn: 2, tank: 1, use: 0, hp: 200, cap: 120, noise: 0, mass: .12, open: true, cart: true, box: 'รถเข็น', seats: [] },
];

/** ดันวงกลมรัศมี r ออกจากตัวรถ คืนตำแหน่งใหม่และทิศเลียบข้างรถไปหาปลายที่ใกล้กว่า */
export function carPush(v: { k: number; x: number; z: number; a: number }, x: number, z: number, r: number, flip = 1): [number, number, number, number] | null {
  const d = VEHS[v.k], dx = x - v.x, dz = z - v.z; if (dx * dx + dz * dz > (d.hl + r + .3) ** 2) return null;
  const c = Math.cos(v.a), s = Math.sin(v.a), lx = dx * c - dz * s, lz = dx * s + dz * c, hw = d.hw * .94, hl = d.hl * .97, qx = Math.max(-hw, Math.min(hw, lx)), qz = Math.max(-hl, Math.min(hl, lz)), l = Math.hypot(lx - qx, lz - qz); if (l >= r) return null;
  let ox = lx, oz = lz, tx = 0, tz = 0; const side = l > 1e-4 ? Math.abs(lx - qx) > Math.abs(lz - qz) : hw - Math.abs(lx) < hl - Math.abs(lz);
  if (l > 1e-4) { ox = qx + (lx - qx) / l * r; oz = qz + (lz - qz) / l * r; } else if (side) ox = (lx < 0 ? -1 : 1) * (hw + r); else oz = (lz < 0 ? -1 : 1) * (hl + r);
  if (side) tz = Math.abs(lz) < .3 ? flip : Math.sign(lz); else tx = Math.abs(lx) < .2 ? flip : Math.sign(lx);
  return [v.x + ox * c + oz * s, v.z - ox * s + oz * c, tx * c + tz * s, -tx * s + tz * c];
}
