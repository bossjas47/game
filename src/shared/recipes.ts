import { T } from './items';
import { FARM_BUILDS, FARM_CROPS, FARM_RECIPES } from './farmdata';
import { PACKS } from './packs';

export interface Recipe {
  id: string; out: string; n: number; time: number; need: [string, number][]; tools?: string[];
  /** ต้องอยู่ใกล้ไฟ/เตา */
  heat?: boolean; water?: number; tab: 'craft' | 'cook'; skill?: Skill; xp?: number; note?: string;
}
export type Skill = 'melee' | 'guns' | 'build' | 'aid' | 'cook' | 'farm' | 'mech' | 'fit' | 'sneak';
export const SKILLS: Record<Skill, string> = {
  melee: 'อาวุธประชิด', guns: 'ยิงปืน', build: 'งานช่างไม้', aid: 'ปฐมพยาบาล', cook: 'ทำอาหาร',
  farm: 'เกษตร', mech: 'ช่างยนต์', fit: 'ความฟิต', sneak: 'ย่องเบา',
};
export const SKILL_KEYS = Object.keys(SKILLS) as Skill[];
/** XP รวมที่ต้องใช้เพื่อถึงเลเวล */
export const xpFor = (lv: number): number => 60 * lv * lv + 40 * lv;
export const levelOf = (xp: number): number => {
  let l = 0; while (l < 10 && xp >= xpFor(l + 1)) l++; return l;
};

