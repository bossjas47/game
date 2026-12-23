/** กิจกรรมที่ผู้เล่นเริ่มกันเอง: ประลอง แข่งความเร็ว ฟุตบอล เพลง และพลุ */

/** ลูกบอลใช้ช่องของสัตว์ในภาพรวม: เลขเริ่ม จำนวนสูงสุด และชนิด (สัตว์จริงไม่เกิน 120 ตัว ชนิดไม่ถึง 15) */
export const BALL = 250, BALLS = 3, BALL_K = 15;
export const TUNE_N = ['เพลงรถพุ่มพวง', 'รำวง', 'หมอลำ', 'เพลงช้า', 'เพลงเต้น'];
/** เตะหรือคว้าบอลได้ในระยะนี้ */
export const KICK_R = 1.25;
/** ประลอง: st 0 รอรับคำท้า 1 นับถอยหลัง 2 สู้กันอยู่ at = เวลาเซิร์ฟเวอร์ (มิลลิวินาที) ที่คำท้าหมดอายุ เริ่มสู้ หรือหมดเวลา h = แรงที่เหลือของแต่ละฝ่าย */
export interface DuelS { a: number; b: number; st: number; at: number; h: [number, number] }
/** ผู้แข่ง: d = เหลืออีกกี่เมตร t = เวลาที่เข้าเส้นชัย (วินาที 0 = ยังไม่ถึง) out = ออกจากการแข่ง */
export interface RacerS { id: number; n: string; d: number; t: number; out?: boolean }
/** วิ่ง ขับรถ พายเรือ */
export const RACE_N = ['วิ่ง', 'ขับรถ', 'เรือ'];
/** การแข่ง: st 0 รอคน 1 นับถอยหลัง 2 แข่งอยู่ 3 จบแล้ว at = เวลาเซิร์ฟเวอร์ที่ปล่อยตัว */
export interface RaceS { by: number; n: string; k: number; sx: number; sz: number; x: number; z: number; st: number; at: number; ps: RacerS[]; /** สถิติเดิมของเส้นทางนี้ */ best?: { t: number; w: string } }
/** เส้นทางที่เคยแข่ง พร้อมเวลาดีที่สุด */
export interface CourseS { n: string; k: number; sx: number; sz: number; x: number; z: number; t: number; w: string }
/** สนามบอล: คะแนนของแต่ละฝั่ง */
export interface PitchS { id: number; x: number; z: number; g: [string, number][] }
export interface FunS { d: DuelS[]; r: RaceS | null; c: CourseS[]; f: PitchS[]; /** ชนะประลองกี่ครั้ง */ w: [number, number][] }
export const NO_FUN: FunS = { d: [], r: null, c: [], f: [], w: [] };
/** ท้าประลองได้เมื่ออยู่ใกล้กันเท่านี้ เข้าร่วมแข่งได้เมื่อยืนใกล้จุดเริ่มเท่านี้ และระยะที่ถือว่าถึงเส้นชัย */
export const DUEL_R = 14, JOIN_R = 20, FIN_R = [3.5, 7, 7];
/** เวลาแบบ 1:23.4 */
export const lap = (t: number): string => `${Math.floor(t / 60)}:${(t % 60 < 10 ? '0' : '') + (t % 60).toFixed(1)}`;
/** ผลบอล เช่น เหนือ 2 : 1 ใต้ */
export const score = (g: [string, number][]): string => (g.length > 1 ? `${g[0][0]} ${g[0][1]} : ${g[1][1]} ${g[1][0]}` : g.length ? `ยิงเข้า ${g[0][1]} ลูก` : '');
