/** หน้าตาและเครื่องแต่งกายของผู้เล่น/ซอมบี้: เลือกชิ้นส่วนจากโมเดล Blender แล้วย้อมสี */
import { hash01 } from '../../shared/rng';
import { PROFS } from '../../shared/recipes';
import { ZKINDS } from '../../shared/zombies';
import type { Look } from './chars';
import { mixHex, shade } from './geo';
import { thugLook } from './thugs';

export const SKINS = [0xcfa583, 0xb98d6b, 0xddb999, 0x9c7458, 0xe6cab0];
export const HAIRS = [0x17120f, 0x2a1c14, 0x4a3322, 0x5a5552, 0x8a5a2c];
/** style 0-3 ผู้ชาย 4-7 ผู้หญิง */
export interface Custom { skin: number; hair: number; style: number }
export const STYLES = ['ผมสั้น', 'ผมปัดข้าง', 'ผมยุ่ง', 'ผมเกรียน', 'ผมยาว', 'ผมหางม้า', 'ผมมวย', 'ผมบ๊อบ'];
const HAIR = ['hair_short', 'hair_side', 'hair_mess', 'hair_buzz', 'hair_long', 'hair_pony', 'hair_bun', 'hair_bob'];
/** หมวกที่ครอบหัว ผมส่วนบนต้องหุบลง */
const COVER = new Set(['cap', 'hardhat', 'police', 'chef', 'ngob']);

interface Dress { fem: boolean; z?: boolean; top: string; bottom: string; shoe: string; hair: string; hat: string; gear: string[]; bag: string }
/** รวมรายการชิ้นส่วน โดยไม่วาดส่วนของร่างกายที่เสื้อผ้าคลุมมิดแล้ว */
function dress(d: Dress): string[] {
  const p = [d.z ? 'headz' : 'head'], long = d.bottom === 'pants', open = !d.shoe || d.shoe === 'flip';
  if (d.top) p.push('arms', d.top); else p.push('bare');
  if (d.bottom) p.push(d.bottom); if (long) { if (open) p.push('feet'); } else p.push(open ? 'legs' : 'shins'); if (d.shoe) p.push(d.shoe);
  if (d.hair && d.hat !== 'moto') p.push(d.hair); if (d.hat) p.push(d.hat); p.push(...d.gear); if (d.bag) p.push(d.bag); return p;
}
const make = (d: Dress, pal: number[], pat: number[], scale: number, fat: number): Look => ({ m: d.fem ? 'woman' : 'man', parts: dress(d), pal, pat, hat: COVER.has(d.hat), scale, fat });

