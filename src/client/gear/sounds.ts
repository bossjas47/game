/** เสียงของไอเทมใช้งานทุกกลุ่ม */
import { BLAST_FX, BLAST_SOUNDS } from './blastsnd';
import { CAMP_FX, CAMP_SOUNDS } from './campsnd';
import { HUNT_FX, HUNT_SOUNDS } from './huntsnd';
import { SCOUT_FX, SCOUT_SOUNDS } from './scoutsnd';
import { WHEELS_FX, WHEELS_SOUNDS } from './wheelssnd';

export const GEAR_SOUNDS = { ...WHEELS_SOUNDS, ...CAMP_SOUNDS, ...SCOUT_SOUNDS, ...BLAST_SOUNDS, ...HUNT_SOUNDS };
export const GEAR_FX = { ...WHEELS_FX, ...CAMP_FX, ...SCOUT_FX, ...BLAST_FX, ...HUNT_FX };
