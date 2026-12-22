// สร้างไฟล์เกมทั้งหมดลง dist/ ด้วย esbuild
import { build, context } from 'esbuild';
import { cpSync, mkdirSync, readdirSync, existsSync, rmSync } from 'node:fs';
import { spawn } from 'node:child_process';

const watch = process.argv.includes('--watch'), testOnly = process.argv.includes('--test');
const common = { bundle: true, format: 'esm', target: 'es2022', logLevel: 'warning', legalComments: 'none' };
const node = { ...common, platform: 'node', external: ['ws'] };
mkdirSync('dist/public', { recursive: true });

if (testOnly) {
  rmSync('dist/test', { recursive: true, force: true });
  await build({ ...node, entryPoints: readdirSync('test').filter(f => f.endsWith('.test.ts')).map(f => 'test/' + f), outdir: 'dist/test', outExtension: { '.js': '.mjs' } });
} else {
  cpSync('public', 'dist/public', { recursive: true });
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
  } else await Promise.all(list.map(o => build(o)));
}
