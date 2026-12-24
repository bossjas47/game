/** โมเดลของพื้นที่ใหม่แต่ละผืน รวมไว้ที่เดียวให้ props.ts และ items3d.ts เรียกใช้ */
import type { Rng } from '../../shared/rng';
import { CITY_PROPS, CITY_SHAPES, CITY_SHELLS } from './city3d';
import { COAST_PROPS, COAST_SHAPES, COAST_SHELLS } from './coast3d';
import type { Building } from '../../shared/world';
import type { Geo } from './geo';
import { HILL_PROPS, HILL_SHAPES, HILL_SHELLS } from './hills3d';
import { HAUL_SHAPES } from './haul3d';
import { TURF_PROPS } from './turf3d';
import { BLAST_PROPS, BLAST_SHAPES } from './gear/blastshapes';
import { CAMP_PROPS, CAMP_SHAPES } from './gear/campshapes';
import { HUNT_PROPS, HUNT_SHAPES } from './gear/huntshapes';
import { SCOUT_PROPS, SCOUT_SHAPES } from './gear/scoutshapes';
import { WHEELS_PROPS, WHEELS_SHAPES } from './gear/wheelsshapes';

export type Props = Record<string, (g: Geo, r: Rng, v: number) => void>;
export type Shapes = Record<string, (g: Geo, a: number, b: number, c: number) => void>;
/** ส่วนเพิ่มของตัวอาคารแต่ละชนิด วาดต่อจากผนังและหลังคาปกติ: หน้าอาคารอยู่ +z กว้าง W ลึก D กึ่งกลางที่ 0,0 สูงถึงดาดฟ้า T
 *  sign(ข้อความ, สี, กว้าง, สูง, x, y, z, เรืองแสงตอนมีไฟ) ข้อความต้องเป็นชื่อหรือป้ายของอาคารนั้น */
export type Sign = (text: string, color: number, w: number, h: number, x: number, y: number, z: number, glow?: boolean, turn?: number) => void;
export type Shells = Record<string, (g: Geo, b: Building, W: number, D: number, T: number, r: Rng, sign: Sign) => void>;
export const PACK_SHELLS: Shells = { ...CITY_SHELLS, ...COAST_SHELLS, ...HILL_SHELLS };
export const PACK_PROPS: Props = { ...CITY_PROPS, ...COAST_PROPS, ...HILL_PROPS, ...TURF_PROPS, ...WHEELS_PROPS, ...CAMP_PROPS, ...SCOUT_PROPS, ...BLAST_PROPS, ...HUNT_PROPS };
export const PACK_SHAPES: Shapes = { ...CITY_SHAPES, ...HAUL_SHAPES, ...COAST_SHAPES, ...HILL_SHAPES, ...WHEELS_SHAPES, ...CAMP_SHAPES, ...SCOUT_SHAPES, ...BLAST_SHAPES, ...HUNT_SHAPES };
