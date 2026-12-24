/** กล้องส่องทางไกล โดรน กล้องมองกลางคืน และเสื้อคลุมกลิ่นซอมบี้ */
import type { Pack } from '../packs';
import { gi } from './make';

export const SCOUT: Pack = {
  items: [
    gi('binocs', 'กล้องส่องทางไกล', .8, 'tool', ['binocs', 0x2f3a30, 0x15181a], 700, { d: 'ส่องไปข้างหน้าได้ไกลขึ้นราวสองเท่า เห็นฝูงก่อนเดินเข้าไป' }),
    gi('drone', 'โดรน', 1.3, 'tool', ['drone', 0xd8dce0, 0x23282b], 2400, { uses: 100, unit: '%', d: 'บินดูข้างหน้าจากมุมสูง ใส่ถ่านไฟฉายเพื่อชาร์จ เสียงใบพัดล่อซอมบี้' }),
    gi('nvg', 'กล้องมองกลางคืน', .7, 'wear', ['nvg', 0x2b332c, 0x56e07a], 2600, { uses: 100, unit: '%', armor: { slot: 'head', def: .1, bite: .1 }, nv: true, d: 'เห็นในที่มืดโดยไม่ต้องเปิดไฟฉาย ใส่ถ่านไฟฉายเพื่อชาร์จ' }),
    gi('zcloak', 'เสื้อคลุมกลิ่นซอมบี้', 1.6, 'wear', ['zcloak', 0x5a5a48, 0x6a2418], 300, { uses: 100, unit: '%', c0: 0, armor: { slot: 'body', def: .06, bite: .12 }, warm: 1.5, smell: true, d: 'ทาเลือดจากศพซอมบี้แล้วค่อย ๆ เดินผ่านฝูงได้ โดนฝนแล้วหมดฤทธิ์ มีแผลเปิดอยู่เสี่ยงติดเชื้อ' }),
  ],
  recipes: [
    { id: 'drone', out: 'drone', n: 1, time: 16, need: [['elec', 8], ['wire', 2], ['battery', 2], ['scrap', 1]], tools: ['screw'], tab: 'craft', skill: 'mech', xp: 30, note: 'ประกอบจากอะไหล่เก่า' },
    { id: 'zcloak', out: 'zcloak', n: 1, time: 7, need: [['rag', 6], ['rope', 1]], tab: 'craft', skill: 'sneak', xp: 10, note: 'เย็บแล้วต้องเอาไปทาเลือดซอมบี้ก่อนใช้' },
  ],
  more: {
    army: [['binocs', 3], ['nvg', 1.1]], guns: [['binocs', 3], ['nvg', 1.4]], c_police: [['binocs', 1.6]], trunk: [['binocs', .6]], camp: [['binocs', 1.6]], desk: [['binocs', .35]], electronics: [['drone', 1.5]], office: [['drone', .2]],
    prize2: [['binocs', 3], ['nvg', 1.6], ['drone', 1.6]], prize3: [['nvg', 3], ['drone', 2]],
  },
};
