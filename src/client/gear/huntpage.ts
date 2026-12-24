/** แผ่นลายแทง: ภาพวาดมือจากแผนที่จริงรอบจุดขุด คำใบ้ และหมุดในหน้าแผนที่ */
import { DIR_N, E, FL } from '../../shared/const';
import { OBJS, footprint } from '../../shared/defs';
import { sight } from '../../shared/gear/hunt';
import { hasTool } from '../../shared/items';
import { hash01 } from '../../shared/rng';
import { idx, inMap, type World } from '../../shared/world';
import { ui } from '../icons';
import { esc } from '../ui/dom';
import { spotName } from '../ui/zone';
import type { Sim } from '../world';
import type { Spot } from './huntkit';

/** ขนาดภาพ และกว้างกี่เมตร */
const N = 680, VIEW = 88, INK = '#46301a', RED = '#a8261b', ROAD = new Set<number>([FL.asphalt, FL.concrete, FL.sidewalk, FL.gravel, FL.cement]);
const PALM = new Set(['coconut', 'banana', 'papayat']), TREE = new Set(['mango', 'raintree', 'teak', 'limet', 'mangrove', 'mangrove2']), HILL = new Set(['cliff', 'rock', 'crag2', 'crag4', 'crag8', 'surfrock', 'mound', 'face']);

/** ทางเดินจริงในกรอบภาพ จากฝั่งที่คนกางอยู่มาถึงหลุม ลัดเลาะน้ำกับกำแพงแล้วเกลาให้โค้ง (สลับลำดับทิศทีละช่อง ทางเฉียงจะได้ไม่หักเป็นมุมฉาก) */
function trail(w: World, q: Spot, from: readonly [number, number], x0: number, z0: number): [number, number][] {
  const S = VIEW, at = new Int16Array(S * S).fill(-1), Q = new Int16Array(S * S), tx = Math.floor(q.x) - x0, tz = Math.floor(q.z) - z0; let n = 1, end = tz * S + tx, best = 1e9; Q[0] = end; at[end] = end;
  for (let h = 0; h < n; h++) { const c = Q[h], a = c % S, b = (c / S) | 0, d = Math.hypot(x0 + a + .5 - from[0], z0 + b + .5 - from[1]); if (d < best) { best = d; end = c; } for (let i = 0; i < 4; i++) { const k = (a + b) & 1 ? i ^ 2 : i, e = a + (k === 0 ? 1 : k === 1 ? -1 : 0), f = b + (k === 2 ? 1 : k === 3 ? -1 : 0); if (e < 0 || f < 0 || e >= S || f >= S || at[f * S + e] >= 0 || !w.side(x0 + a, z0 + b, x0 + e, z0 + f)) continue; at[f * S + e] = c; Q[n++] = f * S + e; } }
  const P: [number, number][] = []; for (let c = end; ; c = at[c]) { P.push([x0 + c % S + .5, z0 + ((c / S) | 0) + .5]); if (at[c] === c) break; } const out: [number, number][] = []; for (let i = 0; i < P.length; i += 2) { let a = 0, b = 0, m = 0; for (let j = Math.max(0, i - 6); j <= Math.min(P.length - 1, i + 6); j++) { a += P[j][0]; b += P[j][1]; m++; } out.push([a / m, b / m]); } return out;
}