const WHITE = 0xf2f2ee;
export function playerLook(prof: number, c: Custom, wear: { head?: string; body?: string; bag?: string }): Look {
  const p = PROFS[prof] ?? PROFS[0], st = c.style & 7, fem = st > 3, d: Dress = { fem, top: 'tee', bottom: 'pants', shoe: 'shoes', hair: HAIR[st], hat: '', gear: [], bag: '' };
  const pal = [SKINS[c.skin % 5], p.shirt, p.pants, HAIRS[c.hair % 5], 0x2a2622, p.acc, 0xc8d838, 0x7a3a2a], pat = [0, 0, 0, 0, 0, 0, 0, 0];
  switch (p.id) {
    case 'rescue': d.top = 'shirtL'; d.shoe = 'boots'; d.gear.push('reflect'); d.hat = 'hardhat'; pal[4] = 0x241d18; pal[5] = 0xf0f0ea; break;
    case 'nurse': d.top = 'shirtS'; pal[4] = 0xe8ecec; pal[5] = WHITE; if (fem) d.hat = 'nurse'; break;
    case 'police': d.top = 'shirtS'; d.shoe = 'boots'; d.hat = 'police'; pal[4] = 0x16130f; pal[5] = 0x8a7048; break;
    case 'carpenter': d.top = 'shirtS'; d.shoe = 'boots'; d.hat = 'hardhat'; pat[1] = 1; pal[1] = 0x9f4030; pal[4] = 0x5a3c22; pal[5] = 0xf0c23a; break;
    case 'mechanic': d.top = 'shirtS'; d.shoe = 'boots'; d.hat = 'cap'; pal[4] = 0x2e2119; break;
    case 'farmer': d.top = 'shirtL'; d.shoe = 'flip'; d.hat = 'ngob'; d.gear.push('sash'); pal[4] = 0x3a5a7a; pal[5] = 0xd8b878; pal[6] = 0xb23a3a; break;
    case 'cook': d.top = 'shirtS'; d.hat = 'chef'; d.gear.push('apron'); pal[4] = 0x24201e; pal[5] = WHITE; pal[6] = 0xb8493a; break;
    case 'boxer': d.top = fem ? 'tee' : ''; d.bottom = 'shorts'; d.shoe = fem ? 'shoes' : ''; d.hat = 'band'; pal[1] = 0x24201e; break;
  }
  if (wear.head === 'helmet') { d.hat = 'moto'; pal[5] = 0x2a3038; } else if (wear.head === 'hardhat') { d.hat = 'hardhat'; pal[5] = 0xf0c23a; }
  if (wear.body === 'vest' || wear.body === 'hvest') { d.gear = d.gear.filter(g => g !== 'reflect' && g !== 'sash'); d.gear.push('vest'); pal[6] = wear.body === 'hvest' ? 0x4a5236 : 0x2b3126; if (!d.top) { d.top = 'tee'; pal[1] = 0x24201e; } }
  if (wear.body === 'lifevest') { d.gear = d.gear.filter(g => g !== 'reflect' && g !== 'sash'); d.gear.push('vest'); pal[6] = 0xe8641e; if (!d.top) { d.top = 'tee'; pal[1] = 0x24201e; } }
  if (wear.body === 'jacket') { d.top = 'shirtL'; pal[1] = 0x3f5f8f; pat[1] = 0; }
  if (wear.body === 'raincoat') { d.top = 'shirtL'; pal[1] = 0xe0b92e; pat[1] = 0; d.gear = d.gear.filter(g => g === 'reflect'); }
  if (wear.head === 'nvg') d.hat = '';
  if (wear.body === 'zcloak') { d.top = 'shirtL'; pal[1] = 0x5a5a48; pat[1] = 0; d.gear = []; }
  if (wear.bag === 'schoolbag') { d.bag = 'bagS'; pal[7] = 0x33507a; } else if (wear.bag === 'hikingbag' || wear.bag === 'armypack') { d.bag = 'bagL'; pal[7] = wear.bag === 'armypack' ? 0x5c6440 : 0x4a5a34; } else if (wear.bag === 'yam' || wear.bag === 'plasticbag') { d.bag = 'yam'; pal[7] = 0xb0563a; }
  if (d.bag && !d.top) { d.top = 'tee'; pal[1] = 0x24201e; } // สายสะพายปั้นตามผิวเสื้อ
  return make(d, pal, pat, 1, p.id === 'boxer' && !fem ? 1.05 : 1);
}

/** คนในเรื่อง ลำดับตรงกับ WHO: [ผู้หญิง, เสื้อ, ท่อนล่าง, รองเท้า, ผม, หมวก, ของสวมทับ, กระเป๋า, สี 8 ช่อง, ลายเสื้อ, ส่วนสูง, ความท้วม] */
type Cast = [boolean, string, string, string, string, string, string[], string, number[], number, number, number];
const CAST: Cast[] = [
  /* ครูนิด */ [true, 'shirtS', 'skirt', 'shoes', 'hair_bun', '', [], '', [0xddb999, 0xe9c2ca, 0x2a3450, 0x17120f, 0x2a2226, 0, 0, 0], 0, .97, 1],
  /* หมออรุณ */ [false, 'shirtL', 'pants', 'shoes', 'hair_side', '', ['tie'], '', [0xb98d6b, 0xf0f1ec, 0x2c3138, 0x6a6562, 0x201c1a, 0, 0x2f5a7a, 0], 0, 1, .97],
  /* ดาบสมหมาย */ [false, 'shirtS', 'pants', 'boots', 'hair_buzz', 'police', [], '', [0x9c7458, 0x94794f, 0x6f5c3a, 0x17120f, 0x16130f, 0x6f5c3a, 0, 0], 0, 1.02, 1.14],
  /* ลุงผล */ [false, 'shirtL', 'sarong', 'flip', 'hair_short', 'ngob', ['sash'], '', [0x9c7458, 0x2b3a6b, 0x8a3a3a, 0x6a6562, 0x5a4a3a, 0xd8b878, 0x3a5a9a, 0], 0, .96, .95],
  /* เจ๊หงส์ */ [true, 'tee', 'pants', 'flip', 'hair_bun', '', ['apron'], '', [0xe6cab0, 0xd0476a, 0x2a2a30, 0x17120f, 0x8a3a4a, 0, 0x2f6a5a, 0], 3, .97, 1.16],
  /* ช่างเอก */ [false, 'tee', 'pants', 'boots', 'hair_mess', 'cap', ['reflect'], '', [0xddb999, 0x3a3f46, 0x33507a, 0x2a1c14, 0x2e2119, 0xd8602a, 0xe86a22, 0], 0, .99, .96],
  /* ฟ้า */ [true, 'shirtL', 'pants', 'shoes', 'hair_pony', '', [], 'bagS', [0xb98d6b, 0xb4d2dc, 0x7d7566, 0x2a1c14, 0xe8ecec, 0, 0, 0x5a4a78], 0, .98, .95],
  /* ป้าแสง */ [true, 'shirtS', 'sarong', 'flip', 'hair_bun', '', ['sash'], '', [0x9c7458, 0xe0d4bc, 0x6a2f5a, 0x7a7470, 0x5a3a2a, 0, 0xc9a24a, 0], 3, .95, 1.12],
  /* พยาบาลฝน */ [true, 'shirtS', 'pants', 'shoes', 'hair_bob', 'nurse', [], '', [0xddb999, 0xf4f6f4, 0xa6c8c4, 0x17120f, 0xe8ecec, WHITE, 0, 0], 0, .98, 1],
];
export function npcLook(i: number): Look {
  if (i >= 100) return thugLook(i - 100, make); // กลุ่มโจร
  if (i === 80) return make({ fem: false, top: 'shirtS', bottom: 'pants', shoe: 'flip', hair: 'hair_short', hat: 'ngob', gear: ['apron'], bag: '' }, [0xa87c5a, 0xe0a23a, 0x3a4a5e, 0x6a6562, 0x4a3a30, 0xd8b878, 0x2f7f74, 0], [0, 3, 0, 0, 0, 0, 0, 0], .98, 1.18); // คนขับรถพุ่มพวง
  const [fem, top, bottom, shoe, hair, hat, gear, bag, pal, pt, scale, fat] = CAST[i] ?? CAST[0], pat = [0, pt, bottom === 'sarong' && !fem ? 1 : 0, 0, 0, 0, 0, 0]; return make({ fem, top, bottom, shoe, hair, hat, gear, bag }, [...pal], pat, scale, fat);
}