export const RECIPES: Recipe[] = [
  { id: 'bandage', out: 'bandage', n: 1, time: 2.5, need: [['rag', 2]], tab: 'craft', skill: 'aid', xp: 4 },
  { id: 'rope', out: 'rope', n: 1, time: 4, need: [['rag', 4]], tab: 'craft' },
  { id: 'plank', out: 'plank', n: 2, time: 4, need: [['stick', 1]], tools: ['saw'], tab: 'craft', skill: 'build', xp: 5 },
  { id: 'spear', out: 'spear', n: 1, time: 4, need: [['bamboo', 1], ['rope', 1]], tools: ['knife'], tab: 'craft', skill: 'build', xp: 8 },
  { id: 'nailbat', out: 'nailbat', n: 1, time: 4, need: [['stick', 1], ['nails', 8]], tools: ['hammer'], tab: 'craft', skill: 'build', xp: 8 },
  { id: 'slingshot', out: 'slingshot', n: 1, time: 5, need: [['bamboo', 1], ['rag', 2], ['rope', 1]], tools: ['knife'], tab: 'craft' },
  { id: 'molotov', out: 'molotov', n: 1, time: 3, need: [['bottle', 1], ['rag', 1], ['liquor', 4]], tab: 'craft', note: 'ใช้เหล้าขาวทั้งขวด' },
  { id: 'molotov2', out: 'molotov', n: 1, time: 3, need: [['bottle', 1], ['rag', 1], ['gascan', 1]], tab: 'craft', note: 'ใช้น้ำมัน 1 ลิตร' },
  { id: 'torch', out: 'torch', n: 1, time: 3, need: [['stick', 1], ['rag', 2]], tab: 'craft' },
  { id: 'torch2', out: 'torch', n: 1, time: 3, need: [['bamboo', 1], ['rag', 2]], tab: 'craft' },
  { id: 'cracker', out: 'cracker', n: 2, time: 5, need: [['ammo9', 6], ['rag', 1], ['tape', 1]], tab: 'craft' },
  { id: 'rod', out: 'rod', n: 1, time: 5, need: [['bamboo', 1], ['rope', 1], ['nails', 1]], tools: ['knife'], tab: 'craft' },
  { id: 'splint', out: 'splint', n: 1, time: 4, need: [['plank', 1], ['rag', 3]], tab: 'craft', skill: 'aid', xp: 6 },
  { id: 'splint2', out: 'splint', n: 1, time: 4, need: [['bamboo', 1], ['rag', 3]], tools: ['knife'], tab: 'craft', skill: 'aid', xp: 6 },
  { id: 'washrag', out: 'rag', n: 4, time: 5, need: [['dirtyrag', 4]], tools: ['boil'], heat: true, water: 1, tab: 'craft', note: 'ต้มผ้าเปื้อนเลือดให้สะอาด' },
  { id: 'mask', out: 'mask', n: 1, time: 3, need: [['rag', 2]], tab: 'craft', note: 'เย็บจากเศษผ้า กันกลิ่นศพ' },
  { id: 'raincoat', out: 'raincoat', n: 1, time: 6, need: [['plasticbag', 4], ['tape', 1]], tab: 'craft', note: 'ถุงหูหิ้วแปะเทปก็กันฝนได้' },
  { id: 'walkie', out: 'walkie', n: 1, time: 9, need: [['elec', 4], ['wire', 1], ['battery', 1], ['tape', 1]], tools: ['screw'], tab: 'craft', skill: 'mech', xp: 14, note: 'ประกอบจากอะไหล่เก่า คุยข้ามเมืองได้' },
  { id: 'vest', out: 'vest', n: 1, time: 10, need: [['jacket', 1], ['scrap', 4], ['tape', 2]], tab: 'craft', skill: 'build', xp: 15 },

  { id: 'boil', out: 'water', n: 1, time: 5, need: [], tools: ['boil'], heat: true, water: 1, tab: 'cook', note: 'ทำน้ำคลองทุกขวดให้ดื่มได้' },
  { id: 'ricecook', out: 'ricecook', n: 3, time: 7, need: [['rice', 1]], tools: ['boil'], heat: true, water: 2, tab: 'cook', skill: 'cook', xp: 8 },
  { id: 'friedrice', out: 'friedrice', n: 1, time: 5, need: [['ricecook', 1], ['egg', 1], ['fishsauce', 1]], tools: ['cook'], heat: true, tab: 'cook', skill: 'cook', xp: 14 },
  { id: 'noodlesoup', out: 'noodlesoup', n: 1, time: 4, need: [['noodle', 1], ['egg', 1]], tools: ['boil'], heat: true, water: 1, tab: 'cook', skill: 'cook', xp: 8 },
  { id: 'tomyum', out: 'tomyum', n: 1, time: 5, need: [['cannedfish', 1], ['chili', 2], ['fishsauce', 1]], tools: ['boil'], heat: true, water: 1, tab: 'cook', skill: 'cook', xp: 12 },
  { id: 'omelet', out: 'omelet', n: 1, time: 3.5, need: [['egg', 2], ['fishsauce', 1]], tools: ['cook'], heat: true, tab: 'cook', skill: 'cook', xp: 7 },
  { id: 'grillpork', out: 'grillpork', n: 1, time: 5, need: [['pork', 1]], heat: true, tab: 'cook', skill: 'cook', xp: 7 },
  { id: 'grillfish', out: 'grillfish', n: 1, time: 5, need: [['fish', 1]], heat: true, tab: 'cook', skill: 'cook', xp: 7 },
  { id: 'grillchicken', out: 'grillchicken', n: 1, time: 6, need: [['chicken', 1]], heat: true, tab: 'cook', skill: 'cook', xp: 10 },
  { id: 'grillduck', out: 'grillduck', n: 1, time: 6, need: [['duckm', 1]], heat: true, tab: 'cook', skill: 'cook', xp: 10 },
  { id: 'grillcorn', out: 'grillcorn', n: 1, time: 4, need: [['corn', 1]], heat: true, tab: 'cook', skill: 'cook', xp: 5 },
  { id: 'stirveg', out: 'stirveg', n: 1, time: 4, need: [['morning', 2], ['chili', 1], ['fishsauce', 1]], tools: ['cook'], heat: true, tab: 'cook', skill: 'cook', xp: 9 },
  { id: 'firework', out: 'firework', n: 1, time: 8, need: [['ammo9', 8], ['bamboo', 1], ['rag', 1], ['tape', 1]], tab: 'craft' },
];