/** วาดลายแทงหนึ่งแผ่น from = คนกางอยู่ตรงไหน (เส้นประเข้ามาจากทางนั้น) */
export function sketch(c: HTMLCanvasElement, w: World, q: Spot, from: readonly [number, number]): void {
  c.width = c.height = N; const x = c.getContext('2d')!, key = Math.floor(q.x) * 1031 + Math.floor(q.z) * 7919, H = (n: number): number => hash01(key + n * 131), S = N / VIEW, ox = q.x - VIEW / 2 + (H(1) - .5) * 30, oz = q.z - VIEW / 2 + (H(2) - .5) * 30, X = (a: number): number => (a - ox) * S, Z = (b: number): number => (b - oz) * S;
  // มือสั่นนิด ๆ: จุดเดียวกันขยับเท่ากันเสมอ เส้นที่ต่อกันจึงไม่ขาด
  const jx = (a: number, b: number): number => X(a) + (hash01(a * 733 + b * 1999) - .5) * 3.4, jz = (a: number, b: number): number => Z(b) + (hash01(a * 1499 + b * 577) - .5) * 3.4, seg = (a: number, b: number, e: number, f: number): void => { x.moveTo(jx(a, b), jz(a, b)); x.lineTo(jx(e, f), jz(e, f)); };
  // กระดาษขอบขาด มุมหนึ่งแหว่ง
  const edge: [number, number][] = [], tear = Math.floor(H(3) * 4), cut = 46 + H(4) * 34, side = (a: number, b: number, e: number, f: number, k: number): void => { const L = Math.hypot(e - a, f - b), n = Math.round(L / 17); for (let i = 0; i < n; i++) { const t = i / n, r = (H(k * 90 + i) - .5) * 7 + (H(k * 90 + i + 400) > .93 ? 7 : 0), u = (e - a) / L, v = (f - b) / L; edge.push([a + (e - a) * t - v * r, b + (f - b) * t + u * r]); } };
  const m = 13, C: [number, number][] = [[m, m], [N - m, m], [N - m, N - m], [m, N - m]]; for (let i = 0; i < 4; i++) { const [a, b] = C[i], [e, f] = C[(i + 1) % 4], u = Math.sign(e - a), v = Math.sign(f - b), s = i === tear ? cut : 0, t = (i + 1) % 4 === tear ? cut * .8 : 0; side(a + u * s, b + v * s, e - u * t, f - v * t, i + 1); if (t) side(e - u * t, f - v * t, e + (i === 0 ? 0 : i === 1 ? -cut : i === 2 ? 0 : cut), f + (i === 0 ? cut : i === 1 ? 0 : i === 2 ? -cut : 0), i + 6); }
  const shape = (): void => { x.beginPath(); edge.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); }; shape(); x.save(); x.clip(); const g = x.createLinearGradient(0, 0, N, N); g.addColorStop(0, '#ecdcb1'); g.addColorStop(.55, '#e2cd98'); g.addColorStop(1, '#d6bb80'); x.fillStyle = g; x.fillRect(0, 0, N, N);
  for (let i = 0; i < 26; i++) { const a = H(20 + i) * N, b = H(60 + i) * N, r = 24 + H(100 + i) * 92, k = x.createRadialGradient(a, b, 0, a, b, r); k.addColorStop(0, `rgba(128,84,34,${(.05 + H(140 + i) * .09).toFixed(3)})`); k.addColorStop(1, 'rgba(128,84,34,0)'); x.fillStyle = k; x.fillRect(a - r, b - r, r * 2, r * 2); }
  x.lineWidth = 1; x.strokeStyle = 'rgba(96,62,24,.10)'; x.beginPath(); for (let i = 0; i < 170; i++) { const a = H(200 + i) * N, b = H(400 + i) * N, d = H(600 + i) * 6.28; x.moveTo(a, b); x.lineTo(a + Math.cos(d) * 9, b + Math.sin(d) * 9); } x.stroke();

  // น้ำ ถนน นา แล้วลากเส้นขอบ
  const x0 = Math.floor(ox) - 1, z0 = Math.floor(oz) - 1, x1 = x0 + VIEW + 2, z1 = z0 + VIEW + 2, kind = (a: number, b: number): number => { if (!inMap(a, b)) return 0; const f = w.floor[idx(a, b)]; return f === FL.water ? 1 : ROAD.has(f) && !w.bld[idx(a, b)] ? 2 : f === FL.paddy ? 3 : f === FL.dirt || f === FL.sand || f === FL.mud ? 4 : 0; };
  for (let b = z0; b <= z1; b++) for (let a = x0, s = x0, k = kind(x0, b); a <= x1 + 1; a++) { const t = a > x1 ? -1 : kind(a, b); if (t === k) continue; if (k > 0) { x.fillStyle = k === 1 ? 'rgba(66,104,112,.36)' : k === 2 ? 'rgba(126,86,40,.24)' : k === 3 ? 'rgba(112,118,44,.15)' : 'rgba(168,108,44,.13)'; x.fillRect(X(s), Z(b), (a - s) * S + .6, S + .6); } s = a; k = t; }
  x.lineCap = x.lineJoin = 'round'; for (const [k, al, lw] of [[2, .5, 1.6], [3, .3, 1.2], [1, .9, 2.6]]) { x.beginPath(); for (let b = z0; b <= z1; b++) for (let a = x0; a <= x1; a++) { const h = kind(a, b) === k; if (h !== (kind(a + 1, b) === k)) seg(a + 1, b, a + 1, b + 1); if (h !== (kind(a, b + 1) === k)) seg(a, b + 1, a + 1, b + 1); } x.strokeStyle = INK; x.globalAlpha = al; x.lineWidth = lw; x.stroke(); }
  x.globalAlpha = .55; x.lineWidth = 1.6; x.beginPath(); for (let b = z0; b <= z1; b++) for (let a = x0; a <= x1; a++) { const h = (a * 7 + b * 13) % 29, k = kind(a, b); if (k === 1 && !h) { const s = X(a), t = Z(b + .5); x.moveTo(s - 7, t); x.quadraticCurveTo(s - 3.5, t - 5, s, t); x.quadraticCurveTo(s + 3.5, t + 5, s + 7, t); } else if (k === 3 && h % 10 === 4) { const s = X(a + .5), t = Z(b + .7); x.moveTo(s - 3, t); x.lineTo(s - 4.5, t - 7); x.moveTo(s, t); x.lineTo(s, t - 9); x.moveTo(s + 3, t); x.lineTo(s + 4.5, t - 7); } } x.stroke();
  // รั้วกับกำแพงนอกบ้าน
  x.globalAlpha = .5; x.lineWidth = 1.7; x.setLineDash([5, 4]); x.beginPath(); for (let b = z0; b <= z1; b++) for (let a = x0; a <= x1; a++) { if (!inMap(a, b) || !inMap(a - 1, b - 1)) continue; const i = idx(a, b); if (w.bld[i]) continue; if (w.kN[i] && w.kN[i] !== E.opening && !w.bld[i - 1024]) seg(a, b, a + 1, b); if (w.kW[i] && w.kW[i] !== E.opening && !w.bld[i - 1]) seg(a, b, a, b + 1); } x.stroke(); x.setLineDash([]);

  // บ้าน: กรอบสี่เหลี่ยมมีสันหลังคาและลายแรเงา
  for (const b of w.buildings) {
    const a = X(b.x), t = Z(b.z), W = b.w * S, D = b.d * S, long = b.w >= b.d; if (a > N || t > N || a + W < 0 || t + D < 0) continue; const box = (): void => { x.beginPath(); [[b.x, b.z], [b.x + b.w, b.z], [b.x + b.w, b.z + b.d], [b.x, b.z + b.d]].forEach(([e, f], i) => (i ? x.lineTo(jx(e, f), jz(e, f)) : x.moveTo(jx(e, f), jz(e, f)))); x.closePath(); };
    x.globalAlpha = 1; x.fillStyle = '#d2b074'; box(); x.fill(); x.save(); x.clip(); x.globalAlpha = .34; x.strokeStyle = INK; x.lineWidth = 1.2; x.beginPath(); if (long) for (let s = a; s < a + W; s += 7) { x.moveTo(s, t + D / 2); x.lineTo(s + 2, t + D); } else for (let s = t; s < t + D; s += 7) { x.moveTo(a + W / 2, s); x.lineTo(a + W, s + 2); } x.stroke(); x.restore();
    x.globalAlpha = .92; x.lineWidth = 2.6; x.strokeStyle = INK; box(); x.stroke(); x.lineWidth = 1.7; x.beginPath(); if (long) { x.moveTo(a + 2, t + D / 2); x.lineTo(a + W - 2, t + D / 2 + 1); } else { x.moveTo(a + W / 2, t + 2); x.lineTo(a + W / 2 + 1, t + D - 2); } x.stroke();
  }
  // ต้นไม้ ไผ่ และหิน
  const L: [number, () => void][] = []; w.near(ox + VIEW / 2, oz + VIEW / 2, VIEW / 2 + 1, o => {
    const id = OBJS[o.t].id, [a, b] = w.objCenter(o); if (w.bld[idx(Math.floor(a), Math.floor(b))]) return; const p = X(a), t = Z(b), r = hash01(o.id * 37);
    if (TREE.has(id)) { const R = id === 'raintree' ? 15 : 9.5 + r * 2; L.push([b, () => { x.globalAlpha = 1; x.fillStyle = '#b9ab69'; x.beginPath(); for (let i = 0; i < 5; i++) { const d = i / 5 * 6.283 + r; x.moveTo(p + Math.cos(d) * R * .5 + R * .56, t - R * .8 + Math.sin(d) * R * .42); x.arc(p + Math.cos(d) * R * .5, t - R * .8 + Math.sin(d) * R * .42, R * .56, 0, 6.29); } x.lineWidth = 3.2; x.strokeStyle = INK; x.stroke(); x.fill(); x.lineWidth = 2; x.beginPath(); x.moveTo(p, t - R * .15); x.lineTo(p, t + R * .42); x.stroke(); }]); }
    else if (PALM.has(id)) L.push([b, () => { x.globalAlpha = .9; x.strokeStyle = INK; x.lineWidth = 1.9; x.beginPath(); x.moveTo(p, t + 4); x.quadraticCurveTo(p + 3 - r * 6, t - 5, p, t - 14); for (const d of [-2.7, -2.05, -1.1, -.45, .15, 3]) { x.moveTo(p, t - 14); x.quadraticCurveTo(p + Math.cos(d) * 7, t - 17 + Math.sin(d) * 6, p + Math.cos(d) * 12, t - 11 + Math.sin(d) * 5); } x.stroke(); }]);
    else if (id === 'bamboo') L.push([b, () => { x.globalAlpha = .85; x.strokeStyle = INK; x.lineWidth = 1.8; x.beginPath(); for (const d of [-4, 0, 4]) { x.moveTo(p + d * .6, t + 4); x.quadraticCurveTo(p + d, t - 8, p + d * 2, t - 16 + Math.abs(d)); x.moveTo(p + d, t - 7); x.lineTo(p + d + 5, t - 11); } x.stroke(); }]);
    else if (HILL.has(id)) { const [fw] = footprint(OBJS[o.t], o.r), R = Math.max(8, Math.min(26, fw * S * .55)); L.push([b, () => { x.globalAlpha = 1; x.fillStyle = '#cdb27c'; x.strokeStyle = INK; x.lineWidth = 2.3; x.beginPath(); x.moveTo(p - R, t + R * .5); x.lineTo(p - R * .35, t - R * .55); x.lineTo(p - R * .05, t - R * .25); x.lineTo(p + R * .3, t - R * .75); x.lineTo(p + R, t + R * .5); x.fill(); x.stroke(); x.lineWidth = 1.3; x.globalAlpha = .55; x.beginPath(); for (let i = 1; i < 4; i++) { x.moveTo(p + R * (.3 + i * .13), t - R * (.75 - i * .27)); x.lineTo(p + R * (.12 + i * .16), t + R * .32); } x.stroke(); }]); }
  }); L.sort((a, b) => a[0] - b[0]).forEach(k => k[1]());

  // เส้นประจากทางที่เรามา แล้วกากบาทแดง
  const cx = X(q.x), cz = Z(q.z), way = trail(w, q, from, x0 + 1, z0 + 1); x.globalAlpha = .9; x.strokeStyle = RED; x.lineWidth = 5; x.setLineDash([13, 13]); x.beginPath(); for (const [a, b] of way) if (Math.hypot(a - q.x, b - q.z) > 4.4) x.lineTo(X(a), Z(b)); x.stroke(); x.setLineDash([]);
  x.globalAlpha = .55; x.fillStyle = '#e6d29d'; x.beginPath(); x.arc(cx, cz, 27, 0, 6.29); x.fill(); x.globalAlpha = 1; for (const [a, l] of [[.78 + (H(6) - .5) * .3, 25], [2.38 + (H(7) - .5) * .3, 27]]) { const s = Math.cos(a), t = Math.sin(a); x.fillStyle = RED; x.beginPath(); x.moveTo(cx - s * l - t * 3, cz - t * l + s * 3); x.quadraticCurveTo(cx - t * 7, cz + s * 7, cx + s * l - t * 2, cz + t * l + s * 2); x.lineTo(cx + s * l + t * 3, cz + t * l - s * 3); x.quadraticCurveTo(cx + t * 6, cz - s * 6, cx - s * l + t * 3, cz - t * l - s * 3); x.fill(); }
  // ชื่อสถานที่ใกล้ ๆ และทิศเหนือ
  const near = w.places.map(p => [Math.hypot(p.x - q.x, p.z - q.z), X(p.x), Z(p.z), p.n] as const).filter(p => p[1] > 60 && p[1] < N - 60 && p[2] > 44 && p[2] < N - 34).sort((a, b) => a[0] - b[0]), put: [number, number, number][] = [[cx, cz, 40]]; x.textAlign = 'center'; x.font = '600 21px Petch, Plex, sans-serif'; for (const [, a, b, n] of near) { if (put.length > 3) break; const h = x.measureText(n).width / 2 + 8, t = Math.max(h + 14, Math.min(N - h - 14, a)), o = Math.abs(b - cz) < 46 && Math.abs(t - cx) < h + 30 ? (b < cz ? cz - 50 : cz + 58) : b; if (put.some(p => Math.abs(p[0] - t) < p[2] + h && Math.abs(p[1] - o) < 30)) continue; put.push([t, o, h]); x.save(); x.translate(t, o); x.rotate((hash01(n.length * 77 + key) - .5) * .07); x.lineWidth = 6; x.strokeStyle = 'rgba(232,214,166,.92)'; x.strokeText(n, 0, 6); x.fillStyle = '#5a2c14'; x.fillText(n, 0, 6); x.restore(); }
  const [nx, nz] = ([[64, 88, 0], [N - 64, 88, 1], [N - 64, N - 70, 2], [64, N - 70, 3]] as [number, number, number][]).sort((a, b) => Math.hypot(b[0] - cx, b[1] - cz) - (b[2] === tear ? 2000 : 0) - Math.hypot(a[0] - cx, a[1] - cz) + (a[2] === tear ? 2000 : 0))[0], halo = x.createRadialGradient(nx, nz - 8, 22, nx, nz - 8, 58); halo.addColorStop(0, 'rgba(229,210,160,.85)'); halo.addColorStop(1, 'rgba(229,210,160,0)'); x.globalAlpha = 1; x.fillStyle = halo; x.fillRect(nx - 58, nz - 66, 116, 116);
  x.globalAlpha = .85; x.strokeStyle = x.fillStyle = INK; x.lineWidth = 2.4; x.beginPath(); x.moveTo(nx, nz + 26); x.lineTo(nx, nz - 12); x.moveTo(nx - 13, nz + 8); x.lineTo(nx + 13, nz + 8); x.stroke(); x.beginPath(); x.moveTo(nx, nz - 26); x.lineTo(nx - 8, nz - 8); x.lineTo(nx + 8, nz - 8); x.fill(); x.font = '600 17px Petch, Plex, sans-serif'; x.fillText('เหนือ', nx, nz - 34);

  // รอยพับกับขอบที่ไหม้คล้ำ
  x.globalAlpha = 1; for (const [a, v] of [[N / 3, 1], [N * 2 / 3, 1], [N / 2, 0]]) for (const [o, k] of [[-1.5, 'rgba(255,246,214,.5)'], [1, 'rgba(84,52,18,.28)']] as [number, string][]) { x.strokeStyle = k; x.lineWidth = 1.6; x.beginPath(); if (v) { x.moveTo(a + o, 0); x.lineTo(a + o + 2, N); } else { x.moveTo(0, a + o); x.lineTo(N, a + o - 2); } x.stroke(); }
  shape(); for (const [k, a] of [[64, .05], [40, .07], [22, .1], [9, .2], [3, .4]]) { x.strokeStyle = `rgba(92,54,16,${a})`; x.lineWidth = k; x.stroke(); } x.restore();
}

