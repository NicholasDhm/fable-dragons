// Every head combination, card and boss mechanic does something. usage: node test/powers.mjs
import assert from 'node:assert';
import '../js/config.js'; import '../js/sim.js'; import '../js/powers.js'; import '../js/bosses.js';
const FD = globalThis.FD, idle = { mx: 0, my: 0, ax: 0, ay: 0 };
const mk = (heads, up) => { const s = new FD.Sim({ seed: 5, stage: heads.length === 3 ? 2 : 1, heads }); s.enemies = []; s.obs = []; s.spawnT = 1e9; s.p.up = up || {}; s.p.inv = 1e9; return s; };
const foes = (s, n, d, hp) => { for (let i = 0; i < n; i++) { const a = i * 6.283 / n, e = s.add('spear', s.p.x + Math.cos(a) * d, s.p.y + Math.sin(a) * d); e.hp = e.maxHp = hp || 1e6; } return s.enemies; };
const run = (s, t, q) => { const ev = {}; for (let i = 0; i < t * 60; i++) { if (s.pending) s.pending = null; s.step(Object.assign({}, idle, { ax: s.p.x + 200, ay: s.p.y }, q ? q(i) : {}), 1 / 60); for (const e of s.ev) ev[e.t + (e.kind ? ':' + e.kind : '')] = (ev[e.t + (e.kind ? ':' + e.kind : '')] || 0) + 1; s.ev.length = 0; } return ev; };
const lost = (s) => s.enemies.reduce((a, e) => a + e.maxHp - e.hp, 0);
const passive = Object.keys(FD.FORMS).filter((k) => !['fire,fire', 'bolt,fire', 'bolt,bolt,ice', 'fire,ice,ice'].includes(k));
for (const k of passive) { const s = mk(k.split(',')); foes(s, 8, 130); run(s, 5, () => ({ mx: Math.sin(s.t * 3), my: 0 })); assert(lost(s) > 20, k + ' hurts on its own'); }
for (const k of ['fire,fire', 'fire,ice,ice']) { const s = mk(k.split(',')); foes(s, 8, 120); run(s, 3, (i) => ({ dash: i === 5 })); assert(s.enemies.some((e) => e.burn > 0 || e.chill > 0) || lost(s) > 200, k + ' dash'); }
{ const s = mk(['bolt', 'bolt', 'ice']); foes(s, 5, 200); run(s, 2); assert(s.shield); const hp = s.p.hp; s.p.inv = 0; s.damage(30); assert.equal(s.p.hp, hp, 'shield swallows the hit'); assert(lost(s) > 50 && !s.shield); }
{ const s = mk(['bolt', 'fire']), e = foes(s, 2, 40); e[0].burn = 3; e[1].x = e[0].x + 50; e[1].y = e[0].y; s.kill(e[0]); assert(e[1].hp < e[1].maxHp, 'burning death pops'); }
const card = (id, heads, q, setup, d) => { const s = mk(heads || ['bolt', 'bolt', 'ice'], { [id]: 2 }); s.ft = 1e9; foes(s, 8, d || 90); if (setup) setup(s); const ev = run(s, 2.5, q); return { s, ev }; };
assert(card('tail').ev.tail); assert(card('hunger').ev.bite); { const { s } = card('brood', null, null, null, 300); assert(s.p.pets.length === 2 && lost(s) > 20, 'brood'); }
assert(card('wake', null, (i) => ({ dash: i === 3 })).s.enemies.some((e) => e.hp < e.maxHp)); assert(card('bombs', null, (i) => ({ fly: i === 1 })).ev['strike:scale']);
{ const { s } = card('roar'); s.shield = false; s.p.inv = 0; s.damage(5); assert(s.ev.some((e) => e.t === 'roarwave')); }
{ const { s } = card('mirror', null, (i) => ({ dash: i === 2 }), (s) => { s.enemies = []; for (let i = 0; i < 5; i++) s.shoot(s.p.x + 60 + i * 25, s.p.y, Math.PI, 60, {}); }); assert(s.shots.length < 5, 'mirror'); }
{ const { ev } = card('devour', null, (i) => ({ dash: i === 2 }), (s) => s.enemies.forEach((e) => { e.hp = 5e4; })); assert(ev.devour, 'devour'); }
{ const s = mk(['ice', 'ice'], { shatter: 1 }), e = foes(s, 1, 60)[0]; e.freeze = 1; s.kill(e); assert(s.breath.length >= 6, 'shatter'); }
for (let i = 0; i < 60; i++) { const s = mk(['fire', 'ice', 'bolt']); s.rng(); const o = s.offer().choices; assert(new Set(o).size === 3 && o.filter((k) => FD.UPS[k].fx).length >= 2); }

const boss = (n) => { const s = mk(['bolt', 'bolt', 'ice']); s.ft = 1e9; s.shield = false; s.spawnBoss(n); run(s, 2); return { s, b: s.boss }; };
{ const { s, b } = boss(0); assert(s.arena, 'ice arena'); run(s, 6); assert(s.obs.some((o) => o.kind === 'ice'), 'pillars'); s.obs = [{ x: b.x + 220, y: b.y, r: 34, kind: 'ice', b: 'ice', v: 0 }]; s.arena.x = b.x; s.arena.y = b.y; Object.assign(b, { mode: 'charge', ph: 1, mt: 0.6, lock: 0, stun: 0, freeze: 0 }); run(s, 0.5); assert(b.stun > 0, 'charging a pillar stuns her'); s.p.x = 1; run(s, 0.1); assert(Math.hypot(s.p.x - s.arena.x, s.p.y - s.arena.y) <= s.arena.r, 'arena holds you'); s.hurt(b, 1e9); assert(!s.arena && !s.obs.length, 'arena melts'); }
{ const { s, b } = boss(1); b.hp = b.maxHp / 2; Object.assign(b, { mode: 'inhale', ph: 0, mt: 0.1, stun: 0 }); s.p.x = b.x > 2600 ? b.x - 900 : b.x + 900; const h = b.hp, ev = run(s, 2.4); assert(ev.devour && b.hp > h, 'eats to heal'); Object.assign(b, { mode: 'inhale', ph: 1, mt: 2, took: 0, stun: 0, guard: 0 }); s.hurt(b, b.maxHp * 0.1); run(s, 0.05); assert(b.stun > 0, 'damage interrupts'); }
{ const { s, b } = boss(2); s.hurt(b, b.maxHp * 0.9); assert.equal(b.heads.length, 2); assert(b.hp > b.maxHp * 0.6, 'no phase is skipped'); assert(s.enemies.some((e) => e.type === 'skull')); run(s, 2); b.guard = 0; s.hurt(b, b.maxHp * 0.9); assert.equal(b.heads.length, 1); run(s, 2); b.guard = 0; Object.assign(b, { mode: 'eclipse', mt: 0 }); run(s, 0.1); assert(s.dark > 0); b.guard = 0; s.hurt(b, 1e9); assert.equal(s.over, 'win'); }
console.log('powers ok');
