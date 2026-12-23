/** หน้าจอของหน้าน้ำหลาก: มาตรวัดระดับน้ำข้างนาฬิกา พื้นที่น้ำท่วมบนแผนที่ และคำเตือนในหน้าต่างที่เก็บของ */
import { FL, FLOOR_Y, MAP } from '../../shared/const';
import { LOW, PH, RACK, SOAK, dykeAt, heights, soakIf } from '../../shared/flood';
import { ui } from '../icons';
import type { App } from '../main';
import type { Sim } from '../world';
import { cls, el, put } from './dom';
import { VEHS } from '../../shared/defs';

/** ข้างนาฬิกา: ระดับน้ำเทียบตลิ่ง และอีกกี่ชั่วโมงจะเปลี่ยน ขึ้นเฉพาะตอนน้ำสูงกว่าปกติ */
export function tideChip(s: Sim, host: HTMLElement): void {
  const T = s.tide, on = !!T && (T.p !== PH.dry || T.l > LOW + 3); let e = host.querySelector<HTMLElement>('.wl'); if (!on) { e?.remove(); return; } if (!e) host.append((e = el('span', 'wl')));
  const h = Math.max(1, Math.ceil(T!.at - s.hour)), t = T!.p === PH.warn ? ['ท่วมใน', h] : T!.p === PH.rise ? ['น้ำขึ้นอีก', h] : T!.p === PH.peak ? ['น้ำลดใน', h] : T!.p === PH.fall ? ['แห้งใน', h] : ['น้ำใกล้ปกติ', 0], v = Math.max(0, Math.min(1, (T!.l - LOW) / (95 - LOW)));
  put(e, `<i class="${T!.l > 0 ? 'hi' : ''}" style="--v:${v.toFixed(2)}"></i>${ui('water')}<b>${t[0]}</b>${t[1] ? ` ${t[1]} ชม.` : ''}`);
}

let img: HTMLCanvasElement | undefined, key = '';
/** แผ่นสีฟ้าของพื้นที่น้ำท่วม ลายทางจาง ๆ คือที่ที่จะท่วมในรอบนี้ วาดใหม่เฉพาะตอนระดับเปลี่ยน */
export function sheet(s: Sim): HTMLCanvasElement | null {
  const T = s.tide; if (!T || (T.l <= -12 && !T.m)) return null; const k = [s.seed, T.l, T.d, T.m, T.x, T.z].join(); if (img && k === key) return img; key = k; const c = (img ??= document.createElement('canvas')); c.width = c.height = MAP; const x = c.getContext('2d')!, D = x.createImageData(MAP, MAP), a = D.data, h = heights(s.w), F = s.w.floor;
  for (let i = 0; i < h.length; i++) { const b = h[i]; if (b === 255 || F[i] === FL.water) continue; const X = i % MAP, Z = (i - X) / MAP, g = b + FLOOR_Y[F[i]] * 100 + (T.d ? dykeAt(T, X + .5, Z + .5) : 0), d = T.l - g; if (d > 3) { a[i * 4] = 44; a[i * 4 + 1] = 112; a[i * 4 + 2] = 178; a[i * 4 + 3] = 125 + Math.min(95, d * 1.3); } else if (T.m - g > 3 && T.m && (X + Z & 3) < 2) { a[i * 4] = 60; a[i * 4 + 1] = 140; a[i * 4 + 2] = 210; a[i * 4 + 3] = 125; } }
  x.putImageData(D, 0, 0); return c;
}
export const legend = (s: Sim): string => { const T = s.tide!; return `<span class="wlg">${T.l > -8 ? '<i></i>น้ำท่วมอยู่' : ''}${T.m > T.l + 2 ? '<i class="f"></i>คราวนี้จะท่วมถึง' : ''}</span>`; };

/** คำเตือนเหนือของในตู้ที่กำลังแช่น้ำ หรือจะโดนน้ำในรอบนี้ */
export function damp(app: App): string {
  const c = app.cont, s = app.sim, T = s.tide, o = c && c.c[0] === 'o' ? s.w.objs.get(+c.c.slice(1)) : undefined; if (!T || !o || !T.p) return ''; if (o.t === RACK) return '<p class="dmp ok">ของบนชั้นนี้ไม่โดนน้ำ</p>'; const d = soakIf(s, T.l, o);
  return d > SOAK ? `<p class="dmp">แช่น้ำลึก ${Math.round(d)} ซม. อาหาร ยา เมล็ดพันธุ์ และของใช้ไฟฟ้ากำลังเสียไปเรื่อย ๆ</p>` : T.m && soakIf(s, T.m, o) > SOAK ? '<p class="dmp">คราวนี้น้ำจะท่วมถึงที่เก็บนี้ ย้ายของขึ้นที่สูงหรือใส่ชั้นยกของ</p>' : '';
}

/** แผงขับตอนอยู่บนเรือ: เรือพายไม่มีเครื่อง ไฟ แตร และมาตรน้ำมัน ปุ่มลงรถเปลี่ยนเป็นขึ้นฝั่ง */
export function boatHud(s: Sim, root: HTMLElement): void { const k = s.car ? VEHS[s.car.d.k].boat : undefined, e = root.querySelector<HTMLElement>('.car [data-d=exit] em'); cls(root, 'boat', !!k); cls(root, 'oar', k === 'oar'); if (e) put(e, k ? 'ขึ้นฝั่ง' : 'ลงรถ'); }
/** เรือทุกลำบนแผนที่ */
export const boatMarks = (s: Sim, L: (x: number, z: number, k: string, n: string) => void): void => { for (const v of s.vehs.values()) if (VEHS[v.d.k].boat) L(v.x, v.z, 'vh bt', ui('boat')); };