const SH = [0xb8473a, 0x3f6f9a, 0x4a7f5a, 0xc9a24a, 0x8a5a8f, 0xd8cfc0, 0x3a3f46, 0xc77a4a, 0xe8e4da, 0x2f5a5a, 0xd88aa0, 0x7a8a4a];
const PT = [0x2a3444, 0x3a3630, 0x4a4640, 0x5a4a3a, 0x20242a, 0x6a6a5a], SK = [0x6a2f5a, 0x2f5a6a, 0x8a4a2a, 0x3a5a3a, 0x7a2f35];
export function zombieLook(kind: number, seed: number): Look {
  const h = (n: number): number => hash01(seed * 131 + n * 977), pick = <T>(a: T[], n: number): T => a[Math.floor(h(n) * a.length)], k = ZKINDS[kind] ?? ZKINDS[0], fem = h(1) < (k.female ?? 0);
  const d: Dress = { fem, z: true, top: h(9) < .45 ? 'tee' : h(9) < .8 ? 'shirtS' : 'shirtL', bottom: h(10) < .28 ? 'shorts' : 'pants', shoe: pick(['shoes', 'shoes', 'flip', ''], 7), hair: '', hat: '', gear: [], bag: '' };
  // ผิวซอมบี้ในภาพเป็นสีซีดอยู่แล้ว จึงย้อมด้วยสีผิวเดิมเพียงจาง ๆ
  const skin = mixHex(0xe8e4d4, pick(SKINS, 3), .38 + h(2) * .3), hair = pick([0x17120f, 0x2a1c14, 0x4a4542, 0x6a6562], 4), pal = [skin, pick(SH, 5), pick(PT, 6), hair, pick([0x2a2622, 0x4a3a2a, 0x7a5a3a, 0x3a4a5a], 8), pick(SH, 13), 0xc8d838, pick(SH, 14)], pat = [0, 0, 0, 0, 0, 0, 0, 0];
  pat[1] = h(11) < .45 ? 1 + Math.floor(h(12) * 4) : 0; let bald = !fem && h(38) < .1, sarong = false;
  switch (k.id) {
    case 'office': d.top = 'shirtS'; d.shoe = 'shoes'; d.bottom = fem ? 'skirt' : 'pants'; pal[1] = pick([0xe8e6de, 0xc9d6e0, 0xd8cfe0, 0x8a9ab0], 15); pal[2] = pick([0x24272e, 0x3a3630, 0x2a3444], 16); pal[4] = 0x201c1a; pat[1] = 0; if (!fem) { d.gear.push('tie'); pal[6] = pick([0x7a2428, 0x28406a, 0x3a3a3a], 17); } break;
    case 'nurse': d.top = 'shirtS'; d.bottom = 'pants'; d.shoe = 'shoes'; pal[1] = 0xe6eaea; pal[2] = 0xe0e4e4; pal[4] = 0xd8dcdc; pal[5] = WHITE; pat[1] = 0; if (fem) d.hat = 'nurse'; break;
    case 'police': d.top = 'shirtS'; d.bottom = 'pants'; d.shoe = 'boots'; pal[1] = 0x8f7850; pal[2] = 0x7a6642; pal[4] = 0x1a1614; pal[5] = 0x7a6642; pat[1] = 0; if (h(18) < .6) d.hat = 'police'; if (h(19) < .25) { d.gear.push('vest'); pal[6] = 0x23272c; } break;
    case 'worker': d.top = h(20) < .6 ? 'shirtL' : 'tee'; d.bottom = 'pants'; d.shoe = 'boots'; pal[1] = pick([0x3f5f8f, 0x5a5a52, 0xe8641e], 21); pal[4] = 0x4a3422; pal[5] = pick([0xf0c23a, 0xe8641e, 0xf0f0ea], 22); pat[1] = 0; if (h(23) < .65) d.hat = 'hardhat'; d.gear.push('reflect'); pal[6] = h(24) < .5 ? 0xc8d838 : 0xe86a22; break;
    case 'farmer': d.top = 'shirtL'; d.shoe = h(25) < .5 ? '' : 'flip'; sarong = h(26) < .45; pal[1] = pick([0x2b3a6b, 0x3a4a6a, 0x8a3a3a], 27); pat[1] = h(28) < .4 ? 1 : 0; pal[5] = 0xc9a862; pal[6] = pick([0xb23a3a, 0x3a5a9a], 29); if (h(30) < .55) d.hat = 'ngob'; if (h(31) < .5) d.gear.push('sash'); break;
    case 'vendor': d.gear.push('apron'); pal[6] = pick([0xb8493a, 0x3a6a5a, 0xd8a23a], 32); sarong = fem; pat[1] = h(33) < .6 ? 3 : 0; break;
    case 'rider': d.top = 'shirtL'; d.bottom = 'pants'; d.shoe = 'shoes'; pal[1] = pick([0x2f9a4a, 0xd8569a, 0xe8781e], 34); pal[5] = pal[1]; pat[1] = 4; if (h(35) < .6) d.hat = 'moto'; if (h(36) < .3) d.bag = 'bagS'; pal[7] = pal[1]; break;
    case 'patient': d.top = 'gown'; d.bottom = ''; d.shoe = ''; pal[1] = 0xa9c9c4; pat[1] = 0; break;
    case 'mechanic': d.top = 'shirtS'; d.bottom = 'pants'; d.shoe = 'boots'; pal[1] = 0x33507a; pal[2] = 0x33507a; pal[4] = 0x2e2119; pat[1] = 0; if (h(37) < .45) { d.hat = 'cap'; pal[5] = 0xb83228; } break;
    case 'soldier': d.top = h(20) < .75 ? 'shirtL' : 'tee'; d.bottom = 'pants'; d.shoe = 'boots'; pal[1] = pick([0x5b6440, 0x666c48, 0x525c3c], 21); pal[2] = shade(pal[1], .92); pal[4] = 0x2a241c; pal[5] = 0x4c5636; pat[1] = 0; d.hat = h(22) < .45 ? 'hardhat' : h(22) < .8 ? 'cap' : ''; if (h(23) < .6) { d.gear.push('vest'); pal[6] = 0x474f34; } if (h(24) < .22) { d.bag = 'bagL'; pal[7] = 0x565e40; } break;
    default: sarong = h(39) < (fem ? .35 : .1); if (fem && !sarong && h(40) < .3) d.bottom = 'skirt'; if (h(41) < .14) d.hat = 'cap'; else if (h(42) < .14) d.bag = h(43) < .5 ? 'bagS' : 'yam'; if (!fem && h(44) < .08) { d.top = ''; d.bag = ''; }
  }
  if (sarong) { d.bottom = 'sarong'; pal[2] = pick(SK, 45); if (!fem) { pat[2] = 1; pal[2] = pick([0x8a3a3a, 0x3a5a8a, 0x5a7a4a], 46); } }
  if (!bald) d.hair = fem ? HAIR[4 + Math.floor(h(47) * 4)] : HAIR[[0, 2, 2, 1, 3][Math.floor(h(48) * 5)]]; else bald = true;
  for (const i of [1, 2, 6]) pal[i] = mixHex(shade(pal[i], .86), 0x5a5040, .2);
  return make(d, pal, pat, (.96 + h(49) * .09), h(50) < .16 ? 1.2 + h(51) * .13 : .97 + h(52) * .07);
}
