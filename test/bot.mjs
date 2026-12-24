// Plays full runs headless. usage: node test/bot.mjs [runs]
import '../js/config.js';
import '../js/sim.js';
import '../js/powers.js';
import '../js/bosses.js';
const FD = globalThis.FD, runs = +process.argv[2] || 6, from = +process.argv[3] || 1;
let bad = 0;
for (let seed = from; seed < from + runs; seed++) {
  const s = new FD.Sim({ seed, el: FD.ELS[seed % 3] }), p = s.p, marks = []; let stage = 0, maxE = 0, rx = 0, st = 0;
  while (!s.over && s.t < 2400) {
    if (s.pending) { s.choose(Math.floor(s.rng() * 3)); s.ev.length = 0; continue; }
    let n = null, nd = 1e9; for (const e of s.enemies) { if (e.still) continue; const d = Math.hypot(e.x - p.x, e.y - p.y) - (e.boss ? 200 : 0); if (d < nd) { nd = d; n = e; } }
    let mx = 0, my = 0;
    const o = s.orbs.reduce((a, b) => (!a || Math.hypot(b.x - p.x, b.y - p.y) < Math.hypot(a.x - p.x, a.y - p.y) ? b : a), null);
    if (n) { const dx = n.x - p.x, dy = n.y - p.y, d = Math.hypot(dx, dy) || 1, w = 190 + p.r * 2 + (n.boss ? 120 : 0), k = d < w ? -1 : 0.7; mx = dx / d * k - dy / d * 0.7; my = dy / d * k + dx / d * 0.7; }
    if (o && nd > 120) { const d = Math.hypot(o.x - p.x, o.y - p.y) || 1; mx = (o.x - p.x) / d; my = (o.y - p.y) / d; }
    const danger = nd < 70 + p.r || s.shots.some((q) => Math.hypot(q.x - p.x, q.y - p.y) < 90 + p.r);
    s.step({ mx, my, ax: n ? n.x : p.x + 1, ay: n ? n.y : p.y, fire: nd < 420, dash: danger, fly: false, special: nd < 500 }, 1 / 60);
    for (const e of s.ev) { if (e.t === 'react') rx++; if (e.t === 'stun') st++; } s.ev.length = 0;
    if (![p.x, p.y, p.hp, p.xp].every(Number.isFinite)) { console.log('NaN state'); bad++; break; }
    maxE = Math.max(maxE, s.enemies.length + s.shots.length);
    if (p.stage !== stage) { stage = p.stage; marks.push(`${FD.STAGES[stage].name}@${Math.round(s.t)}s`); }
  }
  console.log(`seed ${seed}: ${s.over} t=${Math.round(s.t)}s L${p.level} ${p.heads} kills=${s.kills} reactions=${rx} stuns=${st} peak=${maxE} | ${marks.join(' ')}`);
}
process.exit(bad ? 1 : 0);
