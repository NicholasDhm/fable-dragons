(function () {
  const FD = globalThis.FD, TAU = Math.PI * 2, EL = FD.EL;
  const GROUND = { hub: ['#7fbf63', '#6fae58'], fire: ['#7a4038', '#66332f'], ice: ['#cfe6f2', '#b5d3e6'], bolt: ['#c9a950', '#b4923f'] };
  const TREE = { hub: ['#3f8f4f', '#5fb562'], fire: ['#3a2224', '#d2562c'], ice: ['#4f93ab', '#e8f7ff'], bolt: ['#8a6a1e', '#f0cf55'] };
  const ROCK = { hub: ['#7b8290', '#a5acb8'], fire: ['#3b2630', '#6b4048'], ice: ['#6fa9cd', '#c9ecff'], bolt: ['#75613c', '#b79c63'] };
  let g, map, decals, glow = {}, parts = [], arcs = [], texts = [], rings = [], scars = [], amb = [];
  const R = FD.R = { shake: 0, cam: { x: FD.W / 2, y: FD.W / 2, z: 1 }, w: 1, h: 1 };

  R.init = function (ctx) {
    g = ctx;
    const M = 520, k = FD.W / M; map = document.createElement('canvas'); map.width = map.height = M;
    const m = map.getContext('2d');
    for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) { const c = GROUND[FD.biome(x * k, y * k)]; m.fillStyle = Math.sin(x / 9 + Math.sin(y / 13) * 2) + Math.cos(y / 11 + x / 23) > 0.35 ? c[1] : c[0]; m.fillRect(x, y, 1, 1); }
    const b = document.createElement('canvas'); b.width = b.height = M; const q = b.getContext('2d'); q.filter = 'blur(2px)'; q.drawImage(map, 0, 0); R.map = map; R.ground = b;
    decals = []; for (let i = 0; i < 2600; i++) { const x = Math.random() * FD.W, y = Math.random() * FD.W; decals.push({ x, y, b: FD.biome(x, y), v: Math.random(), a: Math.random() * 6 }); }
    for (const e of FD.ELS.concat('white', 'heal')) {
      const c = document.createElement('canvas'); c.width = c.height = 64; const t = c.getContext('2d'), G = t.createRadialGradient(32, 32, 0, 32, 32, 32), E = EL[e] || (e === 'heal' ? { hi: '#eaffd8', c: '#6fe06a', lo: '#1f8a3f' } : { hi: '#ffffff', c: '#dfe6ff', lo: '#8890b0' });
      G.addColorStop(0, E.hi); G.addColorStop(0.35, E.c); G.addColorStop(1, E.lo + '00'); t.fillStyle = G; t.fillRect(0, 0, 64, 64); glow[e] = c;
    }
    const fc = document.createElement('canvas'); fc.width = fc.height = 64; const ft = fc.getContext('2d'), fg = ft.createRadialGradient(32, 32, 0, 32, 32, 32); fg.addColorStop(0, '#ffb03c'); fg.addColorStop(0.4, '#f4511e'); fg.addColorStop(1, '#a8290f00'); ft.fillStyle = fg; ft.fillRect(0, 0, 64, 64); glow.flame = fc;
  };
  R.kit = { get arcs() { return arcs; }, blob: (...a) => blob(...a), burst: (...a) => burst(...a), ring: (...a) => ring(...a), text: (...a) => text(...a), scar: (...a) => scar(...a), zig: (...a) => zig(...a) };
  R.reset = function () { parts = []; arcs = []; texts = []; rings = []; scars = []; amb = []; R.shake = 0; };
  const blob = (e, x, y, r, a) => { g.globalAlpha = a; g.drawImage(glow[e], x - r, y - r, r * 2, r * 2); };
  const burst = (x, y, n, v, o) => { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, q = v * (0.3 + Math.random() * 0.8); parts.push(Object.assign({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q, l: 0.5 + Math.random() * 0.4, m: 0.9, r: 3 + Math.random() * 4 }, o)); } if (parts.length > 900) parts.splice(0, parts.length - 900); };
  const ring = (x, y, r, c, l) => rings.push({ x, y, r, c, l: l || 0.45, m: l || 0.45 });
  const text = (x, y, s, c, z) => texts.push({ x, y, s, c, z: z || 18, l: 0.9 });
  const scar = (x, y, r) => { scars.push({ x, y, r, l: 14 }); if (scars.length > 50) scars.shift(); };

  R.event = function (e, sim) {
    const E = EL[e.el], z = R.cam.z;
    if (e.t === 'arc') arcs.push({ pts: e.pts, w: e.w, l: 0.13, el: 'bolt' });
    else if (e.t === 'kill') { burst(e.x, e.y, e.type === 'hut' || e.type === 'tower' ? 26 : 9, 190, { c: e.type === 'hut' || e.type === 'tower' ? '#8d6748' : '#e8dcc8' }); burst(e.x, e.y, 6, 130, { gl: e.el }); if (e.r > 28) { R.shake += 5; scar(e.x, e.y, 46); ring(e.x, e.y, 90, '#fff3d6'); } }
    else if (e.t === 'react') { ring(e.x, e.y, e.r, '#ffffff'); burst(e.x, e.y, 16, 330, { gl: e.name === 'Vapor' ? 'white' : 'bolt', r: 10 }); text(e.x, e.y - 26, e.name + '!', e.name === 'Vapor' ? '#ffffff' : '#fff0a0', 20 / z); R.shake += 2.5; }
    else if (e.t === 'freeze') burst(e.x, e.y, 8, 120, { c: '#eafaff' });
    else if (e.t === 'bite') { burst(e.x, e.y, 6, 230, { c: '#fff' }); R.shake += 2; }
    else if (e.t === 'crush') { burst(e.x, e.y, 14, 210, { c: e.kind === 'tree' ? TREE[e.b][1] : ROCK[e.b][1] }); R.shake += 1.5; }
    else if (e.t === 'quake') { ring(e.x, e.y, e.r, '#fff3d6', 0.5); burst(e.x, e.y, 26, e.r * 1.6, { c: '#cbb796', r: 8 }); scar(e.x, e.y, e.r * 0.45); R.shake += 9; }
    else if (e.t === 'zone') { ring(e.x, e.y, e.r, E.c, 0.35); burst(e.x, e.y, 9, 210, { gl: e.el, r: 13 }); scar(e.x, e.y, e.r * 0.6); R.shake += 2; }
    else if (e.t === 'evolve') { burst(e.x, e.y, 90, 720, { gl: e.el, r: 18 }); ring(e.x, e.y, 520, E.hi, 0.8); R.shake += 20; }
    else if (e.t === 'bossdown') { burst(e.x, e.y, 120, 640, { gl: e.el, r: 22 }); ring(e.x, e.y, 640, '#fff', 1); R.shake += 26; }
    else if (e.t === 'hurt') { text(e.x, e.y - 40, '-' + Math.round(e.dmg), '#fff', 17 / z); R.shake += 5; }
    else if (e.t === 'eat' && e.heal) burst(sim.p.x, sim.p.y, 5, 80, { gl: 'heal', r: 8 });
    else if (e.t === 'block' && Math.random() < 0.3) burst(e.x, e.y, 2, 170, { c: '#fff' });
    else if (e.t === 'nova') ring(e.x, e.y, 170, E.c, 0.4);
    else if (e.t === 'judge') { R.shake += 14; ring(e.x, e.y, 380, '#ffe28a', 0.6); }
    else if (e.t === 'level') { ring(sim.p.x, sim.p.y, 150, '#ffe28a', 0.6); }
    R.powerEvent(e, sim);
    R.shake = Math.min(R.shake, 26);
  };

  R.tick = function (dt) {
    for (const p of parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - 3 * dt; p.vy *= 1 - 3 * dt; p.l -= dt; } parts = parts.filter((p) => p.l > 0);
    for (const L of [arcs, texts, rings, scars]) { for (const q of L) q.l -= dt; for (let i = L.length - 1; i >= 0; i--) if (L[i].l <= 0) L.splice(i, 1); }
    for (const t of texts) t.y -= 34 * dt; R.shake *= Math.pow(0.002, dt);
  };

  function zig(pts, w, el, j) {
    const out = [];
    for (let i = 1; i < pts.length; i++) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i], L = Math.hypot(bx - ax, by - ay) || 1, n = Math.max(2, Math.ceil(L / (26 * w))); for (let k = i > 1 ? 1 : 0; k <= n; k++) { const o = k === 0 || k === n ? 0 : (Math.random() - 0.5) * (j || 24) * w; out.push([ax + (bx - ax) * k / n - (by - ay) / L * o, ay + (by - ay) * k / n + (bx - ax) / L * o]); } }
    g.lineJoin = 'round'; g.lineCap = 'round';
    for (const [c, lw] of [[EL[el].c, 9], [EL[el].hi, 3.4]]) { g.strokeStyle = c; g.lineWidth = lw * w; g.beginPath(); out.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke(); }
  }

  function drawObs(o) {
    if (o.kind === 'tree') {
      const c = TREE[o.b], r = o.r; g.fillStyle = 'rgba(10,8,25,.22)'; g.beginPath(); g.ellipse(o.x + 9, o.y + 12, r * 1.25, r * 1.1, 0, 0, TAU); g.fill();
      for (let k = 0; k < 3; k++) { const q = r * (1.3 - k * 0.38); g.fillStyle = FD.mix(c[0], c[1], k / 2); g.beginPath(); for (let i = 0; i < 16; i++) { const a = i * TAU / 16 + o.v * 6 + k * 0.4, m = q * (i % 2 ? 0.78 : 1); g.lineTo(o.x - k * 2 + Math.cos(a) * m, o.y - k * 3 + Math.sin(a) * m); } g.closePath(); g.fill(); }
    } else {
      const c = ROCK[o.b]; for (const [q, col, dx, dy] of [[1.05, 'rgba(10,8,25,.22)', 9, 11], [1, c[0], 0, 0], [0.62, c[1], -4, -6]]) { g.fillStyle = col; g.beginPath(); for (let i = 0; i < 7; i++) { const a = i * TAU / 7 + o.v * 6, m = o.r * q * (0.82 + 0.25 * Math.abs(Math.sin(i * 3.7 + o.v * 9))); g.lineTo(o.x + dx + Math.cos(a) * m, o.y + dy + Math.sin(a) * m); } g.closePath(); g.fill(); }
    }
  }

  const CLOAK = { spear: '#8f6b4a', archer: '#4f7a4b', mage: '#5b4a99', knight: '#8b95a8', hunter: '#3b3444', ballista: '#7a5636' };
  function drawEnemy(e) {
    const ink = '#2b1d25', E = EL[e.el], tell = e.wind > 0;
    g.save(); g.translate(e.x, e.y); g.lineJoin = 'round';
    if (e.type === 'skull') { g.restore(); const d = e.d ||= { heads: [e.el], scale: 0.95, z: 1, stage: 1, t: 0, vx: 0, vy: 0 }; d.x = e.x; d.y = e.y; d.t = e.t; d.face = d.aim = e.a; d.firing = tell; FD.dragonShadow(g, d); FD.drawDragon(g, d, FD.BOSSES[2].pal); bar(e); return; }
    if (e.type === 'hut' || e.type === 'tower') {
      const r = e.r, sq = e.type === 'tower'; const ha = (e.id % 4) * 0.4 - 0.6; g.fillStyle = 'rgba(10,8,25,.25)'; g.save(); g.translate(9, 13); if (sq) { g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); } else { g.rotate(ha); g.fillRect(-r, -r * 0.8, r * 2, r * 1.6); } g.restore(); g.strokeStyle = ink; g.lineWidth = 3;
      if (!sq) { g.rotate(ha); g.fillStyle = '#c25b41'; g.fillRect(-r, -r * 0.8, r * 2, r * 0.8); g.fillStyle = '#9a4231'; g.fillRect(-r, 0, r * 2, r * 0.8); g.strokeRect(-r, -r * 0.8, r * 2, r * 1.6); g.beginPath(); g.moveTo(-r, 0); g.lineTo(r, 0); g.stroke(); g.lineWidth = 1; for (let i = -2; i < 3; i++) { g.beginPath(); g.moveTo(i * r / 2.6, -r * 0.8); g.lineTo(i * r / 2.6, r * 0.8); g.stroke(); } g.fillStyle = '#6b5a55'; g.fillRect(r * 0.35, -r * 0.55, 12, 12); }
      else { g.fillStyle = '#8f8a94'; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); g.stroke(); g.fillStyle = '#6a6572'; g.beginPath(); g.arc(0, 0, r * 0.68, 0, TAU); g.fill(); g.stroke(); g.fillStyle = '#b5b0ba'; for (let i = 0; i < 8; i++) { g.save(); g.rotate(i * TAU / 8); g.fillRect(r * 0.72, -5, r * 0.32, 10); g.restore(); } g.fillStyle = E.c; g.beginPath(); g.arc(0, 0, 9, 0, TAU); g.fill(); g.stroke(); }
      if (e.flash > 0) { g.globalAlpha = 0.5; g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); }
      g.restore(); bar(e); return;
    }
    if (e.type === 'ballista' && tell) { g.save(); g.rotate(e.a); g.globalAlpha = 0.25 + 0.5 * (1 - e.wind / 1.3); g.strokeStyle = '#ff4a4a'; g.lineWidth = 3; g.setLineDash([16, 10]); g.beginPath(); g.moveTo(30, 0); g.lineTo(900, 0); g.stroke(); g.restore(); }
    g.fillStyle = 'rgba(10,8,25,.25)'; g.beginPath(); g.ellipse(5, 7, e.r * 1.15, e.r, 0, 0, TAU); g.fill();
    g.rotate(e.a); g.strokeStyle = ink; g.lineWidth = 2.4; const st = Math.sin(e.t * 13), wl = e.flash > 0;
    if (e.type === 'sheep' || e.type === 'wolf') {
      const s = e.type === 'sheep', c = wl ? '#fff' : s ? '#fbf6ea' : FD.mix('#6b6f80', E.c, 0.18), lunge = tell ? -5 : 0;
      g.fillStyle = s ? '#4a3a3a' : '#4c4f5e'; for (const [x, y, k] of [[8, 8, 1], [8, -8, -1], [-9, 8, -1], [-9, -8, 1]]) { g.beginPath(); g.ellipse(x + st * k * 4, y, 5, 3, 0, 0, TAU); g.fill(); }
      if (!s) { g.fillStyle = c; g.beginPath(); g.moveTo(-14, -4); g.quadraticCurveTo(-26, st * 5, -31, st * 7); g.quadraticCurveTo(-24, 5, -14, 4); g.closePath(); g.fill(); g.stroke(); }
      g.fillStyle = c; g.beginPath(); if (s) for (let i = 0; i < 9; i++) { const a = i * TAU / 9; g.arc(Math.cos(a) * 9, Math.sin(a) * 7, 5, a - 1, a + 1); } else g.ellipse(-1 + lunge, 0, 17, 9, 0, 0, TAU); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = s ? '#4a3a3a' : c; g.beginPath(); if (s) g.ellipse(15, 0, 6, 5, 0, 0, TAU); else { g.moveTo(28 + lunge, 0); g.lineTo(18 + lunge, -7); g.lineTo(10 + lunge, -10); g.lineTo(11 + lunge, 0); g.lineTo(10 + lunge, 10); g.lineTo(18 + lunge, 7); } g.closePath(); g.fill(); g.stroke();
      if (!s) { g.fillStyle = tell ? '#ff4a4a' : E.hi; for (const q of [-1, 1]) { g.beginPath(); g.arc(18 + lunge, q * 3.6, 1.8, 0, TAU); g.fill(); } }
    } else if (e.type === 'ballista') {
      g.fillStyle = wl ? '#fff' : '#7a5636'; g.fillRect(-20, -15, 36, 30); g.strokeRect(-20, -15, 36, 30); g.fillStyle = '#4b3524'; for (const y of [-19, 13]) for (const x of [-18, 4]) { g.fillRect(x, y, 13, 6); }
      const k = tell ? 10 : 2; g.strokeStyle = ink; g.lineWidth = 7; g.beginPath(); g.moveTo(2 - k, -29); g.quadraticCurveTo(26, 0, 2 - k, 29); g.stroke(); g.strokeStyle = '#c79a5a'; g.lineWidth = 3.5; g.stroke(); g.strokeStyle = '#eee'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(2 - k, -29); g.lineTo(-10 - k * 0.6, 0); g.lineTo(2 - k, 29); g.stroke(); g.fillStyle = '#dfe4ee'; g.fillRect(-10 - k * 0.6, -2.4, 42, 4.8);
    } else {
      const r = e.r, c = wl ? '#fff' : CLOAK[e.type];
      g.fillStyle = '#3b2a2a'; g.beginPath(); g.ellipse(st * 5, r * 0.55, 6, 4, 0, 0, TAU); g.ellipse(-st * 5, -r * 0.55, 6, 4, 0, 0, TAU); g.fill();
      g.fillStyle = c; g.beginPath(); g.ellipse(-2, 0, r * 0.82, r * 1.08, 0, 0, TAU); g.fill(); g.stroke();
      g.fillStyle = E.c; g.beginPath(); g.ellipse(-r * 0.62, 0, 4, r * 0.7, 0, 0, TAU); g.fill(); g.lineWidth = 1.6; g.stroke(); g.lineWidth = 2.4;
      const w = tell ? -8 : 0;
      if (e.type === 'spear') { g.strokeStyle = ink; g.lineWidth = 6; g.beginPath(); g.moveTo(-14 + w, 11); g.lineTo(38 + w, 11); g.stroke(); g.strokeStyle = '#b98a55'; g.lineWidth = 3; g.stroke(); g.fillStyle = tell ? '#ff7a6a' : '#e9eef6'; g.strokeStyle = ink; g.lineWidth = 1.6; g.beginPath(); g.moveTo(50 + w, 11); g.lineTo(37 + w, 6); g.lineTo(37 + w, 16); g.closePath(); g.fill(); g.stroke(); }
      if (e.type === 'archer' || e.type === 'hunter') { const col = e.type === 'hunter' ? '#c8ccd8' : '#b98a55'; g.strokeStyle = ink; g.lineWidth = 6; g.beginPath(); g.arc(4, 0, 17, -1.1, 1.1); g.stroke(); g.strokeStyle = col; g.lineWidth = 3; g.stroke(); g.strokeStyle = tell ? '#ff7a6a' : '#eee'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(12, -15); g.lineTo(tell ? 0 : 12, 0); g.lineTo(12, 15); g.stroke(); }
      if (e.type === 'mage') { g.strokeStyle = ink; g.lineWidth = 5; g.beginPath(); g.moveTo(-10, 13); g.lineTo(24, 13); g.stroke(); g.strokeStyle = '#a07a4a'; g.lineWidth = 2.6; g.stroke(); blob(e.el, 26, 13, tell ? 20 : 11, 1); }
      if (e.type === 'knight') { g.fillStyle = '#dfe6f2'; g.strokeStyle = ink; g.lineWidth = 2; g.fillRect(4 + w, 12, 38, 5); g.strokeRect(4 + w, 12, 38, 5); g.fillStyle = E.c; g.beginPath(); g.moveTo(14, -19); g.quadraticCurveTo(27, -3, 14, 12); g.lineTo(9, 10); g.lineTo(9, -17); g.closePath(); g.fill(); g.lineWidth = 2.6; g.stroke(); }
      g.strokeStyle = ink; g.lineWidth = 2; g.fillStyle = e.type === 'knight' ? '#c3cbdb' : e.type === 'mage' ? '#46387c' : e.type === 'hunter' ? '#1f1b28' : e.type === 'spear' ? '#a9b0be' : '#3f6340'; g.beginPath(); g.arc(1, 0, r * 0.56, 0, TAU); g.fill(); g.stroke();
      if (e.type === 'mage') { g.fillStyle = '#6a58b0'; g.beginPath(); g.moveTo(-17, 0); g.lineTo(2, -7); g.lineTo(2, 7); g.closePath(); g.fill(); g.stroke(); } if (e.type === 'hunter') { g.fillStyle = '#ff4a5e'; g.beginPath(); g.arc(5, -3, 1.8, 0, TAU); g.arc(5, 3, 1.8, 0, TAU); g.fill(); } if (e.type === 'knight') { g.fillStyle = ink; g.fillRect(5, -5, 2.4, 10); }
    }
    g.restore();
    if (e.freeze > 0) { g.save(); g.translate(e.x, e.y); g.globalAlpha = 0.62; g.fillStyle = '#bfeeff'; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); for (let i = 0; i < 7; i++) { const a = i * TAU / 7 + e.id, m = e.r * (i % 2 ? 1.25 : 1.6); g.lineTo(Math.cos(a) * m, Math.sin(a) * m); } g.closePath(); g.fill(); g.stroke(); g.restore(); }
    if (e.burn > 0 && Math.random() < 0.25) parts.push({ x: e.x + (Math.random() - 0.5) * e.r, y: e.y, vx: 0, vy: -70, l: 0.4, m: 0.4, r: 9, gl: 'fire' });
    bar(e);
  }
  function bar(e) { if (e.hp >= e.maxHp || e.maxHp < 40) return; const w = Math.max(30, e.r * 1.8), y = e.y - e.r - 16; g.fillStyle = 'rgba(20,12,24,.75)'; g.fillRect(e.x - w / 2 - 1.5, y - 1.5, w + 3, 7); g.fillStyle = '#ff6b5e'; g.fillRect(e.x - w / 2, y, w * Math.max(0, e.hp / e.maxHp), 4); }

  function drawShot(s) {
    const a = Math.atan2(s.vy, s.vx);
    if (s.kind === 'orb' || s.kind === 'breath') { g.save(); g.globalCompositeOperation = 'lighter'; blob(s.el, s.x, s.y, s.r * 2.6, 0.9); g.restore(); g.fillStyle = EL[s.el].hi; g.strokeStyle = EL[s.el].lo; g.lineWidth = 2.5; g.beginPath(); g.arc(s.x, s.y, s.r * 0.62, 0, TAU); g.fill(); g.stroke(); return; }
    g.save(); g.translate(s.x, s.y); g.rotate(a);
    if (s.kind === 'net') { g.rotate(s.life * 9); g.strokeStyle = '#f3ead2'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, s.r, 0, TAU); for (let i = -1; i < 2; i++) { g.moveTo(-14, i * 7); g.lineTo(14, i * 7); g.moveTo(i * 7, -14); g.lineTo(i * 7, 14); } g.stroke(); }
    else { const k = s.kind === 'bolt' ? 1.9 : 1; g.strokeStyle = '#2b1d25'; g.lineWidth = 5 * k; g.beginPath(); g.moveTo(-16 * k, 0); g.lineTo(9 * k, 0); g.stroke(); g.strokeStyle = '#fff3d6'; g.lineWidth = 2.4 * k; g.stroke(); g.fillStyle = '#ff5a4a'; g.beginPath(); g.moveTo(16 * k, 0); g.lineTo(6 * k, -5 * k); g.lineTo(6 * k, 5 * k); g.fill(); }
    g.restore();
  }

  R.world = function (sim, dt, aim) {
    const p = sim.p, c = R.cam, W = R.w, H = R.h, base = Math.min(W / 1440, H / 810) * 1.0, S = FD.STAGES;
    let tz = S[p.stage].zoom * base; if (sim.evo) tz *= 1.18; if (sim.boss) tz *= 0.86; if (p.beam > 0) tz *= 0.9;
    if (!R.snap) { const k = 1 - Math.pow(0.02, dt); c.z += (tz - c.z) * k; const kk = 1 - Math.pow(0.001, dt), ox = sim.evo || !aim ? 0 : (aim.x - W / 2) * 0.16 / c.z, oy = sim.evo || !aim ? 0 : (aim.y - H / 2) * 0.16 / c.z; c.x += (p.x + ox - c.x) * kk; c.y += (p.y + oy - c.y) * kk; } else { c.z = tz; c.x = p.x; c.y = p.y; R.snap = false; }
    const sx = (Math.random() - 0.5) * R.shake, sy = (Math.random() - 0.5) * R.shake;
    g.save(); g.fillStyle = '#1a2436'; g.fillRect(0, 0, W, H); g.translate(W / 2 + sx, H / 2 + sy); g.scale(c.z, c.z); g.translate(-c.x, -c.y);
    const vx = W / 2 / c.z + 80, vy = H / 2 / c.z + 80, see = (o, m) => Math.abs(o.x - c.x) < vx + (m || 0) && Math.abs(o.y - c.y) < vy + (m || 0);
    g.imageSmoothingEnabled = true; g.drawImage(R.ground, 0, 0, FD.W, FD.W); g.strokeStyle = '#f3ead2'; g.lineWidth = 10; g.strokeRect(0, 0, FD.W, FD.W);
    for (const d of decals) if (see(d)) {
      if (d.b === 'hub') { g.strokeStyle = '#5a9a4a'; g.lineWidth = 2.4; g.beginPath(); for (const k of [-4, 0, 4]) { g.moveTo(d.x + k, d.y); g.lineTo(d.x + k * 2, d.y - 8 - d.v * 5); } g.stroke(); if (d.v > 0.8) { g.fillStyle = d.v > 0.9 ? '#fff' : '#ffd35a'; g.beginPath(); g.arc(d.x + 9, d.y - 5, 3.4, 0, TAU); g.fill(); } }
      else if (d.b === 'fire') { g.strokeStyle = d.v > 0.6 ? '#ff7a35' : '#4d2526'; g.lineWidth = d.v > 0.6 ? 3 : 2; g.beginPath(); g.moveTo(d.x, d.y); g.lineTo(d.x + Math.cos(d.a) * 16, d.y + Math.sin(d.a) * 16); g.lineTo(d.x + Math.cos(d.a + 0.7) * 32, d.y + Math.sin(d.a + 0.7) * 32); g.stroke(); }
      else if (d.b === 'ice') { g.fillStyle = d.v > 0.5 ? 'rgba(255,255,255,.75)' : 'rgba(120,175,210,.4)'; g.beginPath(); g.ellipse(d.x, d.y, 9 + d.v * 22, 4 + d.v * 6, 0, 0, TAU); g.fill(); }
      else { g.strokeStyle = d.v > 0.7 ? '#f3da7c' : '#96782c'; g.lineWidth = 2.2; g.beginPath(); for (const k of [-6, -2, 2, 6]) { g.moveTo(d.x + k, d.y); g.lineTo(d.x + k * 1.6 + 4, d.y - 14); } g.stroke(); }
    }
    for (const s of scars) if (see(s, 200)) { g.globalAlpha = Math.min(0.3, s.l * 0.06); g.fillStyle = '#1d1218'; g.beginPath(); g.ellipse(s.x, s.y, s.r, s.r * 0.85, 0, 0, TAU); g.fill(); } g.globalAlpha = 1;
    R.under(g, sim);
    for (const z of sim.zones) { const k = z.t / z.dur; g.fillStyle = EL[z.el].c; g.globalAlpha = 0.22; g.beginPath(); g.arc(z.x, z.y, z.r, 0, TAU); g.fill(); g.globalAlpha = 0.45; g.beginPath(); g.arc(z.x, z.y, z.r * k, 0, TAU); g.fill(); g.globalAlpha = 1; g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.arc(z.x, z.y, z.r, 0, TAU); g.stroke(); }
    const b = sim.boss;
    if (b && b.mode === 'charge' && !b.ph) { g.save(); g.translate(b.x, b.y); g.rotate(b.lock); g.globalAlpha = 0.22 + 0.2 * Math.sin(b.t * 30); g.fillStyle = '#ff4a4a'; g.fillRect(0, -b.r, 640 + b.n * 50, b.r * 2); g.restore(); }
    for (const o of sim.obs) if (see(o)) { if (o.kind === 'rock') drawObs(o); else if (o.kind === 'ice') R.ice(g, o); }
    for (const o of sim.orbs) if (see(o)) { const h = o.heal && !o.xp ? 'heal' : o.el, y = o.y + Math.sin(o.t * 5) * 2, r = 5 + o.xp * 0.9; g.save(); g.globalCompositeOperation = 'lighter'; blob(h, o.x, y, r * 3, 0.65); g.restore(); g.fillStyle = h === 'heal' ? '#9cf28a' : EL[h].c; g.strokeStyle = '#fff'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(o.x, y - r * 1.3); g.lineTo(o.x + r, y); g.lineTo(o.x, y + r * 1.3); g.lineTo(o.x - r, y); g.closePath(); g.fill(); g.stroke(); }
    for (const e of sim.enemies) if (!e.boss && see(e, e.type === 'ballista' ? 500 : 0)) drawEnemy(e);
    FD.dragonShadow(g, p); if (b) FD.dragonShadow(g, b);
    const drawP = () => { if (sim.over === 'dead') return; if (p.inv > 0.4 && !sim.evo && Math.floor(p.t * 14) % 2) g.globalAlpha = 0.7; FD.drawDragon(g, p); g.globalAlpha = 1; if (p.net > 0) { g.strokeStyle = '#f3ead2'; g.lineWidth = 3; g.beginPath(); for (let i = -2; i < 3; i++) { const q = i * p.r * 0.5; g.moveTo(p.x - p.r * 1.4, p.y + q); g.lineTo(p.x + p.r * 1.4, p.y + q); g.moveTo(p.x + q, p.y - p.r * 1.4); g.lineTo(p.x + q, p.y + p.r * 1.4); } g.stroke(); } };
    if (p.z < 0.5) drawP();
    for (const o of sim.obs) if (o.kind === 'tree' && see(o)) { const near = Math.hypot(o.x - p.x, o.y - p.y) < o.r + p.r * 2; if (near) g.globalAlpha = 0.6; drawObs(o); g.globalAlpha = 1; }
    if (b) { if (b.enter > 0) { g.save(); g.globalAlpha = 1 - b.enter / 2.2; FD.drawDragon(g, b, b.pal); g.restore(); } else FD.drawDragon(g, b, b.pal); if (b.freeze > 0) { g.save(); g.globalCompositeOperation = 'lighter'; blob('ice', b.x, b.y, b.r * 2.6, 0.7); g.restore(); } }
    if (p.z >= 0.5) drawP();
    for (const s of sim.shots) if (see(s)) drawShot(s);

    for (const f of sim.breath) if (f.el === 'fire') blob('flame', f.x, f.y, f.r * 1.8, 0.75 * Math.min(1, f.life / f.max * 2));
    g.globalAlpha = 1; g.save(); g.globalCompositeOperation = 'lighter';
    for (const f of sim.breath) if (f.el === 'fire' && f.life / f.max > 0.55) blob('flame', f.x, f.y, f.r * 0.8, 0.45);
    g.globalAlpha = 1; for (const a of arcs) { g.globalAlpha = Math.min(1, a.l * 9); zig(a.pts, a.w, 'bolt'); }
    for (const q of parts) if (q.gl) blob(q.gl, q.x, q.y, q.r * 2.2 * (0.4 + q.l / q.m), Math.min(1, q.l * 2.2));
    g.restore(); g.globalAlpha = 1;
    for (const f of sim.breath) if (f.el === 'ice') { g.save(); g.translate(f.x, f.y); g.rotate(Math.atan2(f.vy, f.vx)); const r = f.r; g.fillStyle = '#bdeeff'; g.strokeStyle = '#2f86bd'; g.lineWidth = 2; g.beginPath(); g.moveTo(r * 2, 0); g.lineTo(0, -r * 0.7); g.lineTo(-r * 1.8, 0); g.lineTo(0, r * 0.7); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(r * 1.6, 0); g.lineTo(0, -r * 0.4); g.lineTo(-r, 0); g.fill(); g.restore(); }
    if (p.beam > 0 && !sim.over) {
      const k = Math.min(1, (2.6 - p.beam) * 5, p.beam * 4);
      p.heads.forEach((el, i) => {
        const q = FD.beamOf(p, i), x2 = q.x + q.c * q.len, y2 = q.y + q.s * q.len, w = q.w * 2 * k * (0.9 + Math.random() * 0.2);
        g.save(); g.lineCap = 'round'; for (const [c, m, a] of [[EL[el].c, 1.7, 0.35], [EL[el].c, 1.05, 0.95], [EL[el].hi, 0.42, 1]]) { g.globalAlpha = a; g.strokeStyle = c; g.lineWidth = w * m; g.beginPath(); g.moveTo(q.x, q.y); g.lineTo(x2, y2); g.stroke(); }
        g.globalAlpha = 0.9; zig([[q.x, q.y], [x2, y2]], 0.55 + p.scale * 0.3, el, 95); blob(el, q.x, q.y, w * 1.3, 0.9); blob(el, x2, y2, w * 2, 0.8); g.restore();
      }); R.shake = Math.max(R.shake, 6);
    }
    R.top(g, sim);
    for (const q of parts) if (!q.gl) { g.globalAlpha = Math.min(1, q.l * 3); g.fillStyle = q.c; g.fillRect(q.x - q.r / 2, q.y - q.r / 2, q.r, q.r); }
    for (const q of rings) { const k = 1 - q.l / q.m; g.globalAlpha = 1 - k; g.strokeStyle = q.c; g.lineWidth = 14 * (1 - k) + 2; g.beginPath(); g.arc(q.x, q.y, q.r * (1 - (1 - k) * (1 - k)), 0, TAU); g.stroke(); }
    if (sim.evo) { const t = sim.evo.t; g.save(); g.globalCompositeOperation = 'lighter'; blob(sim.evo.el, p.x, p.y, 130 + Math.sin(t * 20) * 14 + t * 90, Math.min(0.9, t < 1.3 ? t * 0.8 : 1.4 - t * 0.5 < 0 ? 0 : 1.4 - t * 0.5)); g.restore(); }
    g.textAlign = 'center'; g.lineJoin = 'round'; for (const t of texts) { g.globalAlpha = Math.min(1, t.l * 2.5); g.font = `900 ${t.z}px "Trebuchet MS",sans-serif`; g.lineWidth = t.z * 0.28; g.strokeStyle = '#2b1d25'; g.strokeText(t.s, t.x, t.y); g.fillStyle = t.c; g.fillText(t.s, t.x, t.y); }
    g.globalAlpha = 1; g.restore();

    const bi = FD.biome(p.x, p.y); if (amb.length < 60 && bi !== 'hub') amb.push({ x: Math.random() * W, y: bi === 'fire' ? H + 5 : -5, b: bi, v: 0.5 + Math.random(), l: 9 });
    for (const a of amb) { a.l -= dt; if (a.b === 'fire') { a.y -= 60 * a.v * dt; a.x += Math.sin(a.l * 3) * 0.6; g.fillStyle = '#ff9a4a'; } else if (a.b === 'ice') { a.y += 80 * a.v * dt; a.x += 26 * dt; g.fillStyle = '#fff'; } else { a.y += 60 * a.v * dt; a.x += 190 * a.v * dt; g.fillStyle = '#ffe98a'; } g.globalAlpha = 0.7; g.fillRect(a.x, a.y, 2 + a.v * 2, 2 + a.v * 2); } g.globalAlpha = 1; amb = amb.filter((a) => a.l > 0 && a.y > -9 && a.y < H + 9 && a.x < W + 9);
    const v = g.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, W * 0.68); v.addColorStop(0, 'rgba(15,8,30,0)'); v.addColorStop(1, p.flash > 0 || p.hp < p.maxHp * 0.25 ? 'rgba(170,20,30,.55)' : 'rgba(15,8,30,.42)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
  };
})();
