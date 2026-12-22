// สร้างไฟล์เกมทั้งหมดลง dist/ ด้วย esbuild
import { build, context } from 'esbuild';
import { cpSync, mkdirSync, readdirSync, existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';

const watch = process.argv.includes('--watch'), testOnly = process.argv.includes('--test'), demo = process.argv.includes('--demo');
const common = { bundle: true, format: 'esm', target: 'es2022', logLevel: 'warning', legalComments: 'none' };
const node = { ...common, platform: 'node', external: ['ws'] };
mkdirSync('dist/public', { recursive: true });

if (testOnly) {
  rmSync('dist/test', { recursive: true, force: true });
  await build({ ...node, entryPoints: readdirSync('test').filter(f => f.endsWith('.test.ts')).map(f => 'test/' + f), outdir: 'dist/test', outExtension: { '.js': '.mjs' } });
} else {
  // เริ่มจากโฟลเดอร์ว่าง และไม่เอาแผนที่ผิวนูนของสัตว์ไปด้วย (มีไว้ใช้ใน Blender เกมไม่ได้ใช้)
  if (!watch) rmSync('dist/public', { recursive: true, force: true });
  cpSync('public', 'dist/public', { recursive: true, filter: f => !f.endsWith('_n.webp') });
  mkdirSync('dist/public/fonts', { recursive: true });
  for (const [pkg, wts] of [['ibm-plex-sans-thai', [400, 500, 600, 700]], ['chakra-petch', [600, 700]]])
    for (const w of wts) for (const s of ['thai', 'latin']) {
      const f = `${pkg}-${s}-${w}-normal.woff2`;
      cpSync(`node_modules/@fontsource/${pkg}/files/${f}`, `dist/public/fonts/${f}`);
    }
  const client = { ...common, platform: 'browser', entryPoints: { game: 'src/client/main.ts' }, outdir: 'dist/public', minify: !watch, sourcemap: watch };
  const server = { ...node, entryPoints: { server: 'src/server/node.ts' }, outdir: 'dist' };
  const worker = { ...common, platform: 'neutral', entryPoints: { worker: 'src/server/worker.ts' }, outdir: 'dist', external: ['cloudflare:workers'] };
  const list = [client, server, ...(existsSync('src/server/worker.ts') ? [worker] : [])];
  if (watch) {
    for (const o of list) (await context(o)).watch();
    spawn(process.execPath, ['--watch', 'dist/server.js'], { stdio: 'inherit' });
  } else {
    await Promise.all(list.map(o => build(o)));
    // เลขรุ่นของไฟล์ทั้งหมด ให้เครื่องผู้เล่นรู้ว่าต้องโหลดใหม่เมื่อไร
    const h = createHash('sha256'), P = 'dist/public'; for (const f of readdirSync(P, { recursive: true }).map(String).sort()) if (/\.\w+$/.test(f) && f !== 'sw.js') h.update(f).update(readFileSync(`${P}/${f}`));
    const more = ['models', 'fonts'].flatMap(d => readdirSync(`${P}/${d}`).sort().map(f => `${d}/${f}`)); writeFileSync(`${P}/sw.js`, readFileSync('public/sw.js', 'utf8').replace('__BUILD__', h.digest('hex').slice(0, 10)).replace("'__FILES__'", more.map(f => `'${f}'`).join(', ')));
  }
  // ตัวลองเล่นคนเดียวแบบไม่ต้องมีเซิร์ฟเวอร์: ไฟล์นิ่งทั้งหมดใน dist/demo
  if (demo) {
    rmSync('dist/demo', { recursive: true, force: true });
    cpSync('dist/public', 'dist/demo', { recursive: true, filter: f => !/(sw\.js|\.webmanifest|icon-mask\.png|\.bin)$/.test(f) });
    for (const f of readdirSync('dist/public/models')) if (f.endsWith('.bin')) writeFileSync(`dist/demo/models/${f}.json`, JSON.stringify({ b: readFileSync(`dist/public/models/${f}`).toString('base64') }));
    const about = 'เกมเอาชีวิตรอดจากซอมบี้แบบ 3 มิติ มุมมองเฉียงจากด้านบน ฉากเป็นอำเภอร้างในไทย รุ่นนี้เล่นคนเดียวในเบราว์เซอร์ ผู้เล่นค้นบ้าน เก็บของ ประดิษฐ์ ก่อสร้าง ขับรถ และสู้กับซอมบี้ ควบคุมด้วยนิ้วบนมือถือหรือคีย์บอร์ดกับเมาส์ แนวเดียวกับ Project Zomboid';
    writeFileSync('dist/demo/index.html', readFileSync('public/index.html', 'utf8').replace('</title>', `</title>\n<meta name="claude:search" content="${about}">\n<meta name="demo" content="1">`).replace(/<link rel="manifest"[^>]*>\n/, ''));
  }
}
