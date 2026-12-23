/** ผู้เล่นจำลอง: เดินเอง ค้นบ้าน ตีซอมบี้ ผ่านข้อความชุดเดียวกับเครื่องจริง */
import { PLAYER_R, angTo, MAP } from '../src/shared/const';
import { OBJS } from '../src/shared/defs';
import { generate } from '../src/shared/outer';
import { def, type Item } from '../src/shared/items';
import { decodeSnap, encodeMove, type C2S, type Eq, type MeS, type S2C, type Snap } from '../src/shared/net';
import { needOf } from '../src/shared/body';
import { SIG } from '../src/shared/sig';
import type { Obj, World } from '../src/shared/world';
import { applyHome } from '../src/shared/home';

export class Bot {
  w!: World; id = 0; x = 0; z = 0; a = 0; tok = ''; inv: Item[] = []; eq: Eq = { main: 0, head: 0, body: 0, bag: 0 }; me: MeS | null = null; snap: Snap | null = null; dead = false; msgs: S2C[] = []; bytes = 0; bin = 0; snaps = 0; cont: { c: string; items: Item[] | null } | null = null; tps = 0; errs: string[] = []; hours = 0; private gx = 0; private gz = 0; private t = 0; seen = new Set<string>();
  constructor(public name: string, public prof: number, public send: (d: string | Uint8Array) => void) {}
  cmd(m: C2S): void { this.send(JSON.stringify(m)); }
  join(x: Record<string, unknown> = {}): void { this.cmd({ k: 'join', v: SIG, name: this.name, prof: this.prof, look: { skin: 0, hair: 0, style: 1 }, ...x }); }
  recv(d: string | Uint8Array): void {
    if (typeof d !== 'string') { this.bin += d.length; this.snaps++; this.snap = decodeSnap(d); return; } this.bytes += d.length; for (const m of JSON.parse(d) as S2C[]) {
      this.seen.add(m.k); if (this.msgs.length < 4000) this.msgs.push(m); switch (m.k) {
        case 'hi': this.w = generate(m.seed); for (const [e, k, s] of m.edges) this.w.setEdge(e, k, s); for (const id of m.del) this.w.removeObj(id); for (const o of m.add) this.w.addObj({ id: o[0], t: o[1], x: o[2], z: o[3], r: o[4], v: o[5] }); this.id = m.id; this.tok = m.token; this.x = m.x; this.z = m.z; this.gx = m.x; this.gz = m.z; this.dead = false; break;
        case 'home': case 'tile': case 'paint': case 'note': case 'objm': applyHome(this.w, m); break;
        case 'edge': this.w.setEdge(m.e, m.t, m.s); break; case 'obj+': this.w.addObj({ id: m.o[0], t: m.o[1], x: m.o[2], z: m.o[3], r: m.o[4], v: m.o[5] }); break; case 'obj-': this.w.removeObj(m.id); break; case 'tp': this.x = m.x; this.z = m.z; this.dead = false; this.tps++; break; case 'inv': this.inv = m.inv; this.eq = m.eq; break; case 'me': this.me = m.s; break; case 'dead': this.dead = true; break; case 'cont': this.cont = { c: m.c, items: m.items }; break; case 'env': this.hours = m.hour; break; case 'err': this.errs.push(m.m); break;
      }
    }
  }
  /** คิดและเดิน ทุก dt วินาที */
  step(dt: number, R: () => number): void {
    if (!this.w) return; if (this.dead) { if (R() < .05) this.cmd({ k: 'respawn', prof: this.prof }); return; } this.t -= dt; const w = this.w, z = this.snap?.zs.filter(q => q.st !== 11).map(q => ({ q, d: Math.hypot(q.x - this.x, q.z - this.z) })).sort((a, b) => a.d - b.d)[0]; let sp = 2.2;
    if (z && z.d < 1.7) { this.a = angTo(z.q.x - this.x, z.q.z - this.z); this.cmd({ k: R() < .25 ? 'shove' : 'atk', a: this.a }); if (z.d < .8) { this.gx = this.x - Math.sin(this.a) * 2; this.gz = this.z - Math.cos(this.a) * 2; sp = 4; } }
    else if (this.t <= 0) {
      this.t = 1 + R() * 3; const near: { id: number; d: number; c: boolean }[] = []; const go = (o: Obj): boolean => { const [a, b] = w.objCenter(o), k = Math.hypot(a - this.x, b - this.z) || 1, q = Math.max(0, k - 1.1) / k; return w.clear(this.x, this.z, this.x + (a - this.x) * q, this.z + (b - this.z) * q); }; w.near(this.x, this.z, 9, o => { if (!!OBJS[o.t].cont && w.reachObj(o, this.x, this.z) && go(o)) near.push({ id: o.id, d: w.objDist(o, this.x, this.z), c: true }); }); const c = near.filter(o => o.c && !this.seen.has('o' + o.id)).sort((a, b) => a.d - b.d)[0];
      if (c && c.d < 1.3) { this.seen.add('o' + c.id); this.cmd({ k: 'op', o: 'obj', id: c.id, op: 'cont' }); this.t = 1.2; } else if (this.cont?.items?.length) { this.cmd({ k: 'takeall' }); this.cont = null; }
      else if (c && R() < .7) { const o = w.objs.get(c.id)!, [x, y] = w.objCenter(o); this.gx = x; this.gz = y; } else { const a = R() * 6.28, d = 4 + R() * 16; this.gx = this.x + Math.sin(a) * d; this.gz = this.z + Math.cos(a) * d; }
      const food = this.inv.find(i => def(i.t).eat && !def(i.t).raw), drink = this.inv.find(i => def(i.t).id === 'water' && (i.c ?? 0) > 0); if (this.me && this.me.hu < 55 && food) this.cmd({ k: 'use', u: food.u }); else if (this.me && this.me.th < 55 && drink) this.cmd({ k: 'use', u: drink.u }); else if (this.me?.w.some(q => needOf(q) && !['stitch', 'splint'].includes(needOf(q)))) this.cmd({ k: 'heal' });
      const best = this.inv.filter(i => def(i.t).melee).sort((a, b) => def(b.t).melee!.dmg - def(a.t).melee!.dmg)[0]; if (best && best.u !== this.eq.main) this.cmd({ k: 'eq', s: 'main', u: best.u }); for (let e = 0; e < 8; e++) { const tx = Math.floor(this.x), tz = Math.floor(this.z), k = [w.getK(((tz * MAP + tx) * 2)), w.getK((tz * MAP + tx) * 2 + 1), w.getK(((tz + 1) * MAP + tx) * 2), w.getK((tz * MAP + tx + 1) * 2 + 1)], id = [(tz * MAP + tx) * 2, (tz * MAP + tx) * 2 + 1, ((tz + 1) * MAP + tx) * 2, (tz * MAP + tx + 1) * 2 + 1]; for (let i = 0; i < 4; i++) if ((k[i] === 3 || k[i] === 8 || k[i] === 7) && R() < .3) { const s = w.getS(id[i]); if (!(s & 1)) this.cmd({ k: 'op', o: 'edge', id: id[i], op: s & 4 ? 'kick' : 'open' }); } break; }
    }
    const dx = this.gx - this.x, dz = this.gz - this.z, d = Math.hypot(dx, dz); if (d > .3 && !(this.me?.dn)) { const s = Math.min(d, sp * dt); [this.x, this.z] = w.move(this.x, this.z, dx / d * s, dz / d * s, PLAYER_R); this.a = angTo(dx, dz); this.send(encodeMove(this.x, this.z, this.a, sp > 3 ? 4 : 0)); }
  }
}
