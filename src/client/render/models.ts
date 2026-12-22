/** โหลดสิ่งมีชีวิตที่ปั้นจาก Blender (public/models) และจัดผิวทุกแผ่นลง texture array เดียว */
import * as THREE from 'three';

export interface Bone { n: string; p: number; o: [number, number, number] }
export interface Part { n: string; lod: [number, number][] }
export interface Clip { n: string; o: number; f: number; fps: number; loop: number; spd: number }
interface Head { name: string; verts: number; indices: number; min: number[]; max: number[]; bones: Bone[]; parts: Part[]; clips?: Clip[] }
/** ตำแหน่งจุดเก็บเป็น int16 ครอบ ±4 เมตร (ละเอียด 0.12 มม.) */
export const RANGE = 4;
export const asset = (p: string): string => new URL(p, document.baseURI).href;

export class Model {
  readonly attrs: Record<string, THREE.BufferAttribute> = {}; index!: THREE.BufferAttribute; parts = new Map<string, Part>(); clips = new Map<string, Clip>(); anim?: Int16Array; bones: Bone[]; tall: number;
  constructor(readonly h: Head, bin: ArrayBuffer, anim?: ArrayBuffer) {
    const V = h.verts, q = new Uint16Array(bin, 0, V * 4), p = new Int16Array(V * 4); let o = V * 8;
    for (let i = 0; i < V; i++) for (let k = 0; k < 3; k++) p[i * 4 + k] = Math.round((h.min[k] + q[i * 4 + k] / 65535 * (h.max[k] - h.min[k])) / RANGE * 32767);
    const A = (n: string, a: THREE.TypedArray, s: number, norm: boolean): void => { this.attrs[n] = new THREE.BufferAttribute(a, s, norm); };
    A('position', p, 4, true); A('normal', new Int8Array(bin, o, V * 4), 4, true); o += V * 4; A('uv', new Uint16Array(bin, o, V * 2), 2, true); o += V * 4; A('bone', new Uint8Array(bin, o, V * 4), 4, false); o += V * 4;
    this.index = new THREE.BufferAttribute(new Uint16Array(bin, o, h.indices), 1); for (const t of h.parts) this.parts.set(t.n, t); for (const c of h.clips ?? []) this.clips.set(c.n, c); if (anim) this.anim = new Int16Array(anim); this.bones = h.bones; this.tall = h.max[1];
  }
}
const get = async (u: string): Promise<Response> => { const r = await fetch(asset(u)); if (!r.ok) throw new Error(`โหลด ${u} ไม่ได้ (${r.status})`); return r; };
/** ตัวลองเล่นฝากไว้ในที่ที่ไม่ส่งไฟล์ .bin ให้คนที่เปิดจากลิงก์สาธารณะ จึงห่อเป็นข้อความแทน */
const packed = typeof document !== 'undefined' && !!document.querySelector('meta[name=demo]');
const bin = async (u: string): Promise<ArrayBuffer> => { if (!packed) return (await get(u)).arrayBuffer(); const s = atob(((await (await get(u + '.json')).json()) as { b: string }).b), a = new Uint8Array(s.length); for (let i = 0; i < a.length; i++) a[i] = s.charCodeAt(i); return a.buffer; };
export async function loadModel(name: string): Promise<Model> {
  const [h, b] = await Promise.all([get(`models/${name}.json`).then(r => r.json() as Promise<Head>), bin(`models/${name}.bin`)]);
  return new Model(h, b, h.clips?.length ? await bin(`models/${name}_a.bin`) : undefined);
}

