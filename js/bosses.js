(function () {
  const FD = globalThis.FD, S = FD.Sim.prototype, TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // Nevasca: ice arena, pillars; lure her charge into a pillar to stun her.
  // Cinzal: inhales, eats minions to heal; enough damage while he inhales stuns him.
  // Nocthar: loses a head per phase, each lost head fights on; darkness, then a spiral.
  S.bossMoves = function (b) {
    if (b.n === 0) { const ice = this.obs.filter((o) => o.kind === 'ice').length; return ice < 3 ? ['pillars'] : ['breath', 'charge', 'charge', 'rain', 'pillars']; }
    if (b.n === 1) return ['breath', 'charge', 'inhale', 'inhale', 'nova'];
    return [null, ['spiral', 'charge', 'eclipse'], ['eclipse', 'breath', 'charge', 'rain'], ['breath', 'nova', 'rain', 'charge']][b.heads.length];
  };
  FD.TELL = { pillars: 0.5, inhale: 0.7, eclipse: 0.6, spiral: 0.8 };
  S.bossLand = function (b) { if (b.n === 0) { const p = this.p, r = 640; this.arena = { x: clamp((p.x + b.x) / 2, r, FD.W - r), y: clamp((p.y + b.y) / 2, r, FD.W - r), r, t: 0 }; this.e('arena', this.arena); } };
  S.bossStun = function (b, t) { b.stun = t; b.mode = 'roam'; b.mt = t + 0.4; b.firing = false; b.inhale = 0; this.e('stun', { x: b.x, y: b.y }); };
  S.bossClean = function () { this.arena = null; this.dark = 0; this.obs = this.obs.filter((o) => o.kind !== 'ice'); this.patches = this.patches.filter((q) => !q.foe); };
  S.bossHurt = function (b) {
    if (b.n !== 2) return; const cut = b.heads.length === 3 ? 0.66 : b.heads.length === 2 ? 0.33 : 0; if (!cut || b.hp > b.maxHp * cut) return;
    b.hp = b.maxHp * cut; const el = b.heads.pop(); b.guard = 1.6; this.bossStun(b, 1.6); this.dark = 0; this.shots.length = 0; const k = this.add('skull', b.x, b.y, el); k.kx = this.r(-1, 1) * 500; k.ky = this.r(-1, 1) * 500; for (let i = 0; i < 5; i++) this.drop(b.x, b.y, el, 0, 16); this.e('sever', { x: b.x, y: b.y, el, left: b.heads.length });
  };
  S.stepArena = function (dt) {
    this.dark = Math.max(0, this.dark - dt); const A = this.arena; if (!A) return; A.t += dt;
    for (const q of [this.p, this.boss]) if (q) { const dx = q.x - A.x, dy = q.y - A.y, d = Math.hypot(dx, dy), m = A.r - q.r; if (d > m) { q.x = A.x + dx / d * m; q.y = A.y + dy / d * m; } }
  };
  S.bossMode = function (b, B, dt, d, ta, rage) { // returns true when it handled a mode of its own
    const p = this.p;
    if (b.mode === 'pillars') {
      b.face += clamp(Math.atan2(Math.sin(ta - b.face), Math.cos(ta - b.face)), -2 * dt, 2 * dt); b.aim = b.face; if (b.mt > 0) return true;
      const A = this.arena; for (let i = 0; i < (rage ? 6 : 5); i++) { const a = i * TAU / 5 + this.r(-0.4, 0.4), R = this.r(150, 330); let x = p.x + Math.cos(a) * R, y = p.y + Math.sin(a) * R; if (A) { const l = Math.hypot(x - A.x, y - A.y); if (l > A.r - 60) { x = A.x + (x - A.x) / l * (A.r - 60); y = A.y + (y - A.y) / l * (A.r - 60); } } this.zones.push({ x, y, r: 46, t: 0, dur: 0.9 + i * 0.08, el: 'ice', dmg: B.dmg, pillar: true }); }
      b.mode = 'roam'; b.mt = 1.6; return true;
    }
    if (b.mode === 'inhale') {
      b.face += clamp(Math.atan2(Math.sin(ta - b.face), Math.cos(ta - b.face)), -1.6 * dt, 1.6 * dt); b.aim = b.face;
      if (!b.ph) { if (b.mt <= 0) { b.ph = 1; b.mt = 3; b.took = 0; b.fed = 0; b.inhale = 1; for (let i = 0; i < 6; i++) { const a = this.r(0, TAU); this.add(i % 2 ? 'spear' : 'wolf', clamp(b.x + Math.cos(a) * 420, 40, FD.W - 40), clamp(b.y + Math.sin(a) * 420, 40, FD.W - 40), 'fire').prey = true; } this.e('inhale', { x: b.x, y: b.y }); } return true; }
      const k = p.z > 0.5 ? 120 : 185; if (d < 760) { p.x -= Math.cos(ta) * k * dt; p.y -= Math.sin(ta) * k * dt; }
      if (d < b.r + p.r + 14 && this.damage(B.dmg * 1.5)) { p.vx = Math.cos(ta) * 1100; p.vy = Math.sin(ta) * 1100; }
      for (const e of this.enemies) if (!e.boss && !e.still && !e.dead) { const x = b.x - e.x, y = b.y - e.y, l = Math.hypot(x, y) || 1; if (l > 640) continue; e.x += x / l * 230 * dt; e.y += y / l * 230 * dt; if (l < b.r + e.r + 12) { e.dead = true; if (b.fed < 3) { b.fed++; b.hp = Math.min(b.maxHp, b.hp + b.maxHp * 0.014); } this.e('devour', { x: e.x, y: e.y }); } }
      if (b.took > b.maxHp * 0.045) { this.bossStun(b, 2.6); return true; } if (b.mt <= 0) { b.inhale = 0; b.mode = 'roam'; b.mt = 1.2; } return true;
    }
    if (b.mode === 'eclipse') {
      if (b.mt > 0) return true; this.dark = 7; const a = p.face + Math.PI + this.r(-0.7, 0.7); b.x = clamp(p.x + Math.cos(a) * 430, 120, FD.W - 120); b.y = clamp(p.y + Math.sin(a) * 430, 120, FD.W - 120); b.face = b.aim = a + Math.PI; b.mode = 'roam'; b.mt = 0.9; b.last = 'eclipse'; this.e('eclipse', { x: b.x, y: b.y }); return true;
    }
    if (b.mode === 'spiral') {
      if (!b.ph) { b.face += 5 * dt; b.aim = b.face; if (b.mt <= 0) { b.ph = 1; b.mt = 3.2; b.spin = ta; this.e('roar', { x: b.x, y: b.y }); } return true; }
      b.spin += 1.5 * dt; b.face = b.aim = b.spin; b.firing = true; if (b.tick <= 0) { b.tick = 0.11; for (let i = 0; i < 4; i++) this.shoot(b.x, b.y, b.spin + i * TAU / 4, 300, { kind: 'orb', el: FD.ELS[i % 3], r: 12, life: 3, dmg: B.dmg * 0.7, boss: true }); } if (b.mt <= 0) { b.mode = 'roam'; b.mt = 1.3; } return true;
    }
    return false;
  };
})();