/** คำใบ้สองบรรทัด: ไปทางไหนจากที่ที่รู้จัก และฝังไว้ข้างอะไร */
export function clue(s: Sim, q: Spot): [string, string, string] {
  const { w } = s, f = s.flag, o = sight(w, q.x, q.z); let n = '', d = 1e9, a = 0; for (const p of w.places) { const e = Math.hypot(p.x - q.x, p.z - q.z); if (e < d) { d = e; n = p.n; a = Math.round(Math.atan2(q.x - p.x, q.z - p.z) / (Math.PI / 4) + 8) % 8; } }
  return [spotName(w, q.x, q.z, f ? { x: f.x + .5, z: f.z + .5 } : null), d < 18 ? `อยู่ติดกับ${n}` : `จาก${n} ไปทาง${DIR_N[a]} ราว ${Math.round(d / 5) * 5} เมตร`, `ฝังไว้${o ? 'ข้าง' + OBJS[o.t].n : 'กลางที่โล่ง'} สังเกตไม้ไขว้สีแดงบนกองดิน`];
}
/** ข้อความกับปุ่มใต้ภาพ on = ลูกศรนำทางไปจุดนี้อยู่ */
export function words(s: Sim, q: Spot, on: boolean): string {
  const [a, b, c] = clue(s, q); return `<h3>ลายแทงเก่า</h3><b>${esc(a)}</b><p>${esc(b)}</p><p>${esc(c)}</p>${hasTool(s.inv, 'dig') ? '' : '<p class="need">พกจอบหรือพลั่วไปด้วย ไม่อย่างนั้นขุดไม่ได้</p>'}<div><button data-a="g:lmap">${ui('map')}ดูในแผนที่</button><button data-a="g:lgo">${ui('dig')}${on ? 'เลิกนำทาง' : 'นำทาง'}</button><button class="pri" data-a="g:lok">เก็บลายแทง</button></div>`;
}
/** หมุดในหน้าแผนที่ */
export function digMarks(s: Sim, L: (x: number, z: number, k: string, n: string) => void): void { for (const q of s.kit.hunt.spots) L(q.x, q.z, 'pl dgm', `${ui('dig')}จุดในลายแทง`); }
