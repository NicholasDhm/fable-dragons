// Real-browser check: menu, input, evolution, cards, bosses, end screen. Fails on any page error.
// usage: PW=/path/to/node_modules/playwright-core node test/browser.mjs [outdir for screenshots]
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert';
import fs from 'node:fs';
const { chromium } = createRequire(import.meta.url)(process.env.PW || 'playwright-core');
const out = process.argv[2]; if (out) fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const p = await b.newPage({ viewport: { width: 1440, height: 810 } });
const errs = []; p.on('pageerror', (e) => errs.push(e.stack)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
const shot = async (n) => { if (out) await p.screenshot({ path: `${out}/${n}.png` }); }, S = (f) => p.evaluate(f), wait = (t) => p.waitForTimeout(t);
await p.goto('file://' + fileURLToPath(new URL('../index.html', import.meta.url))); await wait(700); await shot('1-menu');
await p.click('.egg[data-el=fire]'); await p.click('#play'); await wait(500);
const x0 = await S(() => FD.debug.sim.p.x); await p.keyboard.down('d'); await wait(700); await p.keyboard.up('d');
assert(await S(() => FD.debug.sim.p.x) > x0 + 40, 'WASD moves');
await p.mouse.move(1000, 400); await S(() => { const s = FD.debug.sim, q = s.p; s.p.inv = 99; for (let i = 0; i < 6; i++) s.add(['wolf', 'spear', 'archer', 'mage', 'knight', 'sheep'][i], q.x + 170 + i * 25, q.y - 90 + i * 32); });
await p.mouse.down(); await wait(350); assert(await S(() => FD.debug.sim.breath.length) > 0, 'breath fires'); await shot('2-hatchling'); await p.mouse.up();
await S(() => { const s = FD.debug.sim; s.p.ess.bolt = 99; s.p.level = 3; s.p.xp = 0; s.gain({ el: 'bolt', xp: 60 }); }); await wait(1100); await shot('3-evolving');
await p.waitForSelector('#cards:not([hidden])', { timeout: 9000 }); await wait(500); await shot('4-cards'); await p.keyboard.press('1'); await wait(100);
assert.deepEqual(await S(() => FD.debug.sim.p.heads), ['fire', 'bolt'], 'eaten essence becomes the new head');
for (let n = 0; n < 3; n++) {
  await S(() => FD.debug.menu()); await S(`FD.debug.start(${n + 1})`); await wait(300);
  await S(`(() => { const s = FD.debug.sim, p = s.p; p.inv = 999; ['wolf','spear','archer','knight','mage','hunter','ballista','spear','wolf','knight'].forEach((t, i) => s.add(t, p.x + 230 + (i % 5) * 60, p.y - 190 + i * 40)); })()`);
  await p.mouse.move(1050, 400); await p.mouse.down(); await wait(500); await shot(`5-stage${n + 1}`); await p.mouse.up();
  await S(() => { FD.debug.sim.p.charge = 100; }); await p.keyboard.press('q'); await wait(700); assert(await S(() => FD.debug.sim.p.beam) > 0, 'judgement'); await shot(`6-judge${n + 1}`); await wait(2300);
  await p.keyboard.press('Shift'); await wait(600); assert(await S(() => FD.debug.sim.p.fly), 'flight'); await shot(`7-fly${n + 1}`);
  await S(`FD.debug.sim.gate = true; FD.debug.sim.spawnBoss(${n})`); await wait(2600); await S(() => { const q = FD.debug.sim.boss; q.mode = 'breath'; q.ph = 1; q.mt = 2; }); await wait(500); await shot(`8-boss${n + 1}`);
  await S(() => { FD.debug.sim.boss.freeze = 0; FD.debug.sim.kill(FD.debug.sim.boss); });
  if (n < 2) { await p.waitForSelector('#cards:not([hidden])', { timeout: 9000 }); await wait(500); await p.keyboard.press('2'); }
}
await p.waitForSelector('#end:not([hidden])', { timeout: 9000 }); await shot('9-end');
const ms = await S(async () => { FD.debug.start(3); const s = FD.debug.sim; s.p.inv = 1e9; for (let i = 0; i < 60; i++) s.add('knight', s.p.x + 300 + i * 5, s.p.y + i * 8 - 200); FD.debug.m.l = true; const c = document.createElement('canvas'); let n = 0; const t = performance.now(); while (performance.now() - t < 3000) { FD.debug.m.l = true; await new Promise(requestAnimationFrame); n++; } return 3000 / n; });
console.log('frame ms under load (headless, software canvas):', ms.toFixed(1));
await b.close(); console.log(errs.length ? errs.join('\n') : 'browser ok'); process.exit(errs.length ? 1 : 0);
