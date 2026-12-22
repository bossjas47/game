/** ดึงชุดแต่งตัวและท่าทางจากโค้ดเกม ให้ art/cast.py เอาไปจัดเป็นไฟล์งาน Blender
 *  npx esbuild art/cast.ts --bundle --platform=node --format=esm --outfile=$ART_TMP/cast.mjs && node $ART_TMP/cast.mjs $ART_TMP/cast.json */
import { readFileSync, writeFileSync } from 'node:fs';
import { ACT, TAU } from '../src/shared/const';
import { PROFS } from '../src/shared/recipes';
import { ZKINDS, ZS, ZT } from '../src/shared/zombies';
import type { Look } from '../src/client/render/chars';
import { playerLook, zombieLook } from '../src/client/render/looks';
import { humanRig, newPose, posePlayer, poseZombie, solve, type PAnim, type Rig, type ZAnim } from '../src/client/render/pose';
import { poseSpecial, specialLook } from '../src/client/render/specials';

const SP = [ZS.brute, ZS.screamer, ZS.crawler, ZS.krasue, ZS.pret], spId = SP.map(k => ZKINDS[k].id), names = ['man', 'woman', ...spId];
const rig = new Map<string, Rig>(), bones: Record<string, unknown> = {}; for (const n of names) { const h = JSON.parse(readFileSync(`public/models/${n}.json`, 'utf8')); rig.set(n, humanRig(h.bones)); bones[n] = h.bones; }
interface Clip { n: string; rig: string; loop: boolean; /** เฟรมละ 16 กระดูก x 3x4 (ท่าเทียบกับท่าปั้น แกนของเกม) */ f: number[][] }
const clips: Clip[] = [], p = newPose(), out = new Float32Array(16 * 12), STEP = 2, FPS = 30;
const bake = (r: string, n: string, sec: number, loop: boolean, pose: (t: number, k: number) => void): void => { const N = Math.max(2, Math.round(sec * FPS / STEP)), f: number[][] = []; for (let i = 0; i <= N; i++) { pose(i / N * sec, i / N); solve(p, rig.get(r)!, 0, 0, 0, 0, 1, 1, out, 0); f.push([...out].map(v => +v.toFixed(5))); } clips.push({ n: `${r}.${n}`, rig: r, loop, f }); };
const P0: PAnim = { speed: 0, ph: 0, sneak: 0, aim: 0, hold: 0, act: 0, at: 0, down: 0, dead: 0, seat: 0, sleep: 0, time: 0, seed: .37, limp: 0, back: 0, strafe: 0, recoil: 0, drag: 0, chill: 0 };
for (const r of ['man', 'woman']) {
  const person = (n: string, sec: number, loop: boolean, f: (t: number, k: number) => Partial<PAnim>): void => bake(r, n, sec, loop, (t, k) => posePlayer(p, { ...P0, time: t, ...f(t, k) })), gait = (n: string, v: number, stride: number, o: Partial<PAnim> = {}): void => person(n, stride / v, true, (_, k) => ({ speed: v, ph: k * TAU, time: 0, ...o })), act = (n: string, a: number, sec: number, o: Partial<PAnim> = {}): void => person(n, sec, false, (_, k) => ({ act: a, at: k, ...o }));
  person('ยืน', 4, true, () => ({})); gait('เดิน', 2, 1.5); gait('วิ่ง', 4.2, 2.35); gait('ย่อง', 1, 1.05, { sneak: 1 }); gait('ลากศพ', .9, 1.05, { drag: 1, back: 1 }); person('หนาวสั่น', 2, true, () => ({ chill: 1 }));
  act('ฟันมือเดียว', ACT.swing, .5, { hold: 1 }); act('ฟันสองมือ', ACT.swing2, .7, { hold: 2 }); act('แทง', ACT.stab, .5, { hold: 1 }); act('ผลัก', ACT.shove, .5); act('ปีนรั้ว', ACT.climb, .9); act('อ้วก', ACT.puke, 2.2); act('ไอ', ACT.cough, 1.1); act('เตะ', ACT.muay, .6); act('ไหว้', ACT.wai, 1.8); person('รำวง', TAU / 3, true, t => ({ act: ACT.dance, at: .5, time: t }));
  person('เล็งปืนพก', 2, true, () => ({ aim: 1, hold: 3 })); person('เล็งปืนยาว', 2, true, () => ({ aim: 1, hold: 4 })); person('นอน', 3, true, () => ({ sleep: 1 })); person('ล้มรอช่วย', 3, true, () => ({ down: 1 })); person('ตาย', .6, false, (_, k) => ({ dead: Math.max(.02, k) }));
  const z = (n: string, sec: number, loop: boolean, f: (t: number, k: number) => Partial<ZAnim>): void => bake(r, 'ซอมบี้' + n, sec, loop, (t, k) => poseZombie(p, { st: ZT.idle, t, speed: 0, ph: 0, time: 1, seed: 2.37, ...f(t, k) }));
  z('ยืน', 4, true, t => ({ time: t })); z('เดิน', 1.15 / .8, true, (_, k) => ({ st: ZT.walk, speed: .8, ph: k * TAU })); z('วิ่ง', 2 / 3, true, (_, k) => ({ st: ZT.run, speed: 3, ph: k * TAU })); z('โจมตี', .9, false, () => ({ st: ZT.attack })); z('เซ', .45, false, () => ({ st: ZT.stagger })); z('ทุบประตู', TAU / 5.2, true, t => ({ st: ZT.bash, time: t })); z('คลาน', TAU / 1.6 / 2, true, (_, k) => ({ st: ZT.crawl, ph: k * TAU / 1.6 })); z('กิน', TAU / 5, true, t => ({ st: ZT.eat, time: t })); z('ลุก', 1, false, () => ({ st: ZT.getup })); z('ตาย', .6, false, () => ({ st: ZT.dead }));
}
SP.forEach((k, i) => {
  const r = spId[i], z = (n: string, sec: number, loop: boolean, f: (t: number, k: number) => Partial<ZAnim>): void => bake(r, n, sec, loop, (t, q) => poseSpecial(p, k, { st: ZT.idle, t, speed: 0, ph: 0, time: 1, seed: 1.37, ...f(t, q) })), v = [1, 1.9, 3, 2.7, 1.35][i], stride = v > 1.9 ? 2 : 1.15;
  z('ยืน', 4, true, t => ({ time: t })); if (k !== ZS.crawler) z('เดิน', stride / v, true, (t, q) => ({ st: v > 1.5 ? ZT.run : ZT.walk, speed: v, ph: q * TAU, time: 1 + t })); else z('คลาน', 2 / v, true, (t, q) => ({ st: ZT.crawl, speed: v, ph: q * TAU, time: 1 + t })); z('โจมตี', .9, false, t => ({ st: ZT.attack, time: 1 + t })); if (k === ZS.screamer || k === ZS.pret || k === ZS.brute) z('กรีดร้อง', 1.6, false, t => ({ st: ZT.scream, time: 1 + t })); if (k < ZS.krasue) z('ตาย', .6, false, () => ({ st: ZT.dead }));
});
const L = (n: string, l: Look, clip: string): Record<string, unknown> => ({ n, m: l.m, parts: l.parts, pal: l.pal, hat: l.hat, scale: l.scale, clip: `${l.m}.${clip}` }), cast = [
  ...PROFS.map((q, i) => L(q.n, playerLook(i, { skin: i * 3 % 5, hair: i % 3, style: [0, 4, 1, 2, 3, 5, 6, 0][i] }, i === 0 ? { bag: 'schoolbag' } : {}), ['ยืน', 'ยืน', 'เล็งปืนพก', 'ฟันมือเดียว', 'เดิน', 'ยืน', 'ไหว้', 'ฟันสองมือ'][i])),
  ...([[0, 5, 'ซอมบี้ยืน'], [1, 9, 'ซอมบี้เดิน'], [2, 4, 'ซอมบี้โจมตี'], [5, 3, 'ซอมบี้เดิน']] as [number, number, string][]).map(([k, s, c]) => L('ซอมบี้' + ZKINDS[k].n, zombieLook(k, s), c)),
  ...SP.map((k, i) => L(ZKINDS[k].n, specialLook(k, 3), i === 2 ? 'คลาน' : i === 1 ? 'กรีดร้อง' : i > 2 ? 'ยืน' : 'เดิน')),
];
writeFileSync(process.argv[2], JSON.stringify({ bones, clips, cast })); console.log(clips.length, 'ท่า', cast.length, 'ตัว', cast.map(c => c.n).join(' '));
