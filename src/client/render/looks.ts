/** หน้าตาและเครื่องแต่งกายของผู้เล่น/ซอมบี้ */
import { hash01 } from '../../shared/rng';
import { PROFS } from '../../shared/recipes';
import { ZKINDS } from '../../shared/zombies';
import { ATT, attMask } from './body';
import { mixHex, shade } from './geo';

export interface Look { pal: number[]; pat: number[]; mask: number; scale: number; fat: number }
export const SKINS = [0xc98e63, 0xb87a50, 0xe0ab82, 0x9a6240, 0xedc4a0];
export const HAIRS = [0x17120f, 0x2a1c14, 0x4a3322, 0x5a5552, 0x8a5a2c];
export interface Custom { skin: number; hair: number; style: number }
const HAT: Record<string, number> = { cap: ATT.cap, ngob: ATT.ngob, helmet: ATT.hardhat, band: ATT.band, chef: ATT.chef };

export function playerLook(prof: number, c: Custom, wear: { head?: string; body?: string; bag?: string }): Look {
  const p = PROFS[prof] ?? PROFS[0], skin = SKINS[c.skin % 5], hair = HAIRS[c.hair % 5], style = [ATT.hairShort, ATT.hairLong, ATT.hairBun, ATT.hairMess][c.style % 4];
  let mask = 0; const pal = [skin, p.shirt, p.pants, hair, 0x2a2622, p.acc, p.shirt, p.pants], pat = [0, 0, 0, 0, 0, 0, 0, 0];
  let hat: number = p.hat ? HAT[p.hat] : 0;
  switch (p.id) {
    case 'rescue': mask |= attMask(ATT.reflect); break;
    case 'nurse': hat = ATT.nurse; pal[5] = 0xc8322a; pal[4] = 0xe8ecec; break;
    case 'police': hat = ATT.police; pal[4] = 0x1a1614; break;
    case 'carpenter': pat[1] = 1; pal[6] = skin; pal[1] = 0x8f3a2a; break;
    case 'mechanic': pal[4] = 0x3a2a1e; break;
    case 'farmer': pal[5] = 0xd2b06a; pal[7] = skin; pal[4] = 0x3a5a44; pat[1] = 0; break;
    case 'cook': pal[6] = skin; mask |= attMask(ATT.apron); pal[2] = 0x3a3a40; break;
    case 'boxer': pal[1] = skin; pal[6] = skin; pal[7] = skin; pal[4] = skin; pat[2] = 0; break;
  }
  const hatHidesHair = hat === ATT.ngob || hat === ATT.chef;
  if (wear.head === 'helmet') { mask |= attMask(ATT.moto); hat = -1; } else if (wear.head === 'hardhat') hat = ATT.hardhat;
  if (hat > 0) { mask |= attMask(hat); if (hat === ATT.cap || hat === ATT.hardhat || hat === ATT.police || hatHidesHair) { if (style === ATT.hairLong) mask |= attMask(ATT.hairLong); else if (style === ATT.hairBun) mask |= attMask(ATT.hairBun); else mask |= attMask(ATT.hairShort); } else mask |= attMask(style); }
  else if (hat === 0) mask |= attMask(style);
  if (wear.body === 'vest') mask |= attMask(ATT.vest);
  if (wear.body === 'jacket') { pal[1] = 0x3f5f8f; pal[6] = 0x3f5f8f; pat[1] = 0; }
  if (wear.bag === 'schoolbag') mask |= attMask(ATT.bagS); else if (wear.bag === 'hikingbag') mask |= attMask(ATT.bagL); else if (wear.bag === 'yam' || wear.bag === 'plasticbag') mask |= attMask(ATT.yam);
  return { pal, pat, mask, scale: 1, fat: p.id === 'boxer' ? 1.08 : 1 };
}

