/** แท็บภารกิจ: เรื่องราวของดงร้าง คนที่ขอความช่วยเหลือ ของที่ฝากหา คนที่ฐาน จดหมายที่เจอ และหน้าอ่านจดหมาย */
import { DIR_N, angTo } from '../../shared/const';
import { T, def } from '../../shared/items';
import { DK, DOCS, MK, NPC0, PAGES, PROOF, PS, WHO, have, pages, proofs, type FolkS } from '../../shared/story';
import { item, ui } from '../icons';
import type { App } from '../main';
import type { Sim } from '../world';
import { clock, esc } from './dom';
import { gangBlock } from './gang';
import { goalList, pinList, topGoal } from './goals';
import { turfList } from './turf';

/** ไอคอนตามชนิดเอกสาร */
const KI: Record<number, string> = { [DK.letter]: 'letter', [DK.diary]: 'book', [DK.memo]: 'paper', [DK.notice]: 'notice' };
/** ระยะและทิศจากตัวเรา */
export const way = (s: Sim, x: number, z: number): string => { const dx = x - s.x, dz = z - s.z, d = Math.hypot(dx, dz); return d < 6 ? 'อยู่ตรงนี้' : `${Math.round(d)} ม. ทิศ${DIR_N[Math.round(angTo(dx, dz) / (Math.PI / 4) + 8) % 8]}`; };
const pin = (x: number, z: number, t = 'ดูในแผนที่'): string => `<button class="mini" data-m="${x.toFixed(1)},${z.toFixed(1)}">${ui('map')}${t}</button>`;
const hrs = (h: number): string => (h >= 1 ? `${Math.floor(h)} ชม.` : `${Math.max(0, Math.floor(h * 60))} นาที`);
/** ที่อยู่ล่าสุดของคนในเรื่อง */
const spot = (s: Sim, f: FolkS): [number, number] | null => { const r = s.pls.get(NPC0 + f.w); return r ? [r.x, r.z] : f.x !== undefined ? [f.x, f.z!] : null; };

/** แถวเอกสารที่ยังไม่ได้อ่านแต่รู้ที่อยู่แล้ว และกล่องที่ซ่อนไว้ */
function trail(s: Sim, ok: (kind: number, i: number) => boolean): string {
  return s.story.marks.filter(m => ok(m[0], m[3])).map(([k, x, z, i]) => { const D = DOCS[i], box = k === MK.box; return `<button class="dc go${box ? ' bx' : ''}" data-m="${x},${z}">${ui(box ? 'box' : KI[D.k])}<span><b>${esc(box ? D.box!.n : D.hint)}</b><small>${box ? 'ของที่ซ่อนไว้' : 'มีจดหมายอีกฉบับ'} · ${way(s, x, z)}</small></span>${ui('map')}</button>`; }).join('');
}

