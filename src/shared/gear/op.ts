/** สร้างปุ่มหนึ่งปุ่ม: ชื่อคำสั่ง ข้อความ วินาทีที่ใช้ ทำได้ไหม เหตุผลที่ทำไม่ได้ เสียงดังกี่เมตร */
import type { Op } from '../state';
export const mkOp = (op: string, n: string, t = 0, ok = true, why = '', snd = 0): Op => ({ op, n, t, ok, why, snd });
