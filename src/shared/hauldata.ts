/** ของในระบบเสี่ยงมากได้มาก: ของมีค่า อุปกรณ์เปิดตู้เซฟกับห้องล็อก และของรางวัลจากที่อันตราย (ต่อท้ายรายการเดิม ห้ามแทรก) */
import type { ItemDef } from './items';
import type { Pack } from './packs';

const I = (id: string, n: string, w: number, cat: ItemDef['cat'], m: ItemDef['m'], val: number, x: Partial<ItemDef> = {}): ItemDef => ({ id, n, w, cat, m, val, ...x });
export const HAUL: Pack = {
  items: [
    I('goldneck', 'สร้อยทอง', .04, 'mat', ['necklace', 0xe0b030, 0xb8861e], 1500, { st: 20, d: 'รถพุ่มพวงรับซื้อราคาดี' }),
    I('gemring', 'แหวนพลอย', .02, 'mat', ['ring', 0xd8c070, 0xb01e3c], 800, { st: 20, d: 'เล็กนิดเดียว แต่แลกข้าวได้หลายวัน' }),
    I('keyring', 'พวงกุญแจ', .15, 'tool', ['keyring', 0xb8bec4, 0x8a5a33], 180, { uses: 3, unit: 'ห้อง', tool: ['keys'], d: 'ไขประตูเหล็กได้เงียบ ๆ พวงหนึ่งลองได้สามห้อง' }),
    I('stetho', 'หูฟังแพทย์', .2, 'tool', ['stetho', 0x2a2e34, 0xb8bec4], 260, { tool: ['hear'], d: 'แนบฟังตู้เซฟแล้วหมุนหารหัสได้เร็วขึ้นมาก' }),
    I('fieldkit', 'กระเป๋าแพทย์สนาม', 1.5, 'med', ['medbag', 0x5a6440, 0xd8d2b8], 900, { uses: 9, unit: 'ครั้ง', med: { kind: 'kit', q: 1.5 }, d: 'ล้างและพันแผลได้ในขั้นเดียว ใช้ได้นานกว่ากระเป๋าพยาบาล' }),
    I('hvest', 'เสื้อเกราะหนัก', 4.6, 'wear', ['vest', 0x4a5236], 2600, { armor: { slot: 'body', def: .62, bite: .62 }, warm: 3, d: 'หนัก แต่เขี้ยวกับกระสุนเข้ายากกว่าเสื้อเกราะตำรวจ' }),
    I('toolbox', 'กล่องเครื่องมือช่าง', 3.4, 'tool', ['toolbox', 0xb83028, 0xb8bec4], 620, { tool: ['hammer', 'saw', 'wrench', 'screw'], d: 'ค้อน เลื่อย ประแจ และไขควงในกล่องเดียว' }),
    I('armypack', 'เป้สนามทหาร', 1.9, 'wear', ['backpack', 0x5c6440, 0x444c30], 1500, { bag: 23, d: 'ใบใหญ่ที่สุดเท่าที่หาได้' }),
  ],
  loot: {
    /** รางวัลของที่อันตรายปานกลางและที่อันตรายมาก สุ่มออกครั้งละชิ้น */
    prize2: { rolls: [1, 1], none: 0, t: [['ammo9', 9, 12, 30], ['shell', 6, 8, 16], ['antibio', 6, 1, 2], ['gunkit', 5], ['saline', 4, 1, 2], ['firstaid', 6], ['walkie', 4], ['keyring', 6], ['hikingbag', 3.5], ['vest', 3], ['toolbox', 3.5], ['stetho', 2.5], ['goldneck', 3], ['gemring', 4], ['carbatt', 2], ['pistol', 2], ['sword', .7], ['serum', .4]] },
    prize3: { rolls: [1, 1], none: 0, t: [['ammo9', 6, 24, 48], ['shell', 6, 12, 24], ['ammo308', 7, 10, 24], ['fieldkit', 7], ['hvest', 5], ['armypack', 5], ['rifle', 3], ['shotgun', 4], ['toolbox', 5], ['keyring', 4], ['goldneck', 5, 1, 2], ['serum', 2], ['generator', 1.2], ['walkie', 3], ['stetho', 2]] },
  },
  more: {
    safe: [['goldneck', 9, 1, 3], ['gemring', 8, 1, 2], ['baht', 14, 200, 900], ['keyring', 2.5]],
    desk: [['keyring', 1.3]], drawer: [['keyring', .45], ['gemring', .3]], office: [['keyring', 1.4]], locker: [['keyring', .9]], wardrobe: [['goldneck', .2], ['gemring', .35]],
    med: [['stetho', 1]], c_nurse: [['stetho', .9]], tools: [['toolbox', .5]], c_police: [['keyring', 1.3]], c_worker: [['keyring', .9]], corpse: [['keyring', .3], ['gemring', .3]],
  },
};