/** พักให้เบราว์เซอร์วาดเฟรมก่อนทำต่อ */
const breathe = (): Promise<void> => new Promise(r => setTimeout(r, 14));
/** ผิวทุกแผ่นขนาดเท่ากัน ช่อง A = สัดส่วนที่ย้อมสีได้ */
export class Atlas {
  tex: THREE.DataArrayTexture; private cv: HTMLCanvasElement; private cx: CanvasRenderingContext2D; private busy: Promise<void> = Promise.resolve(); /** จำนวนแถวที่แปลงต่อครั้ง */ private rows: number;
  constructor(readonly size: number, readonly layers: number, aniso = 2) {
    const d = new Uint8Array(size * size * 4 * layers).fill(150); this.tex = new THREE.DataArrayTexture(d, size, size, layers); const t = this.tex; t.format = THREE.RGBAFormat; t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = aniso; t.needsUpdate = true;
    this.rows = size >> 3; this.cv = document.createElement('canvas'); this.cv.width = size * 2; this.cv.height = this.rows; this.cx = this.cv.getContext('2d', { willReadFrequently: true })!;
  }
  /** ภาพคู่: ซ้าย = สี ขวา = สัดส่วนย้อมสี; ภาพเดี่ยว = สีล้วน; soft = แบ่งทำทีละแถบ ใช้ตอนกำลังเล่นอยู่ */
  async load(layer: number, url: string, pair = true, soft = false): Promise<void> {
    const im = new Image(); im.decoding = 'async'; im.crossOrigin = 'anonymous'; im.src = asset(url); await im.decode(); const job = this.busy.then(async () => {
      const { size: n, cx, rows: h } = this, D = this.tex.image.data as Uint8Array, o = layer * n * n * 4, sh = im.naturalHeight / n; cx.globalCompositeOperation = 'copy'; cx.imageSmoothingQuality = 'high';
      for (let y0 = 0; y0 < n; y0 += h) {
        cx.drawImage(im, 0, y0 * sh, im.naturalWidth, h * sh, 0, 0, pair ? n * 2 : n, h); const a = cx.getImageData(0, 0, n, h).data, b = pair ? cx.getImageData(n, 0, n, h).data : null;
        // ภาพจาก Blender แถวล่างสุดคือ v=0 ส่วน canvas แถวบนสุดมาก่อน จึงกลับหัว
        for (let y = 0; y < h; y++) { const s = y * n * 4; let q = o + (n - 1 - y0 - y) * n * 4; for (let x = 0; x < n * 4; x += 4, q += 4) { D[q] = a[s + x]; D[q + 1] = a[s + x + 1]; D[q + 2] = a[s + x + 2]; D[q + 3] = b ? b[s + x] : 0; } } if (soft) await breathe();
      }
      this.tex.addLayerUpdate(layer); this.tex.needsUpdate = true; if (soft) await breathe();
    }); this.busy = job.catch(() => {}); return job;
  }
}

/** รายชื่อผิวของคนและซอมบี้ เรียงตามชั้นที่ Blender ฝังไว้ในโมเดล */
export const SKINS_L = ['m_skin', 'm_skinz', 'm_cloth', 'm_acc', 'f_skin', 'f_skinz', 'f_cloth', 'f_acc', 'brute', 'screamer', 'crawler', 'krasue', 'pret'];

/** โมเดลสัตว์: จำนวนสีขน */
export const BEASTS: Record<string, number> = { dog: 4, cat: 4, hen: 2, rooster: 2, duck: 2, buffalo: 2, bird: 2 };
export interface Art { people: Atlas; beasts: Atlas; models: Map<string, Model>; /** ชั้นแรกของสัตว์แต่ละชนิด */ layer: Map<string, number>; /** แจ้งเมื่อโมเดลที่โหลดตามหลังพร้อมใช้ */ onModel?: (n: string, m: Model) => void; /** โหลดส่วนที่เหลือ (ซอมบี้พิเศษ ผี สัตว์) */ rest: () => Promise<void> }
/** โหลดของจำเป็นก่อน (คน) ส่วนที่เหลือเรียก rest() ตอนเริ่มเล่นแล้ว */
export async function loadArt(size: number, aniso: number, step: (done: number, all: number) => void, only?: string[]): Promise<Art> {
  const people = new Atlas(size, SKINS_L.length, aniso), nb = Object.values(BEASTS).reduce((a, b) => a + b, 0), beasts = new Atlas(Math.max(256, size >> 1), nb, aniso), models = new Map<string, Model>(), layer = new Map<string, number>(); let d = 0, all = 0, l = 0;
  const go = <T>(p: Promise<T>): Promise<T> => { all++; return p.then(v => { step(++d, all); return v; }); }, jobs: Promise<unknown>[] = [], want = (n: string): boolean => !only || only.includes(n);
  for (const [n, a] of [['man', 0], ['woman', 4]] as [string, number][]) if (want(n)) { jobs.push(go(loadModel(n).then(m => models.set(n, m)))); for (let i = a; i < a + 4; i++) jobs.push(go(people.load(i, `models/${SKINS_L[i]}.webp`))); }
  for (const n in BEASTS) { layer.set(n, l); l += BEASTS[n]; }
  const art: Art = { people, beasts, models, layer, rest: async () => {
    // ทีละตัว เพื่อไม่ให้มือถือกระตุกตอนกำลังเล่น ตัวไหนโหลดไม่ได้ก็ข้าม เกมยังเล่นต่อได้
    const one = async (n: string, tex: () => Promise<unknown>[]): Promise<void> => { if (!want(n) || models.has(n)) return; try { const [m] = await Promise.all([loadModel(n), ...tex()]); models.set(n, m as Model); art.onModel?.(n, m as Model); } catch (e) { console.warn('ข้ามโมเดล', n, e); } };
    for (let i = 8; i < SKINS_L.length; i++) await one(SKINS_L[i], () => [people.load(i, `models/${SKINS_L[i]}.webp`, true, true)]);
    for (const n in BEASTS) await one(n, () => Array.from({ length: BEASTS[n] }, (_, i) => beasts.load(layer.get(n)! + i, `models/${n}_c${i}.webp`, false, true)));
  } };
  await Promise.all(jobs); return art;
}
