(function () {
  const FD = globalThis.FD, TAU = Math.PI * 2, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const S = FD.Sim.prototype;
  // one power per head combination; two heads give the small version, three the full one
  FD.FORMS = {
    'bolt,bolt': ['Faísca Errante', 'Um raio cai sozinho no inimigo mais próximo', (s, dt, k) => s.every(dt, 2, () => s.near(1, 420).forEach((e) => s.strike(e.x, e.y, 55, 26, 'bolt', 'sky', 0.25)))],
    'fire,fire': ['Rastro de Forja', 'Seu bote deixa o chão em chamas', null],
    'ice,ice': ['Sopro do Inverno', 'Quem chega perto congela aos poucos', (s, dt) => s.aura(dt, 135, 1.5, 'ice', 14)],
    'bolt,fire': ['Combustão', 'Inimigos em chamas explodem ao morrer', null],
    'fire,ice': ['Fonte Termal', 'Um gêiser irrompe sob os inimigos', (s, dt) => s.every(dt, 2.6, () => s.near(1, 420).forEach((e) => s.strike(e.x, e.y, 70, 30, 'fire', 'geyser', 0.45)))],
    'bolt,ice': ['Cristal Guardião', 'Um cristal gira ao seu redor e quebra projéteis', null],
    'bolt,bolt,bolt': ['Olho da Tempestade', 'Raios caem sem parar nos inimigos em volta', (s, dt, k) => s.every(dt, 0.85 / k, () => s.near(3, 620).forEach((e) => s.strike(e.x, e.y, 75, 30, 'bolt', 'sky', 0.22)))],
    'fire,fire,fire': ['Coroa Solar', 'Uma aura queima tudo em volta, e quem morre em chamas explode', (s, dt, k) => s.aura(dt, 215 * k, 7, 'fire', 20)],
    'ice,ice,ice': ['Era do Gelo', 'O chão congela por onde você passa, e congelados viram estilhaços', (s) => { const p = s.p, l = s.trail; if (!l || Math.hypot(p.x - l.x, p.y - l.y) > 52) { s.trail = { x: p.x, y: p.y }; s.patch(p.x, p.y, 78, 4.5, 'ice', 6); } }],
    'bolt,bolt,fire': ['Sol em Miniatura', 'Você lança esferas de plasma que eletrocutam quem está perto', (s, dt, k) => s.every(dt, 2.1 / k, () => { if (!s.near(1, 700).length) return false; const p = s.p; s.balls.push({ x: p.x, y: p.y, vx: Math.cos(p.aim) * 150, vy: Math.sin(p.aim) * 150, life: 3.2, tick: 0, t: 0 }); s.e('orb', { x: p.x, y: p.y }); })],
    'bolt,fire,fire': ['Chuva de Meteoros', 'Meteoros caem na sua mira e incendeiam o chão', (s, dt, k) => s.every(dt, 1.15 / k, () => { const p = s.p, q = s.near(1, 760)[0]; if (!q) return false; const d = Math.min(620, Math.hypot(p.tx - p.x, p.ty - p.y)), a = p.firing ? p.aim : Math.atan2(q.y - p.y, q.x - p.x), r = p.firing ? d : Math.hypot(q.x - p.x, q.y - p.y); s.strike(p.x + Math.cos(a) * r + s.r(-60, 60), p.y + Math.sin(a) * r + s.r(-60, 60), 105, 58, 'fire', 'meteor', 0.7); })],
    'bolt,bolt,ice': ['Escudo Boreal', 'Uma aurora absorve o golpe e responde com raios', (s, dt, k) => { if (!s.shield) { s.ft -= dt; if (s.ft <= 0) { s.shield = true; s.ft = 4.5 / k; s.e('shieldup', {}); } } }],
    'bolt,ice,ice': ['Órbita Glacial', 'Cristais giram ao seu redor, cortam e quebram projéteis', null],
    'fire,fire,ice': ['Campo de Gêiseres', 'Gêiseres irrompem sob vários inimigos de uma vez', (s, dt, k) => s.every(dt, 1.3 / k, () => s.near(4, 620).forEach((e) => s.strike(e.x, e.y, 95, 40, 'fire', 'geyser', 0.45)))],
    'fire,ice,ice': ['Coração Partido', 'Cada bote ou pouso explode em gelo e lava', null],
    'bolt,fire,ice': ['Convergência', 'Fogo, gelo e raio pulsam de você em sequência e reagem entre si', (s, dt, k) => s.every(dt, 3.6 / k, () => { if (!s.near(1, 420).length) return false; ['fire', 'ice', 'bolt'].forEach((el, i) => s.strike(0, 0, 290, 22, el, 'nova', 0.12 + i * 0.26)); })]
  };
  FD.formOf = (h) => FD.FORMS[h.slice().sort().join(',')];
  FD.TRIADS = Object.keys(FD.FORMS).filter((k) => k.split(',').length === 3);

  S.form = function () { return this.p.heads.slice().sort().join(','); };
  S.near = function (n, R) { const p = this.p; return this.enemies.filter((e) => !e.dead && !e.still && e.type !== 'sheep' && !(e.enter > 0) && Math.hypot(e.x - p.x, e.y - p.y) < R + e.r).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y)).slice(0, n); };
  S.pow = function () { return FD.STAGES[this.p.stage].dmg * this.power(); };
  S.every = function (dt, t, f) { this.ft -= dt; if (this.ft <= 0) this.ft = f() === false ? 0.25 : t; };
  S.strike = function (x, y, r, dmg, el, kind, dur) { this.fz.push({ x, y, r, dmg, el, kind, dur, t: 0 }); };
  S.patch = function (x, y, r, life, el, dmg, foe) { this.patches.push({ x, y, r, life, max: life, el, dmg, foe: !!foe, tick: 0, v: this.rng() }); if (this.patches.length > 90) this.patches.shift(); };
  S.aura = function (dt, R, dmg, el, amt) { this.ft -= dt; this.auraR = R; this.auraEl = el; if (this.ft > 0) return; this.ft = 0.3; const p = this.p; for (const e of this.enemies.slice()) if (!e.dead && !e.still && Math.hypot(e.x - p.x, e.y - p.y) < R + e.r) { this.hurt(e, dmg * this.pow(), el); this.apply(e, el, amt); } };
  FD.crystals = function (s) { const f = s.form(), n = f === 'bolt,ice' ? 1 : f === 'bolt,ice,ice' ? (s.p.stage > 2 ? 6 : 4) : 0, out = []; for (let i = 0; i < n; i++) { const a = s.t * 2.6 + i * TAU / n, R = 62 + s.p.r * 2.1; out.push([s.p.x + Math.cos(a) * R, s.p.y + Math.sin(a) * R, a]); } return out; };

  S.stepPowers = function (dt) {
    const p = this.p, F = FD.formOf(p.heads), key = this.form(), k = p.stage > 2 ? 1.35 : 1;
    this.auraR = 0; if (F && F[2]) F[2](this, dt, k);
    this.cryT -= dt; const cr = FD.crystals(this);
    if (cr.length) { for (const s of this.shots) for (const c of cr) if (Math.hypot(s.x - c[0], s.y - c[1]) < 30 + s.r) { s.life = 0; this.e('chip', { x: s.x, y: s.y }); } if (this.cryT <= 0) { this.cryT = 0.22; for (const c of cr) for (const e of this.enemies.slice()) if (!e.dead && Math.hypot(e.x - c[0], e.y - c[1]) < e.r + 30) { this.hurt(e, 11 * this.pow(), 'ice'); this.apply(e, this.rng() < 0.5 ? 'ice' : 'bolt', 34); } } }

    for (const z of this.fz) {
      z.t += dt; if (z.kind === 'nova') { z.x = p.x; z.y = p.y; } if (z.t < z.dur) continue; z.done = true; this.e('strike', { x: z.x, y: z.y, r: z.r, el: z.el, kind: z.kind });
      for (const e of this.enemies.slice()) if (!e.dead && Math.hypot(e.x - z.x, e.y - z.y) < z.r + e.r) { this.hurt(e, z.dmg * this.pow(), z.el); this.apply(e, z.el, 45); if (z.kind === 'geyser' || z.kind === 'meteor') this.knock(e, z.x, z.y, 280); }
      if (z.kind === 'meteor') this.patch(z.x, z.y, z.r * 0.8, 3, 'fire', 6);
    }
    this.fz = this.fz.filter((z) => !z.done);
    for (const q of this.patches) {
      q.life -= dt; q.tick -= dt; if (q.tick > 0) continue; q.tick = 0.3;
      if (q.foe) { if (p.z < 0.5 && Math.hypot(p.x - q.x, p.y - q.y) < q.r + p.r * 0.4) this.damage(q.dmg, q.el); }
      else for (const e of this.enemies.slice()) if (!e.dead && !e.still && Math.hypot(e.x - q.x, e.y - q.y) < q.r + e.r * 0.5) { this.hurt(e, q.dmg * this.pow() * 0.6, q.el); this.apply(e, q.el, 26); }
    }
    this.patches = this.patches.filter((q) => q.life > 0);
    for (const b of this.balls) {
      b.t += dt; b.life -= dt; b.tick -= dt; b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.tick <= 0) { b.tick = 0.22; const q = this.enemies.filter((e) => !e.dead && Math.hypot(e.x - b.x, e.y - b.y) < 200 + e.r).slice(0, 4); for (const e of q) { this.e('arc', { pts: [[b.x, b.y], [e.x, e.y]], w: 0.8 }); this.hurt(e, 9 * this.pow(), 'bolt'); this.apply(e, this.rng() < 0.4 ? 'fire' : 'bolt', 1); } }
      if (b.life <= 0) { this.blast(b.x, b.y, 135, 40 * this.pow()); this.e('strike', { x: b.x, y: b.y, r: 135, el: 'fire', kind: 'orb' }); }
    }
    this.balls = this.balls.filter((b) => b.life > 0);

    // cards
    const c = this.ct; for (const i in c) c[i] -= dt; if (p.lunge && (p.lunge.t += dt) > 0.32) p.lunge = null; p.tailT = Math.max(0, (p.tailT || 0) - dt);
    let n = this.has('tail');
    if (n && c.tail <= 0) { const R = 105 * p.scale + 45, q = this.near(20, R).filter((e) => Math.abs(wrap(Math.atan2(e.y - p.y, e.x - p.x) - p.face - Math.PI)) < 1.6); if (q.length) { c.tail = 2.3 - n * 0.4; p.tailT = 0.3; for (const e of q) { this.hurt(e, (20 + 10 * n) * this.pow(), null); this.knock(e, p.x, p.y, 460); } this.e('tail', { x: p.x, y: p.y }); } }
    n = this.has('hunger');
    if (n && c.hunger <= 0 && !p.lunge) { const e = this.near(1, 125 * p.scale + 50)[0]; if (e) { c.hunger = 1.7 - n * 0.35; p.lunge = { i: Math.floor(this.rng() * p.heads.length), t: 0, x: e.x, y: e.y }; this.hurt(e, (24 + 12 * n) * this.pow(), null); p.hp = Math.min(p.maxHp, p.hp + 1.5 * n); this.e('bite', { x: e.x, y: e.y }); } }
    n = this.has('bombs'); if (n && p.fly && c.bombs <= 0) { c.bombs = 0.42 - n * 0.09; this.strike(p.x + this.r(-50, 50), p.y + this.r(-50, 50), 70 + p.stage * 10, 20 + 6 * n, p.heads[Math.floor(this.rng() * p.heads.length)], 'scale', 0.35); }
    n = this.has('brood'); while (p.pets.length < n) p.pets.push({ x: p.x, y: p.y, vx: 0, vy: 0, face: p.face, aim: p.face, t: p.pets.length * 2, scale: 0.4, heads: [p.heads[p.pets.length % p.heads.length]], z: 1, stage: 0, cd: 0.5 });
    p.pets.forEach((d, i) => {
      d.t += dt; d.cd -= dt; const a = p.face + Math.PI + (i - (n - 1) / 2) * 0.9, R = 60 + p.r * 1.7, tx = p.x + Math.cos(a) * R, ty = p.y + Math.sin(a) * R + Math.sin(d.t * 2) * 12, q = 1 - Math.pow(0.02, dt); d.x += (tx - d.x) * q; d.y += (ty - d.y) * q; const e = this.near(1, 460)[0]; d.aim = e ? Math.atan2(e.y - d.y, e.x - d.x) : p.face; d.face += wrap(d.aim - d.face) * Math.min(1, dt * 7); d.firing = d.cd > 0.75;
      if (e && d.cd <= 0) { d.cd = 0.95; const el = d.heads[0]; for (const o of [-0.12, 0, 0.12]) this.breath.push({ el, x: d.x, y: d.y, vx: Math.cos(d.aim + o) * 640, vy: Math.sin(d.aim + o) * 640, r: 9, gr: 0, life: 0.8, max: 0.8, dmg: 7 * this.pow(), hit: new Set(), n: 1, v: 0 }); }
    });
  };

  S.onDash = function (end) {
    const p = this.p, f = this.form(), n = this.has('wake');
    if (!end) { const l = this.dl; if (l && Math.hypot(p.x - l.x, p.y - l.y) < 42) return; this.dl = { x: p.x, y: p.y }; if (n) this.patch(p.x, p.y, 44 + 10 * n + p.r * 0.4, 2 + n, p.heads[Math.floor(this.rng() * p.heads.length)], 5 + 3 * n); if (f === 'fire,fire') this.patch(p.x, p.y, 52, 3, 'fire', 8); return; }
    if (f === 'fire,ice,ice') this.heart();
  };
  S.heart = function () { const p = this.p, k = p.stage > 2 ? 1.3 : 1; if (this.heartT > this.t) return; this.heartT = this.t + 0.5; this.strike(p.x, p.y, 200 * k, 46, 'ice', 'burst', 0.02); this.strike(p.x, p.y, 200 * k, 40, 'fire', 'burst', 0.28); this.patch(p.x, p.y, 110 * k, 3, 'fire', 7); for (let i = 0; i < 12; i++) this.shard(p.x, p.y, i * TAU / 12, 8); };
  S.shard = function (x, y, a, dmg) { this.breath.push({ el: 'ice', x, y, vx: Math.cos(a) * 620, vy: Math.sin(a) * 620, r: 9, gr: 0, life: 0.42, max: 0.42, dmg: dmg * this.pow(), hit: new Set(), n: 2, v: 0 }); };
  S.onKill = function (e) {
    const f = this.form(); if (e.still || e.type === 'sheep') return;
    if (e.burn > 0 && (f === 'bolt,fire' || f === 'fire,fire,fire')) { this.e('strike', { x: e.x, y: e.y, r: 95, el: 'fire', kind: 'pop' }); this.blast(e.x, e.y, 95, 20 * this.pow()); }
    let n = this.has('fire'); if (n && e.burn > 0) for (const q of this.enemies) if (!q.dead && !q.still && Math.hypot(q.x - e.x, q.y - e.y) < 90 + 35 * n) this.apply(q, 'fire', 1);
    n = this.has('shatter') + (f === 'ice,ice,ice' ? 2 : 0); if (n && (e.freeze > 0 || e.chill > 30)) { const k = 4 + 2 * n; for (let i = 0; i < k; i++) this.shard(e.x, e.y, i * TAU / k + e.id, 6 + 3 * n); this.e('freeze', { x: e.x, y: e.y }); }
  };
  S.onHurt = function () { // true when the hit is swallowed by the shield
    const p = this.p; if (!this.shield) return false; this.shield = false; p.inv = 0.7; this.e('shield', { x: p.x, y: p.y });
    for (const e of this.near(8, 480)) { this.e('arc', { pts: [[p.x, p.y], [e.x, e.y]], w: 1.3 }); this.hurt(e, 46 * this.pow(), 'bolt'); this.apply(e, 'ice', 60); } return true;
  };
  S.afterHurt = function () { const n = this.has('roar'), p = this.p; if (!n || this.ct.roar > 0) return; this.ct.roar = 6 - n; const R = 190 + 50 * n + p.r; this.e('roarwave', { x: p.x, y: p.y, r: R }); for (const e of this.near(60, R)) { this.hurt(e, 14 * n * this.pow(), null); this.knock(e, p.x, p.y, 620); e.shock = 1.6; } this.shots = this.shots.filter((s) => Math.hypot(s.x - p.x, s.y - p.y) > R); };
  S.reflect = function (s) { const a = Math.atan2(-s.vy, -s.vx), v = Math.max(520, Math.hypot(s.vx, s.vy) * 1.4); s.life = 0; this.breath.push({ el: s.el || this.p.heads[0], x: s.x, y: s.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 12, gr: 0, life: 0.9, max: 0.9, dmg: 26 * this.has('mirror') * this.pow(), hit: new Set(), n: 4, v: 0 }); this.e('chip', { x: s.x, y: s.y }); };
})();
