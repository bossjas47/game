/** จักรยาน รถเข็น และเปลหาม */
import type { Pack } from '../packs';
import { gi } from './make';

export const WHEELS: Pack = {
  items: [
    gi('bicycle', 'จักรยาน', 12, 'tool', ['bicycle', 0x2f7f9a, 0x2a2c30], 900, { d: 'วางลงพื้นแล้วขึ้นขี่ เงียบ ไม่ใช้น้ำมัน ซ้อนท้ายได้หนึ่งคน' }),
    gi('pushcart', 'รถเข็น', 13, 'tool', ['pushcart', 0x6f7a4a, 0x8a5c33], 420, { d: 'วางลงพื้นแล้วเข็น ขนของได้มากในเที่ยวเดียว ระหว่างเข็นวิ่งและสู้ไม่ได้' }),
    gi('stretcher', 'เปลหาม', 5, 'tool', ['stretcher', 0x9a9a72, 0x8a5c33], 350, { d: 'พกไว้หามเพื่อนที่ล้มออกจากวงซอมบี้ก่อนค่อยช่วย' }),
  ],
  recipes: [
    { id: 'bicycle', out: 'bicycle', n: 1, time: 14, need: [['scrap', 6], ['wire', 2], ['rope', 1]], tools: ['wrench'], tab: 'craft', skill: 'mech', xp: 24, note: 'ประกอบจากซากจักรยานกับเศษเหล็ก' },
    { id: 'pushcart', out: 'pushcart', n: 1, time: 12, need: [['plank', 4], ['scrap', 3], ['nails', 8]], tools: ['hammer'], tab: 'craft', skill: 'build', xp: 20, note: 'ขนของกลับฐานได้หลายเท่า' },
    { id: 'stretcher', out: 'stretcher', n: 1, time: 7, need: [['bamboo', 2], ['rag', 4], ['rope', 1]], tab: 'craft', skill: 'aid', xp: 12, note: 'หามเพื่อนที่ล้มออกจากจุดอันตราย' },
  ],
  more: { med: [['stretcher', 1.6]], hardware: [['pushcart', 1.2]], cargo: [['pushcart', 1.4]], army: [['stretcher', 1.6]] },
};
