/** รูปย่อของเครื่องเรือนและสิ่งก่อสร้าง วาดจากโมเดลจริงลงแผ่นเดียว ครั้งแรกที่มีหน้าไหนต้องใช้ */
import * as THREE from 'three';
import { MAP } from '../shared/const';
import { OBJS } from '../shared/defs';
import { liftAs } from '../shared/home';
import { hash01 } from '../shared/rng';
import { BUILDS } from '../shared/recipes';
import { idx, type World } from '../shared/world';
import { Geo, M, mixHex } from './render/geo';
import { roofs, windowWall } from './render/home';
import { Merge } from './render/pack';
import { prop } from './render/props';

const COLS = 12, CELL = 80;
/** ของที่ยกได้กับของที่สร้างได้ ใช้ id ของวัตถุ ส่วนผนัง พื้น หลังคาใช้ id ในหน้าก่อสร้าง */
const IDS = [...new Set([...OBJS.filter((_, t) => liftAs(t)).map(o => o.id), ...BUILDS.map(b => (b.on === 'obj' ? b.out : b.id))])], AT = new Map(IDS.map((id, i) => [id, i])), ROWS = Math.ceil(IDS.length / COLS);
let done = false;

/** ผนัง พื้น และหลังคา ปั้นเฉพาะสำหรับรูปย่อ */
function piece(id: string): Geo {
  const g = new Geo(); g.mat = M.plain; const plank = (n: number, h = .262): void => { for (let i = 0; i < n; i++) g.box(0, .02 + i * .275, 0, 1, h, .07, mixHex(0xc29a62, 0x8a6238, hash01(i * 7 + 3)), { lo: .9 }); };
  if (id === 'wall') { plank(9); for (const x of [-.46, .46]) g.box(x, 0, 0, .1, 2.5, .14, 0x7a5636); }
  else if (id === 'door') { g.box(0, .05, 0, .84, 2, .06, 0xb08a56); for (const y of [.4, 1.55]) g.box(0, y, .05, .8, .13, .05, 0x84683f); for (const x of [-.48, .48]) g.box(x, 0, 0, .1, 2.2, .14, 0x7a5636); g.box(0, 2.1, 0, 1.06, .1, .14, 0x7a5636); g.box(.32, 1, .05, .05, .14, .05, 0x3a3a3a); }
  else if (id === 'fence') { for (const y of [.28, .68]) g.box(0, y, 0, 1.3, .08, .04, 0x84683f); for (let i = 0; i < 5; i++) g.box(-.52 + i * .26, 0, .035, .15, .9 + (i % 2) * .07, .03, mixHex(0xa8885c, 0xc8ab7a, hash01(i))); }
  else if (id === 'window') { g.push().move(-.5, 0, 0); windowWall(g, g, { paint: new Map<number, number>() } as unknown as World, 6, 0, .35, 1); g.pop(); }
  else if (id.startsWith('roof') || id === 'unroof') { const k = id === 'unroof' ? 1 : +id[4], roof = new Uint8Array(MAP * MAP); let n = 0; for (let z = 4; z < 7; z++) for (let x = 4; x < 7; x++) if (id !== 'unroof' || x + z !== 12) { roof[idx(x, z)] = k; n++; } g.add(roofs({ roof, roofs: n } as unknown as World, 0, 0)); }
  else if (id.startsWith('floor') || id === 'unfloor') { const k = id === 'unfloor' ? 0 : +id[5]; g.box(0, -.1, 0, 1.9, .1, 1.9, 0x5a4a34); if (k < 2) for (let i = 0; i < 6; i++) { if (!k && i > 2) continue; g.box(0, 0, -.79 + i * .316, 1.9, .05, .3, mixHex(0xb98a56, 0x8f6540, hash01(i * 5 + 1))); } else for (let i = 0; i < 9; i++) g.box(-.63 + (i % 3) * .63, 0, -.63 + ((i / 3) | 0) * .63, .61, .05, .61, k === 2 ? mixHex(0xa9a59a, 0x8f8b82, hash01(i)) : i % 2 ? 0xe8e2d2 : 0xc9d6d2); }
  else if (id === 'paint') { g.lathe(0, 0, 0, [[.3, 0, .8], [.34, .02], [.36, .62], [.38, .64], [.33, .64], [.32, .58, .7]], 0xb8bec2, 16); g.cyl(0, .5, 0, .325, .05, 0x86b2cc, 16); g.push().move(.16, .42, .1).rotZ(-.5).rotX(.25); g.box(0, .34, 0, .06, .62, .035, 0xc29a62); g.box(0, .2, 0, .2, .16, .05, 0x9aa2a6); g.box(0, 0, 0, .19, .22, .045, 0x86b2cc); g.pop(); }
  return g;
}
function sheet(r: THREE.WebGLRenderer): void {
  const W = COLS * CELL, H = ROWS * CELL, rt = new THREE.WebGLRenderTarget(W, H, { samples: 4, depthBuffer: true }), sc = new THREE.Scene(), cam = new THREE.OrthographicCamera(0, COLS, 0, -ROWS, -10, 10), geos: THREE.BufferGeometry[] = [], v = new THREE.Vector3(), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(.5, -.62, 0, 'XYZ'));
  const mat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: 'attribute vec4 col; varying vec3 vC; varying vec3 vN; void main(){ vC=col.rgb*col.rgb; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }', fragmentShader: 'varying vec3 vC; varying vec3 vN; void main(){ vec3 n=normalize(vN); if(!gl_FrontFacing) n=-n; float d=max(0.,dot(n,normalize(vec3(-.45,.75,.6)))), f=max(0.,dot(n,normalize(vec3(.8,.1,.4)))); vec3 c=(vC*.93+.03)*(.5+1.05*d+.34*f)+.012; gl_FragColor=vec4(pow(min(c*1.18,1.),vec3(.4545)),1.); }' });
  IDS.forEach((id, i) => {
    const o = OBJS.find(k => k.id === id), a = new Merge(); a.add(o ? prop(id, 1) : piece(id)); const g = a.build(); if (!g) return; geos.push(g); g.applyQuaternion(q); g.computeBoundingBox(); g.boundingBox!.getSize(v); const k = .88 / Math.max(v.x, v.y, .01), m = new THREE.Mesh(g, mat); g.boundingBox!.getCenter(v); m.scale.setScalar(k); m.position.set(i % COLS + .5 - v.x * k, -Math.floor(i / COLS) - .5 - v.y * k, -v.z * k); m.frustumCulled = false; sc.add(m);
  });
  const old = r.getRenderTarget(), cc = r.getClearColor(new THREE.Color()), ca = r.getClearAlpha(), sh = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; r.setRenderTarget(rt); r.setClearColor(0, 0); r.clear(true, true, false); r.render(sc, cam); const px = new Uint8Array(W * H * 4); r.readRenderTargetPixels(rt, 0, 0, W, H, px); r.setRenderTarget(old); r.setClearColor(cc, ca); r.shadowMap.autoUpdate = sh; rt.dispose(); mat.dispose(); for (const g of geos) g.dispose();
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d')!, im = x.createImageData(W, H); for (let y = 0; y < H; y++) im.data.set(px.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4); for (let i = 0; i < im.data.length; i += 4) { const a = im.data[i + 3]; if (a && a < 255) for (let j = 0; j < 3; j++) im.data[i + j] = Math.min(255, im.data[i + j] * 255 / a); } x.putImageData(im, 0, 0);
  const st = document.createElement('style'); st.textContent = `.ob{display:inline-block;background-image:url(${c.toDataURL('image/webp', .9)});background-size:${COLS * 100}% ${ROWS * 100}%}`; document.head.append(st);
}
/** รูปของชิ้นนี้ ไม่มีรูป = '' */
export function pic(r: THREE.WebGLRenderer | undefined, id: string): string {
  const i = AT.get(id); if (i === undefined || !r) return ''; if (!done) { done = true; sheet(r); } return `<i class="ob" style="background-position:${(i % COLS) / (COLS - 1) * 100}% ${Math.floor(i / COLS) / Math.max(1, ROWS - 1) * 100}%"></i>`;
}
