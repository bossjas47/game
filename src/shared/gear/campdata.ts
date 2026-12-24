/** เสื้อชูชีพ เต็นท์พกพา และกีตาร์ */
import type { Pack } from '../packs';
import { gi, go } from './make';

export const CAMP: Pack = {
  items: [
    gi('lifevest', 'เสื้อชูชีพ', 1.1, 'wear', ['lifevest', 0xe8641e, 0xf2d23a], 380, { armor: { slot: 'body', def: .05, bite: .08 }, warm: .8, swim: true, d: 'ใส่แล้วว่ายข้ามแม่น้ำได้ แต่ช้า เปียก และหนาว' }),
    gi('tentkit', 'เต็นท์พกพา', 4.2, 'tool', ['tentkit', 0x3f7a4a, 0xd8a02a], 650, { d: 'กางนอนที่ไหนก็ได้ กันฝน ตื่นแล้วเก็บใส่เป้' }),
    gi('guitar', 'กีตาร์', 2, 'tool', ['guitar', 0xb8702e, 0x3a2416], 480, { d: 'เล่นรอบกองไฟ คนที่นั่งใกล้ ๆ ใจสงบเร็วขึ้น' }),
  ],
  objs: [go('ptent', 'เต็นท์พกพา', 2, 2, 1.3, 1, .12, 'free', { sleep: .9, hp: 60 })],
  recipes: [
    { id: 'lifevest', out: 'lifevest', n: 1, time: 7, need: [['bottle', 6], ['rag', 3], ['rope', 1]], tab: 'craft', note: 'ผูกขวดเปล่าหกใบไว้รอบตัวก็ลอยน้ำได้' },
    { id: 'tentkit', out: 'tentkit', n: 1, time: 10, need: [['rag', 8], ['bamboo', 3], ['rope', 2]], tab: 'craft', skill: 'build', xp: 14, note: 'ม้วนใส่เป้ไปนอนที่ไหนก็ได้' },
    { id: 'guitar', out: 'guitar', n: 1, time: 14, need: [['plank', 3], ['wire', 1]], tools: ['saw', 'knife'], tab: 'craft', skill: 'build', xp: 14, note: 'ทำเองก็เล่นได้ เสียงเพี้ยนนิดหน่อย' },
  ],
  builds: [{ id: 'ptent', n: 'เต็นท์พกพา', d: 'นอนได้ กันฝน เก็บกลับใส่เป้ได้', time: 3, need: [['tentkit', 1]], on: 'obj', out: 'ptent', cat: 'furn', ic: '@tentkit', one: true }],
  more: {
    fishery: [['lifevest', 5]], camp: [['tentkit', 4], ['guitar', 1.6]], trunk: [['tentkit', .8], ['lifevest', .5]], clothes: [['tentkit', 1.2], ['lifevest', .8]], wardrobe: [['guitar', .9]], cargo: [['lifevest', 1.6]],
  },
};
