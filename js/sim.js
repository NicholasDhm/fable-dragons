(function () {
  const FD = globalThis.FD, TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const turn = (a, b, m) => a + clamp(wrap(b - a), -m, m);
  function rngOf(s) { return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  FD.Sim = class {
    constructor(o) {
      o = o || {};
      this.rng = rngOf(o.seed || 1);
      this.t = 0; this.ev = []; this.enemies = []; this.shots = []; this.breath = []; this.orbs = []; this.zones = []; this.obs = [];
      this.pending = null; this.queue = []; this.evo = null; this.over = null; this.boss = null; this.gate = false; this.bossAt = 0;
      this.kills = 0; this.fz = []; this.patches = []; this.balls = []; this.ct = { tail: 0, hunger: 0, bombs: 0, roar: 0 }; this.ft = 1; this.cryT = 0; this.shield = false; this.arena = null; this.dark = 0; this.spawnT = 1; this.id = 1;
      const stage = o.stage || 0, S = FD.STAGES[stage];
      const el = o.el || 'fire';
      const heads = o.heads ? o.heads.slice() : [el];
      while (heads.length < S.heads) heads.push(FD.ELS[(FD.ELS.indexOf(el) + heads.length) % 3]);
      this.p = {
        x: FD.W / 2, y: FD.W / 2, vx: 0, vy: 0, face: -1.57, aim: -1.57, t: 0, stage, scale: S.scale, r: S.r, heads,
        hp: S.hp, maxHp: S.hp, level: [1, 4, 9, 13][stage], xp: 0, ess: { fire: 0, ice: 0, bolt: 0 }, total: 0,
        up: {}, breath: 1, blown: false, firing: false, cd: [0, 0, 0], dashT: 0, dashCd: 0, dashHit: null, dx: 0, dy: 0,
        fly: false, z: 0, stam: 1, net: 0, inv: 1, charge: stage ? 60 : 0, beam: 0, beamTick: 0, flash: 0, pets: []
      };
      this.buildWorld();
    }
    e(t, o) { this.ev.push(Object.assign({ t }, o)); }
    r(a, b) { return a + this.rng() * (b - a); }
    has(k) { return this.p.up[k] || 0; }

    buildWorld() {
      const c = FD.W / 2;
      const towns = [[c + 520, c - 260, 'hub']];
      for (let i = 0; i < 3; i++) for (const d of [1500, 2150]) {
        const a = -Math.PI / 2 + i * TAU / 3 + (d > 2000 ? 0.4 : -0.2);
        towns.push([c + Math.cos(a) * d, c + Math.sin(a) * d]);
      }
      for (const [tx, ty, hub] of towns) for (let i = 0; i < 6; i++) {
        const a = i * TAU / 6 + this.r(-0.2, 0.2), d = this.r(150, 230);
        this.add(!hub && i % 3 === 0 ? 'tower' : 'hut', clamp(tx + Math.cos(a) * d, 90, FD.W - 90), clamp(ty + Math.sin(a) * d, 90, FD.W - 90));
      }
      for (let i = 0; i < 330; i++) {
        const x = this.r(60, FD.W - 60), y = this.r(60, FD.W - 60);
        if (Math.hypot(x - c, y - c) < 260 || this.enemies.some((e) => Math.hypot(e.x - x, e.y - y) < 95)) continue;
        const rock = this.rng() < 0.3;
        this.obs.push({ x, y, r: rock ? this.r(26, 42) : this.r(18, 27), kind: rock ? 'rock' : 'tree', b: FD.biome(x, y), v: this.rng() });
      }
      for (let i = 0; i < 8; i++) this.add('sheep', c + this.r(-420, 420), c + this.r(-420, 420));
    }
    add(type, x, y, el) {
      const T = FD.TYPES[type], b = FD.biome(x, y), k = 1 + 0.115 * (this.p.level - 1);
      const e = {
        id: this.id++, type, x, y, r: T.r, hp: T.hp * k, maxHp: T.hp * k, still: !!T.still, a: this.r(0, TAU), el: el || (b === 'hub' ? FD.ELS[Math.floor(this.rng() * 3)] : b),
        cd: this.r(0.3, 1.2), wind: 0, burn: 0, chill: 0, freeze: 0, shock: 0, rcd: 0, kx: 0, ky: 0, flash: 0, t: this.r(0, 9), stun: 0
      };
      this.enemies.push(e);
      return e;
    }

    step(inp, dt) {
      if (this.over || this.pending) return;
      const p = this.p;
      this.t += dt; p.t += dt;
      if (this.evo) { this.stepEvo(dt); return; }
      this.stepPlayer(inp, dt);
      this.stepBreath(dt);
      this.stepPowers(dt);
      this.stepArena(dt);
      this.stepEnemies(dt);
      this.stepShots(dt);
      this.stepOrbs(dt);
      this.director(dt);
      if (!this.evo && !this.pending && this.queue.length) this.pending = this.queue.shift();
    }

    stepEvo(dt) {
      const v = this.evo, p = this.p;
      v.t += dt;
      const S0 = FD.STAGES[v.from], S1 = FD.STAGES[v.from + 1];
      p.scale = S0.scale + (S1.scale - S0.scale) * clamp((v.t - 0.9) / 0.9, 0, 1);
      if (!v.done && v.t > 1.3) {
        v.done = true; p.stage++; p.r = S1.r;
        if (p.heads.length < S1.heads) p.heads.push(v.el);
        p.maxHp = S1.hp * (1 + 0.22 * this.has('hide')); p.hp = p.maxHp; p.breath = 1; p.stam = 1;
        p.ess = { fire: 0, ice: 0, bolt: 0 };
        this.e('evolve', { x: p.x, y: p.y, el: v.el, stage: p.stage });
      }
      if (v.t > 2.6) {
        this.evo = null; p.scale = S1.scale; p.inv = 2; this.shots.length = 0; this.zones.length = 0; this.ft = 0.5;
        this.blast(p.x, p.y, 340, 60 * S1.dmg, null);
        this.e('quake', { x: p.x, y: p.y, r: 340 });
      }
    }
    evolve() {
      const p = this.p;
      if (p.stage >= 3) return;
      let el = p.heads[0], m = -1;
      for (const k of FD.ELS) if (p.ess[k] > m) { m = p.ess[k]; el = k; }
      p.fly = false; p.beam = 0; p.dashT = 0;
      this.evo = { t: 0, from: p.stage, el, done: false };
      this.e('evostart', { x: p.x, y: p.y, el });
    }

    stepPlayer(inp, dt) {
      const p = this.p, S = FD.STAGES[p.stage];
      p.inv = Math.max(0, p.inv - dt); p.dashCd -= dt; p.net = Math.max(0, p.net - dt); p.flash = Math.max(0, p.flash - dt);
      if (this.has('blood')) p.hp = Math.min(p.maxHp, p.hp + (0.6 + p.maxHp * 0.006) * this.has('blood') * dt);
      p.aim = Math.atan2(inp.ay - p.y, inp.ax - p.x); p.tx = inp.ax; p.ty = inp.ay;
      let mx = inp.mx, my = inp.my; const ml = Math.hypot(mx, my);
      if (ml > 1) { mx /= ml; my /= ml; }
      let sp = S.speed * (1 + 0.08 * this.has('wings')) * (p.fly ? 1.4 : 1) * (p.net > 0 ? 0.4 : 1) * (p.beam > 0 ? 0.45 : p.firing ? 0.85 : 1);
      if (inp.dash && p.dashCd <= 0 && p.net <= 0 && p.beam <= 0) {
        const a = ml > 0.1 ? Math.atan2(my, mx) : p.aim;
        p.dx = Math.cos(a); p.dy = Math.sin(a); p.dashT = 0.22; p.dashCd = 1.05; p.dashHit = new Set(); this.dl = null; p.inv = Math.max(p.inv, 0.3);
        this.e('dash', { x: p.x, y: p.y });
      }
      if (p.dashT > 0) {
        p.dashT -= dt; this.onDash(p.dashT <= 0); const v = 820 + p.stage * 90; p.vx = p.dx * v; p.vy = p.dy * v;
        for (const e of this.enemies) if (!p.dashHit.has(e.id) && Math.hypot(e.x - p.x, e.y - p.y) < e.r + p.r + 22 * p.scale) {
          p.dashHit.add(e.id); e.shieldless = 1.5;
          const dv = this.has('devour'); if (dv && !e.boss && !e.still && e.hp < e.maxHp * (0.2 + 0.12 * dv)) { p.hp = Math.min(p.maxHp, p.hp + 3 + 2 * dv); p.dashCd = 0.12; this.e('devour', { x: e.x, y: e.y }); this.kill(e); continue; }
          this.hurt(e, 22 * S.dmg, null); this.knock(e, p.x, p.y, 320);
          this.e('bite', { x: e.x, y: e.y });
        }
      } else {
        const k = 1 - Math.pow(this.arena && p.z < 0.5 ? 0.09 : 0.0004, dt); p.vx += (mx * sp - p.vx) * k; p.vy += (my * sp - p.vy) * k;
      }
      p.x = clamp(p.x + p.vx * dt, p.r, FD.W - p.r); p.y = clamp(p.y + p.vy * dt, p.r, FD.W - p.r);
      const want = p.firing || p.beam > 0 || ml < 0.1 ? p.aim : Math.atan2(p.vy, p.vx);
      p.face = turn(p.face, want, (p.dashT > 0 ? 18 : 7) * dt);

      if (inp.fly && p.stage >= 1) {
        if (p.fly) this.land(); else if (p.stam > 0.25 && p.net <= 0) { p.fly = true; this.e('takeoff', { x: p.x, y: p.y }); }
      }
      if (p.fly) { p.stam -= dt / (4.2 * (1 + 0.35 * this.has('wings'))); if (p.stam <= 0 || p.net > 0) { p.stam = Math.max(0, p.stam); this.land(); } }
      else p.stam = Math.min(1, p.stam + dt / 5);
      p.z += ((p.fly ? 1 : 0) - p.z) * (1 - Math.pow(0.003, dt));

      if (p.z < 0.5) {
        for (let i = this.obs.length - 1; i >= 0; i--) {
          const o = this.obs[i], dx = p.x - o.x, dy = p.y - o.y, d = Math.hypot(dx, dy) || 1, m = p.r + o.r * 0.8;
          if (d >= m) continue;
          if ((o.kind === 'tree' && p.stage >= 2) || (o.kind === 'rock' && p.stage >= 3)) { this.obs.splice(i, 1); this.e('crush', { x: o.x, y: o.y, kind: o.kind, b: o.b }); continue; }
          p.x = o.x + dx / d * m; p.y = o.y + dy / d * m;
        }
        for (const e of this.enemies) if (e.still) {
          const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1, m = p.r + e.r;
          if (d < m) { p.x = e.x + dx / d * m; p.y = e.y + dy / d * m; if (p.stage >= 2) this.hurt(e, 260 * dt * p.stage, null); }
        }
      }

      if (inp.special && p.charge >= 100 && p.beam <= 0) { p.beam = 2.6; p.charge = 0; p.blown = false; this.e('judge', { x: p.x, y: p.y }); }
      if (p.beam > 0) {
        p.beam -= dt; p.beamTick -= dt; p.firing = false; p.breath = Math.min(1, p.breath + dt * 0.4);
        if (p.beamTick <= 0) {
          p.beamTick = 0.1;
          p.heads.forEach((el, i) => {
            const b = FD.beamOf(p, i);
            for (const e of this.enemies) {
              const u = clamp((e.x - b.x) * b.c + (e.y - b.y) * b.s, 0, b.len), d = Math.hypot(b.x + b.c * u - e.x, b.y + b.s * u - e.y);
              if (d < e.r + b.w) { this.hurt(e, 17 * S.dmg * this.power(), el); this.apply(e, el, 25); }
            }
          });
        }
        return;
      }
      p.firing = !!inp.fire && !p.blown;
      if (p.firing) {
        p.breath -= dt * 0.34 / (1 + 0.35 * this.has('gulp'));
        if (p.breath <= 0) { p.breath = 0; p.blown = true; }
        p.heads.forEach((el, i) => { p.cd[i] -= dt; while (p.cd[i] <= 0) { p.cd[i] += { fire: 0.05, ice: 0.15, bolt: 0.2 }[el]; this.puff(p, i, el); } });
      } else { p.breath = Math.min(1, p.breath + dt * 0.48); if (p.breath > 0.3) p.blown = false; }
    }
    power() { return 1 + 0.22 * this.has('lungs'); }
    land() {
      const p = this.p; p.fly = false; if (this.form() === 'fire,ice,ice') this.heart();
      const r = 70 + 75 * p.stage;
      this.blast(p.x, p.y, r, 22 * FD.STAGES[p.stage].dmg, null); this.e('quake', { x: p.x, y: p.y, r });
    }
    puff(p, i, el) {
      const h = FD.headPose(p, i), S = FD.STAGES[p.stage], rg = 1 + 0.2 * this.has('gulp'), sc = 0.7 + p.scale * 0.45;
      const a = Math.atan2(p.ty - h.y, p.tx - h.x), far = Math.hypot(p.tx - p.x, p.ty - p.y) > 120 * p.scale;
      const b = (far ? a : p.aim) + h.k * 0.05, dmg = S.dmg * this.power();
      const x = h.x + Math.cos(h.a) * 16 * p.scale, y = h.y + Math.sin(h.a) * 16 * p.scale;
      if (el === 'fire') { const q = b + this.r(-0.13, 0.13), v = 560 * sc * this.r(0.85, 1.1); this.breath.push({ el, x, y, vx: Math.cos(q) * v, vy: Math.sin(q) * v, r: 8 * sc, gr: 44 * sc, life: 0.5 * rg, max: 0.5 * rg, dmg: 2.3 * dmg, hit: new Set(), n: 99, v: this.rng() }); }
      else if (el === 'ice') { const q = b + this.r(-0.06, 0.06), v = 780 * sc; this.breath.push({ el, x, y, vx: Math.cos(q) * v, vy: Math.sin(q) * v, r: 9 * sc, gr: 0, life: 0.62 * rg, max: 0.62 * rg, dmg: 7 * dmg, hit: new Set(), n: 3, v: this.rng() }); this.e('shard', {}); }
      else {
        const R = 390 * sc * rg, pts = [[x, y]], seen = new Set(); let cx = x, cy = y, D = 8.5 * dmg;
        for (let j = 0; j < 3 + 2 * this.has('bolt'); j++) {
          let best = null, bd = j ? 170 * sc : R;
          for (const e of this.enemies) {
            if (seen.has(e.id)) continue;
            const d = Math.hypot(e.x - cx, e.y - cy) - e.r;
            if (d < bd && (j || Math.abs(wrap(Math.atan2(e.y - cy, e.x - cx) - b)) < 0.42 || d < 30)) { bd = d; best = e; }
          }
          if (!best) break;
          seen.add(best.id); pts.push([best.x, best.y]); cx = best.x; cy = best.y; this.hurt(best, D, 'bolt'); this.apply(best, 'bolt', 1); D *= 0.8;
        }
        if (pts.length < 2) pts.push([x + Math.cos(b) * R * 0.8, y + Math.sin(b) * R * 0.8]);
        this.e('arc', { pts, w: sc });
      }
    }
    stepBreath(dt) {
      for (const b of this.breath) {
        b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt; b.r += b.gr * dt;
        if (b.el === 'fire') { b.vx *= 1 - 1.3 * dt; b.vy *= 1 - 1.3 * dt; }
        for (const e of this.enemies) {
          if (b.hit.has(e.id)) continue;
          const dx = e.x - b.x, dy = e.y - b.y, m = e.r + b.r;
          if (dx * dx + dy * dy > m * m) continue;
          b.hit.add(e.id); this.hurt(e, b.dmg, b.el, b); this.apply(e, b.el, 24);
          if (--b.n <= 0) { b.life = 0; break; }
        }
      }
      this.breath = this.breath.filter((b) => b.life > 0);
    }

    apply(e, el, amt) {
      if (e.dead || e.still) return;
      const ready = e.rcd <= 0;
      if (el === 'fire') { if (ready && (e.freeze > 0 || e.chill > 30)) { e.freeze = 0; e.chill = 0; this.react(e, 'Vapor', 105, 24); } else e.burn = 3; }
      else if (el === 'ice') {
        if (ready && e.burn > 0) { e.burn = 0; this.react(e, 'Vapor', 105, 24); }
        else { e.chill += amt * (1 + 0.5 * this.has('ice')) * (e.boss ? 0.12 : 1); if (e.chill >= 100) { e.chill = 0; e.freeze = e.boss ? 0.7 : 1.8; this.e('freeze', { x: e.x, y: e.y }); } }
      } else if (ready && e.freeze > 0) { e.freeze = 0; this.react(e, 'Estilhaço', 135, 40); }
      else if (ready && e.burn > 0) { e.burn = 0; this.react(e, 'Plasma', 115, 28); }
      else e.shock = 0.4;
    }
    react(e, name, r, dmg) {
      const k = 1 + 0.45 * this.has('chain'), s = 0.8 + this.p.scale * 0.3; e.rcd = 0.9;
      this.e('react', { x: e.x, y: e.y, name, r: r * k * s });
      this.blast(e.x, e.y, r * k * s, dmg * k * FD.STAGES[this.p.stage].dmg, null);
    }
    blast(x, y, r, dmg) {
      for (const e of this.enemies.slice()) if (Math.hypot(e.x - x, e.y - y) < r + e.r) { this.hurt(e, dmg, null); this.knock(e, x, y, 260); }
    }
    knock(e, x, y, v) { if (e.still || e.boss || e.type === 'ballista') return; const a = Math.atan2(e.y - y, e.x - x); e.kx = Math.cos(a) * v; e.ky = Math.sin(a) * v; }
    hurt(e, dmg, el, src) {
      if (e.dead) return;
      if (e.boss && (e.enter > 0 || e.guard > 0)) return; if (e.stun > 0) dmg *= 1.5;
      if (e.boss && el && e.heads.length < 3 && e.heads[0] === el) dmg *= 0.75;
      if (e.type === 'knight' && src && e.freeze <= 0 && !(e.shieldless > 0) && Math.cos(Math.atan2(src.vy, src.vx) - e.a) < -0.4) { dmg *= 0.35; this.e('block', { x: e.x, y: e.y }); }
      if (e.freeze > 0) dmg *= 1.25;
      e.hp -= dmg; e.flash = 0.08; if (e.boss) { e.took = (e.took || 0) + dmg; this.bossHurt(e); }
      if (e.hp <= 0) this.kill(e);
    }
    kill(e) {
      e.dead = true; const p = this.p;
      if (e.boss) { this.bossDown(e); return; }
      const T = FD.TYPES[e.type]; this.kills++; this.onKill(e);
      p.charge = Math.min(100, p.charge + (1.2 + T.xp * 0.7) * (1 + 0.35 * this.has('fury')) / (1 + p.stage * 0.45));
      let n = T.xp; const v = Math.max(1, Math.ceil(n / 5));
      while (n > 0) { this.drop(e.x, e.y, e.el, Math.min(v, n), T.heal && n === T.xp ? T.heal : 0); n -= v; }
      if (!T.heal && this.rng() < 0.1) this.drop(e.x, e.y, e.el, 0, 14);
      this.e('kill', { x: e.x, y: e.y, type: e.type, el: e.el, r: e.r });
    }
    drop(x, y, el, xp, heal) { const a = this.r(0, TAU), v = this.r(60, 190); this.orbs.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, el, xp, heal, t: 0 }); }
    bossDown(e) {
      this.boss = null; this.gate = false; this.bossClean(); this.shots.length = 0; this.zones.length = 0; this.kills++;
      this.e('bossdown', { x: e.x, y: e.y, el: e.heads[0], scale: e.scale, name: e.name });
      for (const m of this.enemies) if (!m.boss && !m.still && !m.dead) this.kill(m);
      if (e.n === 2) { this.over = 'win'; return; }
      this.evolve();
      const p = this.p; p.level++; this.queue.push(this.offer()); this.e('level', {});
    }
    offer() {
      const pool = Object.keys(FD.UPS).filter((k) => (!FD.UPS[k].el || this.p.heads.includes(FD.UPS[k].el)) && !(FD.UPS[k].stage > this.p.stage) && this.has(k) < 3), out = [];
      while (out.length < 3) { const fx = out.length < 2 && pool.filter((k) => FD.UPS[k].fx), q = fx && fx.length ? fx : pool, k = q[Math.floor(this.rng() * q.length)]; pool.splice(pool.indexOf(k), 1); out.push(k); }
      return { choices: out };
    }
    choose(i) {
      const k = this.pending && this.pending.choices[i]; if (!k) return;
      const p = this.p; p.up[k] = this.has(k) + 1;
      if (k === 'hide') { p.maxHp = FD.STAGES[p.stage].hp * (1 + 0.22 * p.up.hide); p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.5); }
      this.pending = null; p.inv = Math.max(p.inv, 0.8); this.e('pick', {});
    }
    gain(o) {
      const p = this.p; p.ess[o.el] += o.xp; p.total += o.xp; p.xp += o.xp;
      if (o.heal) p.hp = Math.min(p.maxHp, p.hp + o.heal * (1 + p.stage * 0.5));
      this.e('eat', { el: o.el, heal: o.heal });
      while (!this.gate && p.xp >= FD.need(p.level)) {
        p.xp -= FD.need(p.level); p.level++;
        this.e('level', {});
        if (p.level === FD.EVOLVE_AT && p.stage === 0) this.evolve();
        if (FD.GATES[p.level] !== undefined) { this.gate = true; this.bossAt = 3; this.bossN = FD.GATES[p.level]; this.e('omen', { n: this.bossN }); }
        this.queue.push(this.offer());
      }
      if (this.gate) p.xp = Math.min(p.xp, FD.need(p.level));
    }
    stepOrbs(dt) {
      const p = this.p, m = 125 + p.r * 2.4;
      for (const o of this.orbs) {
        o.t += dt; const dx = p.x - o.x, dy = p.y - o.y, d = Math.hypot(dx, dy) || 1;
        if (o.t > 0.25 && d < m) { const v = 260 + (1 - d / m) * 560; o.vx = dx / d * v; o.vy = dy / d * v; } else { o.vx *= 1 - 4 * dt; o.vy *= 1 - 4 * dt; }
        o.x += o.vx * dt; o.y += o.vy * dt;
        if (o.t > 0.2 && d < p.r + 14) { o.dead = true; this.gain(o); }
      }
      this.orbs = this.orbs.filter((o) => !o.dead && o.t < 45);
    }

    damage(dmg, el, x, y) {
      const p = this.p; if (p.inv > 0 || this.evo || this.over || this.onHurt()) return false;
      dmg *= (1 + 0.08 * (p.level - 1)) * (p.beam > 0 ? 0.4 : 1);
      p.hp -= dmg; p.inv = 0.35; p.flash = 0.2; this.e('hurt', { x: p.x, y: p.y, dmg }); this.afterHurt();
      if (p.hp <= 0) { p.hp = 0; this.over = 'dead'; this.e('dead', { x: p.x, y: p.y }); }
      return true;
    }
    shoot(x, y, a, v, o) { this.shots.push(Object.assign({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 5, life: 3, dmg: 8, kind: 'arrow' }, o)); }
    stepShots(dt) {
      const p = this.p;
      for (const s of this.shots) {
        s.life -= dt;
        if (s.home) { const v = Math.hypot(s.vx, s.vy), a = turn(Math.atan2(s.vy, s.vx), Math.atan2(p.y - s.y, p.x - s.x), s.home * dt); s.vx = Math.cos(a) * v; s.vy = Math.sin(a) * v; }
        s.x += s.vx * dt; s.y += s.vy * dt;
        if (Math.hypot(s.x - p.x, s.y - p.y) < s.r + p.r * 0.85) {
          if (p.dashT > 0) { if (this.has('mirror')) this.reflect(s); continue; }
          if (this.damage(s.dmg, s.el)) { s.life = 0; if (s.kind === 'net') { p.net = 1.5; this.e('net', {}); } }
        } else if (!s.boss && s.kind !== 'bolt') for (const o of this.obs) if (o.kind === 'rock' && Math.hypot(o.x - s.x, o.y - s.y) < o.r) { s.life = 0; break; }
      }
      this.shots = this.shots.filter((s) => s.life > 0);
      for (const z of this.zones) { z.t += dt; if (z.t >= z.dur && !z.hit) { z.hit = true; if (z.pillar) this.obs.push({ x: z.x, y: z.y, r: 34, kind: 'ice', b: 'ice', v: this.rng() }); this.e('zone', { x: z.x, y: z.y, r: z.r, el: z.el }); if (p.z < 0.5 && Math.hypot(p.x - z.x, p.y - z.y) < z.r + p.r * 0.5) this.damage(z.dmg, z.el); } }
      this.zones = this.zones.filter((z) => !z.hit);
    }

    stepEnemies(dt) {
      const p = this.p, E = this.enemies;
      for (let i = 0; i < E.length; i++) {
        const e = E[i]; if (e.dead) continue;
        e.t += dt; e.flash -= dt; e.rcd -= dt; e.shock -= dt; if (e.shieldless > 0) e.shieldless -= dt;
        e.chill = Math.max(0, e.chill - 14 * dt);
        if (e.burn > 0) { e.burn -= dt; this.hurt(e, 7 * FD.STAGES[p.stage].dmg * (1 + 0.8 * this.has('fire')) * dt, null); e.flash = Math.min(e.flash, 0); if (e.dead) continue; }
        if (e.freeze > 0) { e.freeze -= dt; if (!e.boss) continue; }
        if (e.boss) { this.stepBoss(e, dt); continue; }
        const T = FD.TYPES[e.type], dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1, ta = Math.atan2(dy, dx);
        const slow = (e.chill > 0 ? 0.6 : 1) * (e.shock > 0 ? 0.35 : 1);
        e.x += e.kx * dt; e.y += e.ky * dt; e.kx *= 1 - 7 * dt; e.ky *= 1 - 7 * dt;
        if (e.type === 'hut') continue;
        if (e.type === 'sheep') {
          if (d < 190 + p.r) e.a = turn(e.a, ta + Math.PI, 5 * dt); else if (this.rng() < 0.01) e.a += this.r(-1.5, 1.5);
          const v = (d < 190 + p.r ? T.sp : 18) * slow; e.x += Math.cos(e.a) * v * dt; e.y += Math.sin(e.a) * v * dt; this.solid(e); continue;
        }
        const melee = T.range < 100, reach = T.range + (melee ? p.r : 0);
        if (e.wind > 0) {
          e.wind -= dt * slow; if (e.type !== 'ballista' || e.wind > 0.35) e.a = turn(e.a, ta, (melee ? 2.5 : 5) * dt);
          if (e.wind <= 0) { this.attack(e, T, d, reach); e.cd = T.cd * this.r(0.85, 1.25); }
          continue;
        }
        e.cd -= dt; e.a = turn(e.a, ta, 6 * dt);
        if (d < reach && e.cd <= 0 && !(melee && p.z > 0.5)) { e.wind = T.wind; continue; }
        if (T.sp) {
          let a = ta;
          if (!melee) a = d < T.range * 0.55 ? ta + Math.PI : d < T.range * 0.85 ? ta + (e.id % 2 ? 1.57 : -1.57) : ta;
          else if (d < reach * 0.7) continue;
          else a = ta + Math.sin(e.t * 1.3 + e.id) * 0.35;
          const v = T.sp * slow * (melee || d > T.range * 0.85 ? 1 : 0.55); e.x += Math.cos(a) * v * dt; e.y += Math.sin(a) * v * dt; e.mv = v;
        }
        this.solid(e);
        for (let j = i + 1; j < E.length; j++) {
          const q = E[j]; if (q.still || q.boss || q.dead) continue;
          const ex = q.x - e.x, ey = q.y - e.y, m = e.r + q.r + 4; if (Math.abs(ex) > m || Math.abs(ey) > m) continue;
          const l = Math.hypot(ex, ey) || 1; if (l < m) { const k = (m - l) / l / 2; if (!e.still) { e.x -= ex * k; e.y -= ey * k; } q.x += ex * k; q.y += ey * k; }
        }
      }
      this.enemies = E.concat(this.enemies.slice(E.length)).filter((e) => !e.dead && (e.still || e.boss || Math.hypot(e.x - p.x, e.y - p.y) < 1900));
    }
    solid(e) {
      if (e.still) return;
      for (const o of this.obs) { const dx = e.x - o.x, dy = e.y - o.y, m = e.r + o.r * 0.8; if (Math.abs(dx) > m || Math.abs(dy) > m) continue; const d = Math.hypot(dx, dy) || 1; if (d < m) { e.x = o.x + dx / d * m; e.y = o.y + dy / d * m; } }
      e.x = clamp(e.x, 20, FD.W - 20); e.y = clamp(e.y, 20, FD.W - 20);
    }
    attack(e, T, d, reach) {
      const p = this.p, lead = Math.atan2(p.y + p.vy * 0.25 - e.y, p.x + p.vx * 0.25 - e.x);
      if (T.range < 100) { this.e('swing', { x: e.x, y: e.y }); if (d < reach + 14 && p.z < 0.5 && Math.abs(wrap(Math.atan2(p.y - e.y, p.x - e.x) - e.a)) < 0.9 && p.dashT <= 0) this.damage(T.dmg); return; }
      if (e.type === 'mage' || e.type === 'skull') this.shoot(e.x, e.y, lead, 210, { kind: 'orb', el: e.el, r: 10, dmg: T.dmg, home: 1.4, life: 4 });
      else if (e.type === 'hunter') this.shoot(e.x, e.y, lead, 430, { kind: 'net', r: 15, dmg: T.dmg, life: 1.3 });
      else if (e.type === 'ballista') this.shoot(e.x, e.y, e.a, 980, { kind: 'bolt', r: 8, dmg: T.dmg, life: 1.4 });
      else this.shoot(e.x, e.y, lead + this.r(-0.06, 0.06), 440, { kind: 'arrow', dmg: T.dmg, life: 1.6 });
      this.e('shot', { x: e.x, y: e.y, kind: e.type });
    }

    spawnBoss(n) {
      const B = FD.BOSSES[n], p = this.p, a = Math.atan2(FD.W / 2 - p.y, FD.W / 2 - p.x), hp = B.hp;
      const b = {
        id: this.id++, boss: true, n, type: 'boss', name: B.name, title: B.title, pal: B.pal, heads: B.heads.slice(), scale: B.scale, r: 34 * B.scale,
        x: clamp(p.x + Math.cos(a) * 620, 200, FD.W - 200), y: clamp(p.y + Math.sin(a) * 620, 200, FD.W - 200), face: a + Math.PI, aim: a + Math.PI, a: 0, z: 1, fly: true, t: 0, hp, maxHp: hp,
        enter: 1.8, mode: 'roam', mt: 1.2, burn: 0, chill: 0, freeze: 0, shock: 0, rcd: 0, kx: 0, ky: 0, flash: 0, tick: 0, last: '', still: false
      };
      this.enemies.push(b); this.boss = b; this.e('boss', { n, x: b.x, y: b.y });
    }
    stepBoss(b, dt) {
      const p = this.p, B = FD.BOSSES[b.n], dx = p.x - b.x, dy = p.y - b.y, d = Math.hypot(dx, dy) || 1, ta = Math.atan2(dy, dx), rage = b.hp < b.maxHp * 0.5;
      if (b.enter > 0) { b.enter -= dt; b.z = Math.max(0, b.enter / 1.8); b.aim = b.face = ta; if (b.enter <= 0) { b.fly = false; this.bossLand(b); this.e('quake', { x: b.x, y: b.y, r: 260 }); } return; }
      b.guard = (b.guard || 0) - dt; if (b.stun > 0) { b.stun -= dt; b.firing = false; b.aim = b.face + Math.sin(b.t * 9) * 0.5; return; }
      if (b.freeze > 0) return;
      b.mt -= dt; b.tick -= dt; b.firing = false;
      const go = (a, v) => { b.x = clamp(b.x + Math.cos(a) * v * dt, 100, FD.W - 100); b.y = clamp(b.y + Math.sin(a) * v * dt, 100, FD.W - 100); };
      if (b.mode === 'roam') {
        const want = 250 + 60 * b.scale; go(d > want + 60 ? ta : d < want - 60 ? ta + Math.PI : ta + (b.id % 2 ? 1.5 : -1.5), B.sp * (rage ? 1.15 : 1) * (d > 900 ? 2 : 1));
        b.aim = turn(b.aim, ta, 3 * dt); b.face = turn(b.face, ta, 2.5 * dt);
        if (b.mt <= 0) {
          let opts = this.bossMoves(b); if (new Set(opts).size > 1) opts = opts.filter((m) => m !== b.last);
          b.mode = b.last = opts[Math.floor(this.rng() * opts.length)]; b.ph = 0; b.mt = { breath: 0.7, charge: 0.8, rain: 0.5, nova: 0.8 }[b.mode] || FD.TELL[b.mode]; b.tell = b.mt; b.lock = ta;
          this.e('tell', { x: b.x, y: b.y, mode: b.mode });
        }
        return;
      }
      if (this.bossMode(b, B, dt, d, ta, rage)) return;
      if (b.mode === 'breath') {
        b.aim = turn(b.aim, ta, (b.ph ? 0.85 + 0.15 * b.n : 3) * dt); b.face = turn(b.face, b.aim, 3 * dt);
        if (!b.ph) { if (b.mt <= 0) { b.ph = 1; b.mt = rage ? 2.2 : 1.7; this.e('roar', { x: b.x, y: b.y }); } return; }
        b.firing = true; go(b.aim, B.sp * 0.3);
        if (b.tick <= 0) { b.tick = 0.075; b.heads.forEach((el, i) => { const h = FD.headPose(b, i); this.shoot(h.x, h.y, b.aim + h.k * 0.32 + this.r(-0.1, 0.1), 470 + 40 * b.n, { kind: 'breath', el, r: 9 * (0.7 + b.scale * 0.35), life: 1.1, dmg: B.dmg * 0.75, boss: true }); }); }
      } else if (b.mode === 'charge') {
        if (!b.ph) { b.lock = turn(b.lock, ta, 2.5 * dt); b.aim = b.face = b.lock; if (b.mt <= 0) { b.ph = 1; b.mt = 0.6; b.did = false; this.e('dash', { x: b.x, y: b.y }); } return; }
        go(b.lock, 980 + 80 * b.n);
        if (b.n === 0) for (const o of this.obs) if (o.kind === 'ice' && Math.hypot(o.x - b.x, o.y - b.y) < b.r + o.r) { this.obs.splice(this.obs.indexOf(o), 1); this.e('shatter', { x: o.x, y: o.y }); this.bossStun(b, 2.8); return; }
        if (b.n === 1 && b.tick <= 0) { b.tick = 0.06; this.patch(b.x, b.y, 58, 4, 'fire', 9, true); }
        if (!b.did && d < b.r + p.r && p.z < 0.6 && p.dashT <= 0) { b.did = this.damage(B.dmg * 1.5); }
      } else if (b.mode === 'rain') {
        b.face = turn(b.face, ta, 2 * dt); b.aim = turn(b.aim, ta, 3 * dt);
        if (!b.ph) { if (b.mt <= 0) { b.ph = 1; b.mt = rage ? 2.4 : 1.7; this.e('roar', { x: b.x, y: b.y }); } return; }
        if (b.tick <= 0) { b.tick = 0.19 - 0.03 * b.n; const a = this.r(0, TAU), q = this.rng() * 270 * (0.7 + p.scale * 0.4); this.zones.push({ x: p.x + p.vx * 0.5 + Math.cos(a) * q, y: p.y + p.vy * 0.5 + Math.sin(a) * q, r: 52 * (0.7 + b.scale * 0.35), t: 0, dur: 0.95, el: b.heads[Math.floor(this.rng() * b.heads.length)], dmg: B.dmg }); }
      } else {
        if (b.mt <= 0 && b.ph < (rage ? 4 : 3)) {
          const k = 14 + b.n * 4, off = b.ph * 0.13; b.ph++; b.mt = 0.38;
          for (let i = 0; i < k; i++) this.shoot(b.x, b.y, i * TAU / k + off, 290 + b.n * 25, { kind: 'orb', el: b.heads[i % b.heads.length], r: 10 + b.n * 2, life: 3.2, dmg: B.dmg * 0.8, boss: true });
          this.e('nova', { x: b.x, y: b.y, el: b.heads[0] });
        }
        if (b.ph < (rage ? 4 : 3)) return;
      }
      if (b.mt <= 0) {
        b.mode = 'roam'; b.mt = (rage ? 0.8 : 1.5) + this.r(0, 0.6);
        if (this.enemies.length < 60 && this.rng() < 0.5) for (let i = 0; i < 3 + b.n; i++) { const a = this.r(0, TAU); this.add(b.n ? 'spear' : 'wolf', b.x + Math.cos(a) * 130, b.y + Math.sin(a) * 130); }
      }
    }

    director(dt) {
      const p = this.p;
      if (this.bossAt > 0) { this.bossAt -= dt; if (this.bossAt <= 0) this.spawnBoss(this.bossN); }
      this.spawnT -= dt; if (this.spawnT > 0) return;
      this.spawnT = this.gate ? 1.4 : Math.max(0.28, 0.75 - p.level * 0.03);
      const free = this.enemies.filter((e) => !e.still && !e.boss && e.type !== 'sheep').length, sheep = this.enemies.filter((e) => e.type === 'sheep').length;
      const D = 720 / FD.STAGES[p.stage].zoom * 1.05;
      const at = () => { for (let k = 0; k < 12; k++) { const a = this.r(0, TAU), x = p.x + Math.cos(a) * D, y = p.y + Math.sin(a) * D; if (x > 40 && y > 40 && x < FD.W - 40 && y < FD.W - 40) return [x, y]; } return null; };
      if (sheep < 6) { const q = at(); if (q) this.add('sheep', q[0], q[1]); }
      if (free >= (this.gate ? 7 : Math.min(38, 7 + p.level * 1.9))) return;
      const W = FD.WAVES[p.stage]; let s = 0; for (const k in W) s += W[k];
      let v = this.rng() * s, type = 'wolf'; for (const k in W) { v -= W[k]; if (v <= 0) { type = k; break; } }
      const q = at(); if (!q) return;
      const n = type === 'wolf' ? 3 : type === 'spear' ? 2 : 1;
      for (let i = 0; i < n; i++) this.add(type, clamp(q[0] + this.r(-40, 40), 30, FD.W - 30), clamp(q[1] + this.r(-40, 40), 30, FD.W - 30));
    }
  };
  FD.beamOf = function (p, i) {
    const h = FD.headPose(p, i), x = h.x + Math.cos(h.a) * 16 * p.scale, y = h.y + Math.sin(h.a) * 16 * p.scale, a = p.aim + h.k * 0.1 + Math.sin(p.t * 5 + i * 2) * 0.04;
    return { x, y, a, c: Math.cos(a), s: Math.sin(a), len: 560 + 330 * p.scale, w: 13 * p.scale + 5 };
  };
})();