export type BuildCat = 'house' | 'furn' | 'deco' | 'guard' | 'farm' | 'play';
export const BUILD_CATS: [BuildCat, string][] = [['house', 'ตัวบ้าน'], ['furn', 'เครื่องเรือน'], ['deco', 'ตกแต่ง'], ['guard', 'ป้องกัน'], ['farm', 'ทำกิน'], ['play', 'เล่นกัน']];
export interface Build {
  id: string; n: string; d: string; time: number; need: [string, number][]; tools?: string[];
  /** edge = วางบนขอบช่อง, obj = วางบนช่อง */
  on: 'edge' | 'obj' | /** ปูเป็นช่อง ดู home.ts */ 'tile' | /** ทาสี */ 'paint'; out: string; xp?: number;
  /** หมวดในหน้าก่อสร้าง */ cat: BuildCat; /** รูปในรายการ: ชื่อไอคอน หรือ @ ตามด้วยไอดีของ */ ic: string; /** วางชิ้นเดียวแล้วจบ ไม่วางต่อเนื่อง */ one?: boolean;
}
export const BUILDS: Build[] = [
  { id: 'wall', n: 'ผนังไม้', d: 'กั้นทางและบังสายตา', time: 5, need: [['plank', 3], ['nails', 6]], tools: ['hammer'], on: 'edge', out: 'pwall', xp: 14, cat: 'house', ic: 'build' },
  { id: 'door', n: 'ประตูไม้', d: 'เปิดปิดได้', time: 6, need: [['plank', 3], ['nails', 6], ['scrap', 1]], tools: ['hammer'], on: 'edge', out: 'pdoor', xp: 16, cat: 'house', ic: 'build', one: true },
  { id: 'fence', n: 'รั้วไม้เตี้ย', d: 'ซอมบี้ต้องปีน ชะลอฝูงได้', time: 3, need: [['plank', 1], ['nails', 3]], tools: ['hammer'], on: 'edge', out: 'lowfence', xp: 6, cat: 'house', ic: 'build' },
  { id: 'spikes', n: 'ขวากไม้ไผ่', d: 'แทงซอมบี้ที่เดินผ่าน พังได้', time: 5, need: [['bamboo', 3], ['rope', 1]], tools: ['knife'], on: 'obj', out: 'spikes', xp: 12, cat: 'guard', ic: 'panic' },
  { id: 'canline', n: 'ราวกระป๋องเตือนภัย', d: 'ส่งเสียงดังเมื่อซอมบี้เดินผ่าน', time: 3, need: [['rope', 1], ['bottle', 2]], on: 'obj', out: 'canline', xp: 6, cat: 'guard', ic: 'panic' },
  { id: 'campfire', n: 'กองไฟ', d: 'ทำอาหาร ต้มน้ำ ให้แสงสว่าง', time: 3, need: [['stone', 4], ['plank', 1]], on: 'obj', out: 'campfire', xp: 4, cat: 'farm', ic: 'pain', one: true },
  { id: 'campfire2', n: 'กองไฟ (ไม้ไผ่)', d: 'ทำอาหาร ต้มน้ำ ให้แสงสว่าง', time: 3, need: [['stone', 4], ['bamboo', 1]], on: 'obj', out: 'campfire', xp: 4, cat: 'farm', ic: 'pain', one: true },
  { id: 'crate', n: 'ลังเก็บของ', d: 'คลังกลางของทีม', time: 5, need: [['plank', 3], ['nails', 6]], tools: ['hammer'], on: 'obj', out: 'pcrate', xp: 10, cat: 'furn', ic: 'bag' },
  { id: 'mat', n: 'เสื่อนอน', d: 'นอนพักและตั้งจุดเกิดใหม่', time: 4, need: [['rag', 6]], on: 'obj', out: 'mat', xp: 4, cat: 'furn', ic: 'sleep', one: true },
  { id: 'jar', n: 'โอ่งรองน้ำฝน', d: 'เก็บน้ำฝนไว้ดื่ม', time: 6, need: [['scrap', 3], ['stone', 6]], on: 'obj', out: 'jar', xp: 10, cat: 'farm', ic: 'water', one: true },
  { id: 'plot', n: 'แปลงผัก', d: 'ปลูกผักบนพื้นดินหรือหญ้า', time: 4, need: [], tools: ['dig'], on: 'obj', out: 'plot', xp: 6, cat: 'farm', ic: 'food' },
  { id: 'gen', n: 'เครื่องปั่นไฟ', d: 'วางนอกบ้าน เติมน้ำมันแล้วทั้งหลังจะมีไฟ', time: 2, need: [['generator', 1]], on: 'obj', out: 'gen', cat: 'house', ic: '@generator', one: true },
  { id: 'torchstand', n: 'เสาคบไฟ', d: 'ให้แสงสว่างรอบฐาน', time: 3, need: [['bamboo', 1], ['rag', 2]], on: 'obj', out: 'torchstand', xp: 5, cat: 'guard', ic: 'pain' },
  { id: 'baseflag', n: 'ธงฐาน', d: 'ปักให้รู้ว่าฐานอยู่ตรงนี้ ตายแล้วกลับมาเกิดที่ธง คืนบุกใหญ่ต้องรักษาไว้ให้ได้', time: 4, need: [['bamboo', 2], ['rag', 3]], on: 'obj', out: 'baseflag', xp: 8, cat: 'guard', ic: 'flag', one: true },
  { id: 'spot', n: 'สปอตไลต์', d: 'ต้องอยู่ใกล้เครื่องปั่นไฟไม่เกิน 14 ม. ซอมบี้ที่โดนส่องเดินช้าลง กระสือไม่กล้าเข้า', time: 6, need: [['elec', 2], ['wire', 2], ['scrap', 2]], tools: ['screw'], on: 'obj', out: 'spot', xp: 16, cat: 'guard', ic: 'spot', one: true },
  { id: 'tower', n: 'หอคอย', d: 'ปีนขึ้นไปเฝ้าและยิงข้ามรั้วได้ ขึ้นได้ 2 คน ต้องสร้างกลางแจ้ง', time: 12, need: [['plank', 8], ['nails', 16], ['rope', 2], ['bamboo', 4]], tools: ['hammer'], on: 'obj', out: 'tower', xp: 30, cat: 'guard', ic: 'tower', one: true },
  { id: 'hishelf', n: 'ชั้นยกของหนีน้ำ', d: 'เก็บของได้ 60 กก. ของบนชั้นไม่โดนน้ำท่วมเลย', time: 6, need: [['plank', 4], ['nails', 8]], tools: ['hammer'], on: 'obj', out: 'hishelf', xp: 12, cat: 'furn', ic: 'shelf' },
  { id: 'sandbag', n: 'กระสอบทราย', d: 'วางในเขตฐาน 16 ม. รอบธง น้ำท่วมในฐานลดลงกองละ 3 ซม. สูงสุด 40 ซม.', time: 5, need: [['rag', 2]], tools: ['dig'], on: 'obj', out: 'sandbag', xp: 6, cat: 'guard', ic: 'sand' },
  { id: 'sandbag2', n: 'กระสอบทราย (ใช้มือโกย)', d: 'ไม่ต้องมีพลั่วแต่ช้ากว่า ได้ผลเท่ากัน น้ำท่วมในฐานลดลงกองละ 3 ซม.', time: 12, need: [['rag', 2]], on: 'obj', out: 'sandbag', xp: 6, cat: 'guard', ic: 'sand' },
  { id: 'speaker', n: 'ลำโพงเปิดเพลง', d: 'เปิดเพลงให้ทุกคนฟัง เต้นข้าง ๆ แล้วหายเครียด แต่ซอมบี้แถวนั้นก็ได้ยิน', time: 6, need: [['plank', 1], ['elec', 2], ['wire', 1], ['battery', 2]], on: 'obj', out: 'speaker', xp: 10, cat: 'play', ic: 'music' },
  { id: 'kickoff', n: 'จุดเขี่ยบอล', d: 'ได้ลูกบอลหนึ่งลูก เดินชนเพื่อเลี้ยง กดเตะเพื่อยิง', time: 3, need: [['rag', 3], ['tape', 1]], on: 'obj', out: 'kickoff', xp: 4, cat: 'play', ic: 'ball', one: true },
  { id: 'goal', n: 'ประตูบอล', d: 'วางสองฝั่ง ห่างจากจุดเขี่ยไม่เกิน 40 ม. บอลเข้าแล้วนับคะแนนให้', time: 5, need: [['bamboo', 3], ['rope', 1]], on: 'obj', out: 'goal', xp: 6, cat: 'play', ic: 'goal' },
  // บ้านของเรา
  { id: 'window', n: 'ผนังหน้าต่าง', d: 'มองและยิงลอดได้ ตอกไม้กั้นเพิ่มได้', time: 6, need: [['plank', 3], ['nails', 6], ['bottle', 1]], tools: ['hammer'], on: 'edge', out: 'pwin', xp: 16, cat: 'house', ic: 'build' },
  { id: 'hpost', n: 'เสาเรือน', d: 'ค้ำหลังคาให้มุงได้ไกลจากผนัง', time: 3, need: [['plank', 2], ['nails', 4]], tools: ['hammer'], on: 'obj', out: 'hpost', xp: 6, cat: 'house', ic: 'build' },
  { id: 'roof1', n: 'หลังคาสังกะสี', d: 'กันฝนกันแดด คิดวัสดุต่อช่อง', time: 1.2, need: [['scrap', 1], ['nails', 2]], tools: ['hammer'], on: 'tile', out: 'r1', xp: 2, cat: 'house', ic: 'build' },
  { id: 'roof2', n: 'หลังคากระเบื้อง', d: 'กันฝนกันแดด คิดวัสดุต่อช่อง', time: 1.4, need: [['plank', 1], ['stone', 2]], tools: ['hammer'], on: 'tile', out: 'r2', xp: 2, cat: 'house', ic: 'build' },
  { id: 'roof3', n: 'หลังคาจาก', d: 'กันฝนกันแดด คิดวัสดุต่อช่อง', time: 1.2, need: [['bamboo', 1]], tools: ['knife'], on: 'tile', out: 'r3', xp: 2, cat: 'house', ic: 'build' },
  { id: 'unroof', n: 'รื้อหลังคา', d: 'รื้อหลังคาที่มุงเอง ได้วัสดุคืนบางส่วน', time: .8, need: [], tools: ['hammer'], on: 'tile', out: 'r0', cat: 'house', ic: 'craft' },
  { id: 'floor1', n: 'พื้นไม้กระดาน', d: 'ปูบนดินหรือทับพื้นเดิม คิดวัสดุต่อช่อง', time: 1, need: [['plank', 1], ['nails', 1]], tools: ['hammer'], on: 'tile', out: 'f6', xp: 2, cat: 'house', ic: 'build' },
  { id: 'floor2', n: 'พื้นปูน', d: 'ปูบนดินหรือทับพื้นเดิม คิดวัสดุต่อช่อง', time: 1, need: [['stone', 2]], on: 'tile', out: 'f11', xp: 2, cat: 'house', ic: 'build' },
  { id: 'floor3', n: 'พื้นกระเบื้อง', d: 'ปูบนดินหรือทับพื้นเดิม คิดวัสดุต่อช่อง', time: 1.2, need: [['stone', 3]], on: 'tile', out: 'f5', xp: 2, cat: 'house', ic: 'build' },
  { id: 'unfloor', n: 'รื้อพื้น', d: 'คืนเป็นพื้นเดิม ได้วัสดุคืนบางส่วน', time: .8, need: [], on: 'tile', out: 'f-1', cat: 'house', ic: 'craft' },
  { id: 'arch', n: 'ซุ้มประตูไม้', d: 'ตั้งคร่อมทางเข้าบ้าน เดินลอดได้', time: 6, need: [['plank', 4], ['nails', 8]], tools: ['hammer'], on: 'obj', out: 'arch', xp: 10, cat: 'house', ic: 'build', one: true },
  // เครื่องเรือน
  { id: 'bed1', n: 'เตียงไม้', d: 'หลับสบายกว่าเสื่อ', time: 7, need: [['plank', 4], ['nails', 6], ['rag', 4]], tools: ['hammer'], on: 'obj', out: 'bed1', xp: 12, cat: 'furn', ic: 'sleep', one: true },
  { id: 'bed2', n: 'เตียงใหญ่', d: 'นอนได้สองคน หลับสบาย', time: 9, need: [['plank', 6], ['nails', 8], ['rag', 6]], tools: ['hammer'], on: 'obj', out: 'bed2', xp: 14, cat: 'furn', ic: 'sleep', one: true },
  { id: 'hammock', n: 'เปลญวน', d: 'งีบใต้ร่มไม้หรือชายคา', time: 5, need: [['bamboo', 2], ['rope', 2], ['rag', 4]], on: 'obj', out: 'hammock', xp: 8, cat: 'furn', ic: 'sleep', one: true },
  { id: 'sofa', n: 'โซฟา', d: 'นั่งเอนหลังพักได้', time: 7, need: [['plank', 3], ['nails', 4], ['rag', 6]], tools: ['hammer'], on: 'obj', out: 'sofa', xp: 10, cat: 'furn', ic: 'sleep', one: true },
  { id: 'table2', n: 'โต๊ะ', d: 'โต๊ะไม้ตัวยาว', time: 5, need: [['plank', 4], ['nails', 6]], tools: ['hammer'], on: 'obj', out: 'table2', xp: 8, cat: 'furn', ic: 'build' },
  { id: 'table1', n: 'โต๊ะเล็ก', d: 'โต๊ะไม้ตัวเล็ก', time: 4, need: [['plank', 2], ['nails', 4]], tools: ['hammer'], on: 'obj', out: 'table1', xp: 6, cat: 'furn', ic: 'build' },
  { id: 'bench', n: 'ม้านั่งไม้', d: 'ตั้งหน้าบ้านไว้นั่งคุยกัน', time: 4, need: [['plank', 3], ['nails', 4]], tools: ['hammer'], on: 'obj', out: 'bench', xp: 6, cat: 'furn', ic: 'build' },
  { id: 'bamset', n: 'ชุดโต๊ะไม้ไผ่', d: 'โต๊ะเตี้ยกับแคร่ไม้ไผ่ ล้อมวงกินข้าว', time: 6, need: [['bamboo', 5], ['rope', 2]], tools: ['knife'], on: 'obj', out: 'bamset', xp: 10, cat: 'furn', ic: 'build', one: true },
  { id: 'wardrobe', n: 'ตู้เสื้อผ้า', d: 'เก็บของได้ 30 กก.', time: 7, need: [['plank', 6], ['nails', 8]], tools: ['hammer'], on: 'obj', out: 'wardrobe', xp: 12, cat: 'furn', ic: 'shelf', one: true },
  { id: 'drawer', n: 'ตู้ลิ้นชัก', d: 'เก็บของได้ 15 กก.', time: 5, need: [['plank', 3], ['nails', 6]], tools: ['hammer'], on: 'obj', out: 'drawer', xp: 8, cat: 'furn', ic: 'shelf' },
  { id: 'books', n: 'ชั้นหนังสือ', d: 'เก็บของได้ 20 กก.', time: 5, need: [['plank', 4], ['nails', 6]], tools: ['hammer'], on: 'obj', out: 'books', xp: 8, cat: 'furn', ic: 'shelf' },
  { id: 'wshelf', n: 'ชั้นติดผนัง', d: 'แขวนผนัง เก็บของได้ 10 กก.', time: 3, need: [['plank', 1], ['nails', 3]], tools: ['hammer'], on: 'obj', out: 'wshelf', xp: 4, cat: 'furn', ic: 'shelf' },
  { id: 'cushion', n: 'หมอนขวาน', d: 'วางบนเสื่อหรือแคร่ เอนหลังสบาย', time: 3, need: [['rag', 4]], on: 'obj', out: 'cushion', xp: 3, cat: 'furn', ic: 'sleep' },
  // ตกแต่ง
  { id: 'paint', n: 'ทาสี', d: 'ทาบ้านทั้งหลังหรือผนังไม้ที่สร้างเอง เลือกได้ 10 สี', time: 2, need: [], on: 'paint', out: 'paint', cat: 'deco', ic: 'pin' },
  { id: 'mysign', n: 'ป้ายเขียนเอง', d: 'เขียนข้อความได้ 24 ตัวอักษร แก้ได้ทุกเมื่อ', time: 4, need: [['plank', 2], ['nails', 3]], tools: ['hammer'], on: 'obj', out: 'mysign', xp: 5, cat: 'deco', ic: 'paper', one: true },
  { id: 'nboard', n: 'กระดานข่าว', d: 'แขวนผนัง เขียนข้อความได้ 24 ตัวอักษร', time: 4, need: [['plank', 2], ['nails', 3]], tools: ['hammer'], on: 'obj', out: 'nboard', xp: 5, cat: 'deco', ic: 'paper', one: true },
  { id: 'rug', n: 'พรมสี่เหลี่ยม', d: 'ปูพื้น วางของทับได้', time: 4, need: [['rag', 6]], on: 'obj', out: 'rug', xp: 4, cat: 'deco', ic: 'build' },
  { id: 'rug2', n: 'พรมกลม', d: 'ปูพื้น วางของทับได้', time: 4, need: [['rag', 6]], on: 'obj', out: 'rug2', xp: 4, cat: 'deco', ic: 'build' },
  { id: 'rug3', n: 'เสื่อกก', d: 'ปูพื้น วางของทับได้', time: 3, need: [['bamboo', 1], ['rag', 1]], on: 'obj', out: 'rug3', xp: 3, cat: 'deco', ic: 'build' },
  { id: 'curtain', n: 'ผ้าม่าน', d: 'แขวนที่หน้าต่างหรือผนัง', time: 2, need: [['rag', 3]], on: 'obj', out: 'curtain', xp: 3, cat: 'deco', ic: 'build' },
  { id: 'frame', n: 'กรอบรูป', d: 'แขวนผนัง รูปไม่ซ้ำกัน', time: 2, need: [['plank', 1], ['nails', 1]], on: 'obj', out: 'frame', xp: 3, cat: 'deco', ic: 'build' },
  { id: 'clock', n: 'นาฬิกาแขวน', d: 'แขวนผนังบ้าน', time: 3, need: [['elec', 1], ['battery', 1]], on: 'obj', out: 'clock', xp: 4, cat: 'deco', ic: 'build' },
  { id: 'plant', n: 'กระถางต้นไม้', d: 'ตั้งในบ้านหรือหน้าบ้าน', time: 2, need: [['stone', 1], ['stick', 1]], on: 'obj', out: 'plant', xp: 3, cat: 'deco', ic: 'food' },
  { id: 'pots', n: 'กระถางดอกไม้', d: 'ดอกไม้สามกระถาง', time: 3, need: [['stone', 3]], on: 'obj', out: 'pots', xp: 3, cat: 'deco', ic: 'food' },
  { id: 'lights', n: 'ไฟราว', d: 'สว่างเมื่อมีไฟฟ้า ขึงยาว 3 ช่อง', time: 4, need: [['wire', 1], ['elec', 1], ['bamboo', 2]], on: 'obj', out: 'lights', xp: 6, cat: 'deco', ic: 'sun' },
  { id: 'flamp', n: 'โคมไฟตั้งพื้น', d: 'สว่างเมื่อมีไฟฟ้า', time: 4, need: [['wire', 1], ['elec', 1], ['scrap', 1]], on: 'obj', out: 'flamp', xp: 6, cat: 'deco', ic: 'sun' },
  { id: 'lantern', n: 'โคมกระดาษ', d: 'แขวนใต้หลังคา จุดเทียนสว่างทุกคืน', time: 3, need: [['bamboo', 1], ['rag', 1]], on: 'obj', out: 'lantern', xp: 4, cat: 'deco', ic: 'sun' },
  { id: 'chime', n: 'โมบายไม้ไผ่', d: 'แขวนใต้หลังคา แกว่งตามลม', time: 3, need: [['bamboo', 1], ['rope', 1]], on: 'obj', out: 'chime', xp: 4, cat: 'deco', ic: 'build' },
  { id: 'aqua', n: 'ตู้ปลา', d: 'มีปลาว่ายอยู่ข้างใน สว่างเมื่อมีไฟฟ้า', time: 4, need: [['bottle', 4], ['plank', 1]], on: 'obj', out: 'aqua', xp: 6, cat: 'deco', ic: 'water' },
  { id: 'chick', n: 'ไก่ปูนปั้น', d: 'ตั้งเฝ้าหน้าบ้าน', time: 4, need: [['stone', 4]], on: 'obj', out: 'chick', xp: 4, cat: 'deco', ic: 'build' },
  { id: 'mailbox', n: 'ตู้จดหมาย', d: 'ฝากของชิ้นเล็กไว้ให้เพื่อน เก็บได้ 3 กก.', time: 3, need: [['plank', 2], ['nails', 2]], tools: ['hammer'], on: 'obj', out: 'mailbox', xp: 4, cat: 'deco', ic: 'paper' },
];
/** ของที่ต้องใช้ตอกไม้กั้นประตู/หน้าต่าง ต่อ 1 แผ่น */
export const BARRICADE: [string, number][] = [['plank', 1], ['nails', 2]];
/** แผ่นเหล็กเสริมประตู หน้าต่าง ผนังไม้ ต่อ 1 ชั้น */
export const PLATE: [string, number][] = [['scrap', 2], ['nails', 4]];
/** ซ่อมชั้นไม้หรือชั้นเหล็กให้เต็ม */
export const MEND: Record<'wood' | 'iron', [string, number][]> = { wood: [['plank', 1], ['nails', 2]], iron: [['scrap', 1], ['nails', 2]] };
/** ตั้งบานประตูใหม่หลังพัง */
export const REHANG: Record<'wood' | 'iron', [string, number][]> = { wood: [['plank', 2], ['nails', 4]], iron: [['scrap', 2], ['nails', 4]] };