const SH = [0xb8473a, 0x3f6f9a, 0x4a7f5a, 0xc9a24a, 0x8a5a8f, 0xd8cfc0, 0x3a3f46, 0xc77a4a, 0xe8e4da, 0x2f5a5a, 0xd88aa0, 0x7a8a4a];
const PT = [0x2a3444, 0x3a3630, 0x4a4640, 0x5a4a3a, 0x20242a, 0x6a6a5a];
export function zombieLook(kind: number, seed: number): Look {
  const h = (n: number): number => hash01(seed * 131 + n * 977), pick = (a: number[], n: number): number => a[Math.floor(h(n) * a.length)], k = ZKINDS[kind] ?? ZKINDS[0], fem = h(1) < (k.female ?? 0);
  const skin = mixHex(pick([0x8f9a72, 0x9aa085, 0x7f8a6a, 0xa39a7a, 0x8a8f86], 2), pick(SKINS, 3), .22), hair = pick([0x17120f, 0x2a1c14, 0x4a4542, 0x6a6562], 4);
  const pal = [skin, pick(SH, 5), pick(PT, 6), hair, pick([0x2a2622, 0x4a3a2a, 0x7a5a3a, 0x3a4a5a], 7), pick(SH, 8), skin, 0], pat = [0, 0, 0, 0, 0, 0, 0, 0]; let mask = 0, bald = false, hat = 0;
  if (h(9) < .35) pal[6] = pal[1]; pal[7] = h(10) < .3 ? skin : pal[2]; pat[1] = h(11) < .5 ? 1 + Math.floor(h(12) * 4) : 0;
  switch (k.id) {
    case 'office': pal[1] = pick([0xe8e6de, 0xc9d6e0, 0xd8cfe0, 0x2a2d34], 13); pal[6] = pal[1]; pal[2] = pick([0x24272e, 0x3a3630, 0x2a3444], 14); pat[1] = 0; if (fem) { mask |= attMask(ATT.skirt); pal[7] = skin; } else mask |= attMask(ATT.tie); break;
    case 'nurse': pal[1] = 0xe6eaea; pal[6] = h(15) < .5 ? 0xe6eaea : skin; pal[2] = 0xe0e4e4; pal[7] = pal[2]; pal[4] = 0xd8dcdc; pat[1] = 0; if (fem) hat = ATT.nurse; pal[5] = 0xc8322a; break;
    case 'police': pal[1] = 0x8f7850; pal[2] = 0x7a6642; pal[6] = 0x8f7850; pal[7] = pal[2]; pal[4] = 0x1a1614; pat[1] = 0; if (h(16) < .6) hat = ATT.police; if (h(17) < .25) mask |= attMask(ATT.vest); break;
    case 'worker': pal[5] = pick([0xf0c23a, 0xe8641e, 0xf0f0ea], 18); if (h(19) < .65) hat = ATT.hardhat; mask |= attMask(ATT.reflect); pal[1] = pick([0x3f5f8f, 0x5a5a52, 0xe8641e], 20); pal[6] = pal[1]; pat[1] = 0; break;
    case 'farmer': pal[1] = pick([0x2b3a6b, 0x3a4a6a, 0x8a3a3a], 21); pal[6] = pal[1]; pat[1] = h(22) < .4 ? 1 : 0; pal[5] = 0xc9a862; if (h(23) < .55) hat = ATT.ngob; if (h(24) < .4) { mask |= attMask(ATT.skirt); pat[2] = 1; pal[2] = pick([0x8a3a3a, 0x3a5a8a, 0x5a7a4a], 25); } pal[7] = skin; pal[4] = h(26) < .5 ? skin : 0x3a5a44; break;
    case 'vendor': mask |= attMask(ATT.apron); if (fem) { mask |= attMask(ATT.skirt); pat[2] = 3; pal[2] = pick([0x6a2f5a, 0x2f5a6a, 0x8a4a2a], 27); pal[7] = skin; } pat[1] = h(28) < .6 ? 3 : 0; break;
    case 'rider': pal[1] = pick([0x2f9a4a, 0xd8569a, 0xe8781e], 29); pal[6] = pal[1]; pal[5] = pal[1]; pat[1] = 4; if (h(30) < .6) hat = ATT.moto; break;
    case 'patient': mask |= attMask(ATT.gown); pal[1] = 0xa9c9c4; pal[6] = skin; pal[7] = skin; pal[4] = skin; pal[2] = 0xa9c9c4; pat[1] = 0; break;
    case 'mechanic': pal[1] = 0x33507a; pal[2] = 0x33507a; pal[6] = pal[1]; pal[7] = pal[2]; pat[1] = 0; if (h(31) < .4) { hat = ATT.cap; pal[5] = 0xb83228; } break;
    default: if (fem && h(32) < .45) { mask |= attMask(ATT.skirt); pat[2] = Math.floor(h(33) * 4); pal[2] = pick([0x6a2f5a, 0x2f5a6a, 0x8a4a2a, 0x3a5a3a], 34); pal[7] = skin; } else if (h(35) < .14) { hat = ATT.cap; } else if (h(36) < .14) mask |= attMask(ATT.bagS); if (!fem && h(37) < .08) { pal[1] = skin; pal[6] = skin; pat[1] = 0; }
  }
  if (!fem && h(38) < .12) bald = true;
  if (hat) mask |= attMask(hat); if (!bald && hat !== ATT.moto) mask |= attMask(fem ? (h(39) < .6 ? ATT.hairLong : ATT.hairBun) : h(40) < .55 ? ATT.hairMess : ATT.hairShort);
  for (const i of [1, 2, 6, 7]) pal[i] = mixHex(shade(pal[i], .82), 0x5a5040, .2);
  return { pal, pat, mask, scale: (fem ? .95 : 1) * (.96 + h(41) * .09), fat: h(42) < .16 ? 1.22 + h(43) * .15 : fem ? .92 : .97 + h(44) * .08 };
}
