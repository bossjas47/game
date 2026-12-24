/** นาฬิกาปลุก คีมตัดเหล็ก แท่งระเบิด หน้าไม้ ถังดับเพลิง และลายแทง */
import type { Pack } from '../packs';
import { gi, go } from './make';

export const BLAST: Pack = {
  items: [
    gi('alarmclk', 'นาฬิกาปลุก', .4, 'tool', ['alarmclk', 0xc8322a, 0xf2ead8], 120, { st: 4, d: 'ตั้งเวลาแล้ววางทิ้งไว้ ซอมบี้จะแห่ไปหาเสียง' }),
    gi('cutter', 'คีมตัดเหล็ก', 2.6, 'tool', ['cutter', 0xb83028, 0x767c82], 380, { tool: ['cut'], d: 'ตัดรั้วตาข่ายกับแม่กุญแจได้เงียบ ๆ ซอมบี้ก็เดินตามเข้าช่องนั้นได้' }),
    gi('dynamite', 'แท่งระเบิด', .35, 'weapon', ['dynamite', 0xb8322a, 0xd8c8a0], 900, { st: 4, throws: 'blast', d: 'ของจากเหมือง พังกำแพง ประตูเหล็ก ตู้เซฟ หรือรังซอมบี้ได้ แต่ดังไปทั้งย่าน ต้องมีไฟแช็ก' }),
    gi('crossbow', 'หน้าไม้', 2.8, 'gun', ['crossbow', 0x7a4a26, 0x3a3e42], 1500, { gun: { dmg: 88, range: 17, spread: .035, time: .7, mag: 1, ammo: 'bolt', noise: 3, reload: 1.9, two: true, bow: true }, d: 'ยิงเงียบ ลูกที่ไม่หักเดินไปเก็บกลับมาใช้ซ้ำได้' }),
    gi('bolt', 'ลูกหน้าไม้', .07, 'ammo', ['bolt', 0x9a7a4a, 0xb8322a], 24, { st: 24, d: 'ใช้กับหน้าไม้ เก็บกลับมาใช้ใหม่ได้ถ้าไม่หัก' }),
    gi('exting', 'ถังดับเพลิง', 4.2, 'tool', ['exting', 0xc22a22, 0x1c1e20], 420, { uses: 100, unit: '%', d: 'ถือแล้วกดปุ่มโจมตีเพื่อพ่น ดับไฟ และทำให้ซอมบี้ปล่อยเพื่อนที่โดนจับ' }),
    gi('tmap', 'ลายแทง', .02, 'tool', ['tmap', 0xd8c08a, 0x8a3a24], 500, { d: 'เปิดแล้วได้จุดบนแผนที่ พกจอบหรือพลั่วไปขุดหาของที่ฝังไว้' }),
  ],
  objs: [go('aclock', 'นาฬิกาปลุก', 1, 1, .2, 0, .4, 'free', { hp: 12 })],
  recipes: [
    { id: 'alarmclk', out: 'alarmclk', n: 1, time: 6, need: [['elec', 2], ['battery', 1], ['scrap', 1]], tools: ['screw'], tab: 'craft', skill: 'mech', xp: 8, note: 'ใช้ล่อซอมบี้ไปอีกทาง' },
    { id: 'crossbow', out: 'crossbow', n: 1, time: 14, need: [['plank', 2], ['bamboo', 2], ['rope', 2], ['scrap', 1]], tools: ['knife', 'hammer'], tab: 'craft', skill: 'build', xp: 24, note: 'ยิงเงียบ เก็บลูกกลับมาใช้ซ้ำได้' },
    { id: 'bolt', out: 'bolt', n: 4, time: 5, need: [['bamboo', 1], ['nails', 4]], tools: ['knife'], tab: 'craft', skill: 'build', xp: 5 },
    { id: 'bolt2', out: 'bolt', n: 4, time: 5, need: [['stick', 1], ['nails', 4]], tools: ['knife'], tab: 'craft', skill: 'build', xp: 5 },
  ],
  loot: {
    /** ของที่ฝังไว้ตามลายแทง */
    buried: { rolls: [4, 6], none: 0, t: [['goldneck', 7, 1, 2], ['gemring', 7, 1, 3], ['baht', 16, 300, 1200], ['takrut', 4], ['sword', 2.5], ['ammo9', 7, 12, 36], ['shell', 5, 8, 18], ['pistol', 3], ['shotgun', 1.8], ['firstaid', 4], ['antibio', 4, 1, 2], ['dynamite', 3, 1, 2], ['nvg', 1.2], ['crossbow', 2], ['bolt', 3, 4, 10], ['cannedfish', 6, 3, 8], ['liquor', 5, 1, 2], ['keyring', 3], ['binocs', 2.5]] },
  },
  more: {
    drawer: [['alarmclk', 1.8], ['tmap', .35]], desk: [['alarmclk', 1], ['tmap', .5]], shop: [['alarmclk', 1.2, 1, 2]], electronics: [['alarmclk', 4, 1, 2]], office: [['tmap', .35]], corpse: [['tmap', .5]], c_farmer: [['tmap', 1]], wardrobe: [['tmap', .3]],
    tools: [['cutter', 2.4]], hardware: [['cutter', 2.6], ['bolt', 1, 2, 6]], c_worker: [['cutter', .9]], trunk: [['cutter', .7], ['exting', 1.2]], crate: [['cutter', .5]],
    blast: [['dynamite', 11, 2, 5]], army: [['dynamite', .9, 1, 2], ['bolt', 1.2, 4, 8], ['cutter', 1]], ammo: [['dynamite', .8, 1, 3]],
    camp: [['crossbow', 1.4], ['bolt', 3, 3, 8]], guns: [['crossbow', 1.6], ['bolt', 3, 6, 14]], locker: [['exting', 1.8], ['cutter', .6]], kitchen: [['exting', .5]], cargo: [['exting', 1.2]],
    prize2: [['crossbow', 2.4], ['tmap', 3]], prize3: [['dynamite', 4, 2, 4], ['crossbow', 2]],
  },
};