export function questList(app: App, seen: ReadonlySet<number>): string {
  const s = app.sim, S = s.story, C = s.tale, now = C.findIndex(c => !c.done), by = (st: number): FolkS[] => S.ppl.filter(p => p.s === st), L: string[] = [], call = S.call, fl = s.flag;
  if (call) { const W = WHO[call.w]; L.push(`<div class="sos"><h4>${ui('radio')}${W.n}ขอความช่วยเหลือ</h4><p>“${esc(W.call)}”</p><ul><li><span>อยู่ที่</span><b>${esc(call.n)}</b></li><li><span>ระยะทาง</span><b>${way(s, call.x, call.z)}</b></li><li><span>ติดต่อได้อีก</span><b>${hrs(call.end - s.hour)}</b></li></ul>${pin(call.x, call.z)}</div>`); }
  for (const f of by(PS.follow)) { const W = WHO[f.w], me = f.l === s.id; L.push(`<div class="sos fol"><h4>${ui('folk')}${W.n}เดินตาม${me ? 'คุณ' : esc(s.pubs.get(f.l ?? 0)?.name ?? 'เพื่อน')}อยู่</h4><p>${fl ? `พาไปที่ธงฐาน ${way(s, fl.x, fl.z)}` : 'ยังไม่มีธงฐาน เปิดกระเป๋าแล้วกด ก่อสร้าง เลือก ธงฐาน'}</p>${fl ? pin(fl.x, fl.z) : ''}</div>`); }
  for (const f of by(PS.stay)) { const p = spot(s, f); L.push(`<div class="sos fol"><h4>${ui('folk')}${WHO[f.w].n}รออยู่คนเดียว</h4><p>กลับไปรับ${p ? ` ${way(s, p[0], p[1])}` : ''} แล้วพาไปที่ธงฐาน</p>${p ? pin(p[0], p[1]) : ''}</div>`); }
  const gb = gangBlock(s, way), G = s.gang, hurry = !!(G.raid || G.deal || G.loot.length); if (gb && hurry) L.push(gb);
  const tale = s.opt.story, docsOn = tale || S.docs.length > 0; const ours = `<h4>เป้าหมายของเรา</h4>${goalList(s, 3)}`, top = tale && !!topGoal(s); if (!tale) L.push(goalList(s)); else if (top) L.push(ours);
  if (tale) L.push(`<h4>เรื่องราว</h4><ol class="chap">${C.map((c, i) => `<li class="${c.done ? 'done' : i === now ? 'now' : ''}"><i>${c.done ? ui('check') : i + 1}</i><p><b>${c.n}</b>${c.done ? '' : `<span>${esc(c.d)}</span>`}</p>${c.k && !c.done ? `<em>${c.k[0]}/${c.k[1]}</em>` : ''}</li>`).join('')}</ol>`);
  if (gb && !hurry) L.push(gb);
  L.push(turfList(s, way));
  const home = by(PS.home), ask = home.filter(f => f.q !== undefined && WHO[f.w].want[f.q]);
  if (ask.length) L.push(`<h4>ของที่ฝากหา</h4>${ask.map(f => { const W = WHO[f.w], q = W.want[f.q!], n = have(s.inv, q.i), d = def(T(q.i)); return `<div class="ask${n >= q.n ? ' ok' : ''}">${item(T(q.i))}<p><b>${esc(d.n)} <em>${Math.min(n, q.n)}/${q.n}</em></b><span>${W.n}: “${esc(q.ask)}”</span></p></div>`; }).join('')}`);
  if (home.length) L.push(`<h4>คนที่ฐาน ${home.length} คน</h4><ul class="ppl">${home.map(f => `<li><b>${WHO[f.w].n}</b><span>${esc(WHO[f.w].job)}</span>${f.h ? '<em>หิวอยู่ ใส่ของกินในลังของฐาน</em>' : ''}</li>`).join('')}</ul>`);
  const lost = by(PS.dead); if (lost.length) L.push(`<p class="tip">จากไปแล้ว: ${lost.map(f => WHO[f.w].n).join(' ')}</p>`);
  const ev = proofs(S), pg = pages(S), D = [...S.docs].reverse().filter(d => DOCS[d[0]]), next = trail(s, () => true);
  const docs = D.map(([i]) => { const d = DOCS[i]; return `<button class="dc${seen.has(i) ? '' : ' new'}" data-read="${i}">${ui(KI[d.k])}<span><b>${esc(d.t)}</b><small>${esc(d.by)} · ${d.d}</small></span>${d.ev ? '<em>หลักฐาน</em>' : d.f ? '<em class="fx">สูตรยา</em>' : ''}</button>`; }).join('');
  if (tale && !top) L.push(ours);
  const pins = `<h4>หมุดของทีม ${s.board.p.length || ''}</h4>${pinList(s, way, app.hud.nav)}`, letters = `<header><b>จดหมาย ${D.length}/${DOCS.length}</b><span>หลักฐาน ${ev}/${PROOF} · สูตรยา ${pg}/${PAGES}</span></header>`;
  if (!tale) return `<div class="cols qs"><section class="scroll"><header><b>เป้าหมาย</b><span>วันที่ ${s.day} · ${clock(s.hour)}</span></header>${L.join('')}</section><section class="scroll dcs">${pins}${docsOn ? `<h4>จดหมายที่เก็บไว้</h4>${docs}` : ''}</section></div>`;
  return `<div class="cols qs"><section class="scroll"><header><b>ภารกิจ</b><span>วันที่ ${s.day} · ${clock(s.hour)}</span></header>${L.join('')}${pins}</section><section class="scroll dcs">${letters}${next ? `<h4>รู้ที่อยู่แล้ว</h4>${next}` : ''}${docs ? `${next ? '<h4>ที่เจอแล้ว</h4>' : ''}${docs}` : '<p class="none">ยังไม่เจอจดหมาย ลองเดินดูในบ้านแต่ละหลัง จะเห็นประกายจาง ๆ บนพื้น</p>'}</section></div>`;
}

export function paper(app: App, i: number): string {
  const s = app.sim, S = s.story, D = DOCS[i], f = S.docs.find(d => d[0] === i), tag = D.ev ? `<span class="tg">${ui('check')}หลักฐาน ${proofs(S)}/${PROOF}</span>` : D.f ? `<span class="tg">${ui('body')}สูตรยา ${pages(S)}/${PAGES}</span>` : '';
  const more = trail(s, (k, j) => (k === MK.box ? j === i : !!D.to?.includes(DOCS[j].id))) + (D.radio && s.q.at && !s.q.eta ? `<p class="tip">รู้ที่อยู่ชิ้นส่วนวิทยุแล้ว ดูจุดสีเหลืองในแผนที่</p>` : '');
  return `<header class="hd rd"><button class="mini" data-list>${ui('back')}ทั้งหมด</button>${tag}</header><div class="scroll read"><article class="paper k${D.k}"><time>${D.d}</time><h3>${esc(D.t)}</h3>${D.x.split('\n').map(p => `<p>${esc(p)}</p>`).join('')}<footer>${esc(D.by)}</footer></article>${more ? `<h4>ตามต่อได้ที่</h4>${more}` : ''}${f ? `<p class="tip">${esc(f[2])} เจอเมื่อวันที่ ${Math.floor(f[1] / 24) + 1} เวลา ${clock(f[1])}</p>` : ''}</div>`;
}
