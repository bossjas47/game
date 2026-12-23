/** โมเดลของเล่นกับเพื่อน: ลำโพง ประตูบอล จุดเขี่ยบอล */
import type { Rng } from '../../shared/rng';
import { Geo, M, shade } from './geo';

export const PLAYS: Record<string, (g: Geo, r: Rng, v: number) => void> = {
  // ตู้ลำโพงบนลังไม้ มีมือหมุนและไฟเลี้ยงจากถ่าน
  speaker: g => {
    g.mat = M.plank; g.box(0, 0, 0, .62, .3, .5, 0x9a7444); g.mat = M.plain; g.box(0, .3, 0, .56, .78, .42, 0x23272b, { lo: .85 }); g.box(0, .32, .212, .5, .74, .01, 0x15181a); for (const [y, r] of [[.55, .19], [.88, .11]]) { g.push().move(0, y, .215).rotX(Math.PI / 2); g.cyl(0, 0, 0, r, .02, 0x3c4348, 14); g.cyl(0, .012, 0, r * .86, .012, 0x1a1d1f, 14, r * .5); g.cyl(0, .02, 0, r * .36, .02, 0xb9c4c6, 10, r * .2); g.pop(); }
    g.box(0, 1.08, 0, .58, .035, .44, 0xc9402f); g.mat = M.metal; g.rod([-.2, 1.11, 0], [-.2, 1.2, 0], .012, 0x8f979c, 5); g.rod([.2, 1.11, 0], [.2, 1.2, 0], .012, 0x8f979c, 5); g.rod([-.2, 1.2, 0], [.2, 1.2, 0], .016, 0x2a2f33, 6); g.mat = M.plain; for (let i = 0; i < 3; i++) g.box(-.16 + i * .09, 1.0, .218, .05, .035, .012, [0xf2c23a, 0x8fcf9a, 0xe98a9b][i]);
  },
  // เสาไม้ไผ่มีตาข่ายเชือก กว้างสามช่อง เดินผ่านได้
  goal: (g, r) => {
    const b = 0xcdb06a; g.mat = M.plain; for (const s of [-1, 1]) { g.cyl(s * 1.42, 0, .38, .045, 1.62, shade(b, .95 + r.next() * .1), 7, .04); g.rod([s * 1.42, 1.6, .38], [s * 1.42, .02, -.42], .028, b, 6); g.rod([s * 1.42, .04, .38], [s * 1.42, .04, -.42], .024, shade(b, .85), 5); } g.rod([-1.47, 1.6, .38], [1.47, 1.6, .38], .042, b, 7); g.rod([-1.42, .04, -.42], [1.42, .04, -.42], .024, shade(b, .85), 5);
    g.mat = M.fabric; const n = 0xe9e6da; for (let i = 0; i <= 14; i++) { const x = -1.42 + i * 2.84 / 14; g.rod([x, 1.58, .36], [x, .04, -.41], .006, n, 3); } for (let j = 1; j < 8; j++) { const t = j / 8, y = 1.58 - 1.54 * t, z = .36 - .77 * t; g.rod([-1.42, y, z], [1.42, y, z], .006, n, 3); for (const s of [-1, 1]) g.rod([s * 1.42, y, z], [s * 1.42, y, .38], .006, n, 3); }
  },
  kickoff: g => { g.mat = M.plain; for (let i = 0; i < 20; i++) { const t = i / 20 * Math.PI * 2; g.push().move(Math.cos(t) * .43, .005, Math.sin(t) * .43).rotY(-t).box(0, 0, 0, .055, .012, .12, 0xf1efe6).pop(); } g.cyl(0, .004, 0, .07, .012, 0xf1efe6, 10); },
};
