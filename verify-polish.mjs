#!/usr/bin/env node
/* verify-polish.mjs — headless verification for the Dec 2026 polish round.
   Serves the repo over local HTTP, loads the page in headless Chromium,
   and checks:
     1. zero console errors; self-test reports ALL PASSED with the true count
     2. "Stack the red cube on the green cube" → red cube at
        (-0.75, 0.33, -0.15) m ± 5 mm
     3. the full Demo sequence finishes: status Ready, nothing held,
        no console errors
     4. the original end-to-end command lands the red cube at
        (0.90, 0.56, 0.30) m
   Run:  node verify-polish.mjs   (needs playwright 1.65.x importable;
   the Chromium build is expected in ~/.cache/ms-playwright) */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

// Playwright (CJS): resolved via NODE_PATH or the npx cache, since ESM
// import does not honour NODE_PATH.
const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); }
catch {
  const home = process.env.HOME || '/home/hatch';
  const npx = fs.readdirSync(path.join(home, '.npm/_npx'))
    .map(d => path.join(home, '.npm/_npx', d, 'node_modules/playwright'))
    .filter(p => fs.existsSync(p))[0];
  ({ chromium } = require(npx));
}

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname));
const PORT = 8123;

const MIME = {
  '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.css': 'text/css', '.png': 'image/png', '.json': 'application/json'
};
const server = http.createServer((req, res) => {
  let p = req.url.split('?')[0];
  if (p === '/') p = '/index.html';
  const file = path.join(ROOT, p);
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
    res.writeHead(404); res.end('not found'); return;
  }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise(r => server.listen(PORT, '127.0.0.1', r));

const consoleErrors = [];
const browser = await chromium.launch();
const page = await browser.newPage();
// Serve Three.js from the local cache (demo-video/) — the sandbox proxy
// rejects Chromium's CONNECT tunnels, so the unpkg CDN is unreachable here.
const CACHED = {
  'three.module.js': path.join(ROOT, 'demo-video/three.module.js'),
  'OrbitControls.js': path.join(ROOT, 'demo-video/OrbitControls.js')
};
await page.route('https://unpkg.com/**', route => {
  const url = route.request().url();
  const hit = Object.keys(CACHED).find(k => url.includes(k));
  if (hit) route.fulfill({ path: CACHED[hit], contentType: 'text/javascript' });
  else route.abort();
});
page.on('console', msg => { if (msg.type() === 'error') consoleErrors.push(msg.text()); });
page.on('pageerror', err => consoleErrors.push(String(err)));

let failures = 0;
const check = (name, cond, detail='') => {
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${detail ? '  (' + detail + ')' : ''}`);
  if (!cond) failures++;
};
const dist = (a, b) => Math.hypot(a.x-b.x, a.y-b.y, a.z-b.z);
const mm = d => (d*1000).toFixed(1);
const idle = () => page.waitForFunction(
  () => window.RoboArm && !window.RoboArm.getState().running
    && window.RoboArm.getState().queueLen === 0
    && window.RoboArm.getState().stepsLeft === 0,
  null, { timeout: 120000 });

try {
  await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.RoboArm && window.RoboArm.selfTest(),
    null, { timeout: 30000 });

  // 1) self-test + console
  const st = await page.evaluate(() => window.RoboArm.selfTest());
  const stLine = await page.evaluate(() =>
    document.querySelector('#selftest').textContent);
  check('self-test ALL PASSED', st.pass);
  check('self-test count = 22', st.log.length === 22, `${st.log.length} checks`);
  check('self-test line reports ALL PASSED', /ALL SELF-TESTS PASSED/.test(stLine));
  check('zero console errors on load', consoleErrors.length === 0,
    `${consoleErrors.length}`);

  // 2) stack command
  await idle();
  await page.evaluate(() => window.RoboArm.reset());
  await page.evaluate(() => window.RoboArm.runCommand('Stack the red cube on the green cube'));
  await idle();
  const pos = await page.evaluate(() => window.RoboArm.getObjectPos('red-cube'));
  const d1 = dist(pos, { x:-0.75, y:0.33, z:-0.15 });
  check('stack: red cube at (-0.75, 0.33, -0.15) m ±5 mm', d1 <= 0.005,
    `pos=(${pos.x.toFixed(3)}, ${pos.y.toFixed(3)}, ${pos.z.toFixed(3)}), err=${mm(d1)} mm`);

  // 3) demo sequence via the button
  await page.click('#demo');
  const disabledDuring = await page.evaluate(
    () => document.getElementById('demo').disabled);
  check('demo button disabled while running', disabledDuring);
  await idle();
  const demoState = await page.evaluate(() => window.RoboArm.getState());
  const status = await page.evaluate(() => document.getElementById('status').textContent);
  check('demo finishes with status Ready', status === 'Ready', `status="${status}"`);
  check('demo ends with nothing held', demoState.held === null, `held=${demoState.held}`);
  const enabledAfter = await page.evaluate(() => !document.getElementById('demo').disabled);
  check('demo button re-enabled after queue empties', enabledAfter);

  // 4) original end-to-end command
  await page.evaluate(() => window.RoboArm.runCommand('Pick up the red cube and place it on the shelf'));
  await idle();
  const pos2 = await page.evaluate(() => window.RoboArm.getObjectPos('red-cube'));
  const d2 = dist(pos2, { x:0.90, y:0.56, z:0.30 });
  check('pick red cube to shelf: (0.90, 0.56, 0.30) m', d2 <= 0.005,
    `pos=(${pos2.x.toFixed(3)}, ${pos2.y.toFixed(3)}, ${pos2.z.toFixed(3)}), err=${mm(d2)} mm`);

  check('zero console errors total', consoleErrors.length === 0,
    consoleErrors.join(' | ') || 'none');
} catch (e) {
  failures++;
  console.error('ERROR', e);
} finally {
  await browser.close();
  server.close();
}
console.log(failures === 0 ? '\nALL VERIFICATION PASSED' : `\n${failures} FAILURE(S)`);
process.exit(failures === 0 ? 0 : 1);