export const CROPS: Record<string, { n: string; hours: number; out: string; yield: [number, number]; seed: string; color: number }> = {
  morning: { n: 'ผักบุ้ง', hours: 30, out: 'morning', yield: [3, 5], seed: 's_morning', color: 0x3f8f3a },
  chili: { n: 'พริก', hours: 54, out: 'chili', yield: [6, 12], seed: 's_chili', color: 0xd32a1e },
  corn: { n: 'ข้าวโพด', hours: 66, out: 'corn', yield: [3, 5], seed: 's_corn', color: 0xf2c23a },
  pumpkin: { n: 'ฟักทอง', hours: 84, out: 'pumpkin', yield: [1, 3], seed: 's_pumpkin', color: 0xd9822b },
};

export interface Prof {
  id: string; n: string; d: string; skills: Partial<Record<Skill, number>>; items: [string, number][];
  /** สีชุด: เสื้อ กางเกง เครื่องประดับ */
  shirt: number; pants: number; acc: number; hat?: 'cap' | 'ngob' | 'helmet' | 'band' | 'chef';
}
/** 8 อาชีพ ทีม 7 คนเลือกได้ไม่ซ้ำกัน */
export const PROFS: Prof[] = [
  { id: 'rescue', n: 'กู้ภัย', d: 'แบกของได้มากกว่าคนอื่น ชุบเพื่อนไวขึ้นเท่าตัว', skills: { fit: 2, aid: 1 }, items: [['crowbar', 1], ['flashlight', 1], ['walkie', 1], ['bandage', 2], ['splint', 1], ['water', 1]], shirt: 0xe8641e, pants: 0x2a3038, acc: 0xd8f03a, hat: 'helmet' },
  { id: 'nurse', n: 'พยาบาล', d: 'ทำแผลไว รักษาได้ผลดีกว่า และลดโอกาสติดเชื้อให้เพื่อน', skills: { aid: 4 }, items: [['firstaid', 1], ['bandage', 4], ['betadine', 1], ['suture', 1], ['para', 1], ['water', 1]], shirt: 0xf2f4f5, pants: 0xe6eaec, acc: 0x3aa0a8 },
  { id: 'police', n: 'ตำรวจ', d: 'ยิงแม่น บรรจุกระสุนไว เริ่มพร้อมปืนพก', skills: { guns: 4 }, items: [['pistol', 1], ['ammo9', 24], ['flashlight', 1], ['walkie', 1], ['gunkit', 1], ['water', 1]], shirt: 0x9a7f52, pants: 0x8a7048, acc: 0x2a2320, hat: 'cap' },
  { id: 'carpenter', n: 'ช่างไม้', d: 'สร้างและตอกไม้เร็วขึ้น สิ่งก่อสร้างทนกว่าเดิม', skills: { build: 4 }, items: [['hammer', 1], ['saw', 1], ['nails', 40], ['plank', 4], ['water', 1]], shirt: 0x8f5a34, pants: 0x4d5a66, acc: 0xf0c23a, hat: 'helmet' },
  { id: 'mechanic', n: 'ช่างยนต์', d: 'ต่อสายตรงสตาร์ทรถได้ ซ่อมรถและเครื่องปั่นไฟไว', skills: { mech: 4 }, items: [['wrench', 1], ['screwdriver', 1], ['tape', 1], ['gascan', 1], ['water', 1]], shirt: 0x2f5a8f, pants: 0x2a4a74, acc: 0xc8322a, hat: 'cap' },
  { id: 'farmer', n: 'ชาวนา', d: 'ปลูกผักโตไวและได้ผลผลิตเพิ่ม เหนื่อยช้า', skills: { farm: 4, fit: 1 }, items: [['sickle', 1], ['hoe', 1], ['pakaoma', 1], ['s_morning', 8], ['s_chili', 6], ['s_corn', 6], ['water', 1]], shirt: 0x2b3a6b, pants: 0x25305a, acc: 0xb23a3a, hat: 'ngob' },
  { id: 'cook', n: 'แม่ครัว', d: 'อาหารที่ปรุงอิ่มกว่าเดิม 40% และทำได้เร็ว', skills: { cook: 4 }, items: [['cleaver', 1], ['pan', 1], ['pot', 1], ['fishsauce', 1], ['rice', 2], ['egg', 4], ['ors', 2], ['water', 1]], shirt: 0xf0ece2, pants: 0x3a3a40, acc: 0xd8452e, hat: 'chef' },
  { id: 'boxer', n: 'นักมวย', d: 'ถีบซอมบี้ล้มง่าย ตีแรง แรงเหลือเฟือ', skills: { melee: 3, fit: 3 }, items: [['bandage', 2], ['inhaler', 1], ['energy', 2], ['stick', 1], ['water', 1]], shirt: 0xc99a72, pants: 0xc42222, acc: 0xf0c23a, hat: 'band' },
];

RECIPES.push(...FARM_RECIPES); BUILDS.push(...FARM_BUILDS); Object.assign(CROPS, FARM_CROPS);
for (const p of PACKS) { RECIPES.push(...p.recipes ?? []); BUILDS.push(...p.builds ?? []); }
for (const r of RECIPES) { T(r.out); r.need.forEach(n => T(n[0])); }
for (const b of BUILDS) b.need.forEach(n => T(n[0]));
for (const p of PROFS) p.items.forEach(n => T(n[0]));
for (const k in CROPS) { T(CROPS[k].out); T(CROPS[k].seed); }
