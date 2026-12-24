(function () {
  const FD = globalThis.FD, TAU = Math.PI * 2, lerp = (a, b, k) => a + (b - a) * k;
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), memo = {};
  const mix = FD.mix = (a, b, k) => { k = Math.round(k * 20) / 20; const key = a + b + k; if (memo[key]) return memo[key]; const p = rgb(a), q = rgb(b); return memo[key] = '#' + p.map((v, i) => Math.round(lerp(v, q[i], k)).toString(16).padStart(2, '0')).join(''); };

  // tails trail behind in world space; state lives in a render-side map
  const tails = new WeakMap();
  function tailOf(d) {
    const n = d.heads.length >= 2 ? 2 : 1, s = d.scale; let T = tails.get(d);
    if (!T || T.length !== n) { T = []; for (let j = 0; j < n; j++) { const t = []; for (let i = 0; i < 13; i++) t.push({ x: d.x - Math.cos(d.face) * i * 10 * s, y: d.y - Math.sin(d.face) * i * 10 * s }); T.push(t); } tails.set(d, T); }
    const c = Math.cos(d.face), sn = Math.sin(d.face);
    T.forEach((t, j) => {
      const side = n === 1 ? 0 : j ? 1 : -1;
      t[0].x = d.x - c * 28 * s - sn * side * 9 * s; t[0].y = d.y - sn * 28 * s + c * side * 9 * s;
      for (let i = 1; i < t.length; i++) {
        const a0 = d.face + Math.PI - side * 0.3 + Math.sin(d.t * 2.2 - i * 0.45 + j * 1.8) * 0.3, L = 9.5 * s;
        t[i].x = lerp(t[i].x, t[i - 1].x + Math.cos(a0) * L, 0.09); t[i].y = lerp(t[i].y, t[i - 1].y + Math.sin(a0) * L, 0.09);
        const dx = t[i].x - t[i - 1].x, dy = t[i].y - t[i - 1].y, l = Math.hypot(dx, dy) || 1;
        t[i].x = t[i - 1].x + dx / l * L; t[i].y = t[i - 1].y + dy / l * L;
      }
    });
    return T;
  }

  function wingPath(side, S, flap) {
    const pt = (x, y) => [x, y * side * flap], a0 = lerp(2.25, 1.2, S), len = lerp(34, 50, S);
    const sh = [12, 10], w = [sh[0] + Math.cos(a0) * len, sh[1] + Math.sin(a0) * len];
    const an = [lerp(2.85, 1.0, S), lerp(2.92, 1.55, S), lerp(2.98, 2.05, S), lerp(3.04, 2.55, S)], ln = [92, 90, 76, 58];
    const tips = an.map((a, i) => pt(w[0] + Math.cos(a) * ln[i] * lerp(0.62, 1, S), w[1] + Math.sin(a) * ln[i] * lerp(0.62, 1, S)));
    return { sh: pt(sh[0], sh[1]), w: pt(w[0], w[1]), tips, rear: pt(-24, 8) };
  }
  function traceWing(g, W) {
    g.beginPath(); g.moveTo(...W.sh); g.lineTo(...W.w); g.lineTo(...W.tips[0]);
    const pts = W.tips.concat([W.rear]);
    for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i]; g.quadraticCurveTo(lerp((a[0] + b[0]) / 2, W.w[0], 0.3), lerp((a[1] + b[1]) / 2, W.w[1], 0.3), b[0], b[1]); }
    g.closePath();
  }
  function wingState(d) {
    const z = d.z || 0, dash = d.dashT > 0 ? 1 : 0, S = Math.max(z, dash, d.firing || d.beam > 0 ? 0.55 : 0.28 + Math.sin(d.t * 1.5) * 0.04);
    d.ws = lerp(d.ws === undefined ? S : d.ws, d.pose || S, 0.14);
    return { S: d.ws, flap: 1 - Math.abs(Math.sin(d.t * 5.5)) * 0.42 * z - (1 - z) * 0.04 * Math.sin(d.t * 2) };
  }

  FD.dragonShadow = function (g, d) {
    const z = d.z || 0, s = d.scale, w = wingState(d);
    g.save(); g.translate(d.x + 8 * s + z * 46 * s, d.y + 12 * s + z * 64 * s); g.rotate(d.face); g.scale(s, s); g.fillStyle = 'rgba(10,8,25,.27)';
    for (const side of [-1, 1]) { traceWing(g, wingPath(side, w.S, w.flap)); g.fill(); }
    g.beginPath(); g.ellipse(0, 0, 38, 20, 0, 0, TAU); g.fill();
    g.beginPath(); g.ellipse(52, 0, 30, 12 + d.heads.length * 6, 0, 0, TAU); g.fill(); g.restore();
  };

  FD.drawDragon = function (g, d, pal) {
    pal = pal || FD.GOLD;
    const s = d.scale, z = d.z || 0, w = wingState(d), n = d.heads.length, ink = pal.c;
    g.save(); g.lineJoin = g.lineCap = 'round';
    if (z > 0.01) { const k = 1 + z * 0.1; g.translate(d.x, d.y); g.scale(k, k); g.translate(-d.x, -d.y - z * 10 * s); }

    for (const t of tailOf(d)) {
      for (let pass = 0; pass < 2; pass++) for (let i = t.length - 1; i > 0; i--) {
        const r = lerp(11, 2.2, i / 12) * s;
        g.strokeStyle = pass ? mix(pal.a, pal.b, i % 2 ? 0.75 : 0.35) : ink; g.lineWidth = r * 2 + (pass ? 0 : 5 * s);
        g.beginPath(); g.moveTo(t[i - 1].x, t[i - 1].y); g.lineTo(t[i].x, t[i].y); g.stroke();
      }
      const e = t[12], q = t[10], a = Math.atan2(e.y - q.y, e.x - q.x);
      g.save(); g.translate(e.x, e.y); g.rotate(a); g.scale(s, s); g.fillStyle = pal.w; g.strokeStyle = ink; g.lineWidth = 2.4;
      g.beginPath(); g.moveTo(20, 0); g.lineTo(3, 10); g.lineTo(6, 0); g.lineTo(3, -10); g.closePath(); g.fill(); g.stroke(); g.restore();
    }

    g.save(); g.translate(d.x, d.y); g.rotate(d.face); g.scale(s, s);
    const walk = z < 0.5 ? Math.sin(d.t * 11) * Math.min(1, Math.hypot(d.vx || 0, d.vy || 0) / 120) : 0;
    g.fillStyle = pal.b; g.strokeStyle = ink; g.lineWidth = 2.6;
    if (z < 0.6) for (const [x, y, k] of [[17, 19, 1], [17, -19, -1], [-17, 21, -1], [-17, -21, 1]]) {
      g.beginPath(); g.ellipse(x + walk * k * 8, y, 11, 7, 0, 0, TAU); g.fill(); g.stroke();
      g.fillStyle = '#fff3d6'; for (const c of [-4, 0, 4]) { g.beginPath(); g.moveTo(x + walk * k * 8 + 9, y + c - 1.8); g.lineTo(x + walk * k * 8 + 16, y + c); g.lineTo(x + walk * k * 8 + 9, y + c + 1.8); g.fill(); } g.fillStyle = pal.b;
    }
    for (const side of [-1, 1]) {
      const W = wingPath(side, w.S, w.flap);
      const gr = g.createRadialGradient(8, side * 14, 8, 8, side * 20, 145);
      gr.addColorStop(0, mix(pal.w, pal.c, 0.45)); gr.addColorStop(0.45, pal.w); gr.addColorStop(1, mix(pal.w, pal.a, 0.7));
      traceWing(g, W); g.fillStyle = gr; g.fill(); g.strokeStyle = ink; g.lineWidth = 3; g.stroke();
      for (const t of W.tips) { g.strokeStyle = ink; g.lineWidth = 4.4; g.beginPath(); g.moveTo(...W.w); g.lineTo(...t); g.stroke(); g.strokeStyle = pal.b; g.lineWidth = 2; g.stroke(); }
      g.strokeStyle = ink; g.lineWidth = 11; g.beginPath(); g.moveTo(...W.sh); g.lineTo(...W.w); g.stroke(); g.strokeStyle = pal.a; g.lineWidth = 6.5; g.stroke();
      g.fillStyle = '#fff3d6'; g.strokeStyle = ink; g.lineWidth = 1.6; g.beginPath(); g.arc(W.w[0], W.w[1], 4.4, 0, TAU); g.fill(); g.stroke();
    }
    const bg = g.createLinearGradient(0, -22, 0, 22); bg.addColorStop(0, pal.b); bg.addColorStop(0.5, pal.a); bg.addColorStop(1, pal.b);
    g.beginPath(); g.moveTo(-34, 0); g.bezierCurveTo(-30, -20, -6, -20, 8, -19 - n * 1.6); g.bezierCurveTo(26, -20 - n * 2, 32, -10, 32, 0); g.bezierCurveTo(32, 10, 26, 20 + n * 2, 8, 19 + n * 1.6); g.bezierCurveTo(-6, 20, -30, 20, -34, 0); g.closePath();
    g.fillStyle = bg; g.fill(); g.strokeStyle = ink; g.lineWidth = 3; g.stroke();
    g.strokeStyle = mix(pal.b, pal.c, 0.35); g.lineWidth = 1.4;
    for (let i = 0; i < 6; i++) for (const q of [-1, 1]) { g.beginPath(); g.arc(-22 + i * 9, q * 9, 5.5, -1.3, 1.3); g.stroke(); }
    g.fillStyle = pal.w; g.strokeStyle = ink; g.lineWidth = 1.6;
    for (let i = 0; i < 5; i++) { const x = -28 + i * 11, k = 5 + Math.sin(i / 4 * Math.PI) * 3; g.beginPath(); g.moveTo(x - k, 0); g.lineTo(x + k * 0.5, -k * 0.7); g.lineTo(x + k, 0); g.lineTo(x + k * 0.5, k * 0.7); g.closePath(); g.fill(); g.stroke(); }
    g.restore();

    const order = d.heads.map((_, i) => i).sort((a, b) => Math.abs(b - (n - 1) / 2) - Math.abs(a - (n - 1) / 2));
    for (const i of order) neck(g, d, i, pal, ink);
    g.restore();
  };

  function neck(g, d, i, pal, ink) {
    const h = FD.headPose(d, i), s = d.scale, E = FD.EL[d.heads[i]], N = 11, pts = [];
    const L = Math.hypot(h.x - h.x0, h.y - h.y0), a0 = d.face + h.k * 0.75, cx = h.x0 + Math.cos(a0) * L * 0.55, cy = h.y0 + Math.sin(a0) * L * 0.55;
    for (let j = 0; j <= N; j++) { const t = j / N, u = 1 - t, wv = Math.sin(d.t * 3 + j * 0.6 + i * 2) * 1.6 * s * t * u * 3; pts.push([u * u * h.x0 + 2 * u * t * cx + t * t * h.x - Math.sin(h.a) * wv, u * u * h.y0 + 2 * u * t * cy + t * t * h.y + Math.cos(h.a) * wv]); }
    for (let pass = 0; pass < 2; pass++) for (let j = 0; j < N; j++) {
      const t = j / N, r = lerp(11.5, 7.5, t) * s;
      g.strokeStyle = pass ? mix(mix(pal.a, pal.b, j % 2 ? 0.6 : 0.1), E.c, t * 0.4) : ink; g.lineWidth = r * 2 + (pass ? 0 : 5 * s);
      g.lineCap = pass || j === 0 ? 'butt' : 'round';
      g.beginPath(); g.moveTo(...pts[j]); g.lineTo(pts[j + 1][0] + (pts[j + 1][0] - pts[j][0]) * 0.12, pts[j + 1][1] + (pts[j + 1][1] - pts[j][1]) * 0.12); g.stroke();
    }
    g.lineCap = 'round';
    for (let j = 1; j < N; j += 2) { const a = Math.atan2(pts[j + 1][1] - pts[j][1], pts[j + 1][0] - pts[j][0]); g.save(); g.translate(...pts[j]); g.rotate(a); g.scale(s, s); g.fillStyle = E.c; g.strokeStyle = ink; g.lineWidth = 1.3; g.beginPath(); g.moveTo(-6, 0); g.lineTo(2, -3.6); g.lineTo(4, 0); g.lineTo(2, 3.6); g.closePath(); g.fill(); g.stroke(); g.restore(); }

    const open = d.firing || d.beam > 0 ? 1 : d.dashT > 0 ? 0.8 : 0.08 + Math.max(0, Math.sin(d.t * 0.9 + i * 2)) * 0.12;
    const a = d.firing || d.beam > 0 ? h.a + Math.atan2(Math.sin(d.aim - h.a), Math.cos(d.aim - h.a)) * 0.75 : h.a;
    const hs = s * (d.stage === 0 ? 1.35 : 1.08), base = mix(pal.a, E.c, 0.12);
    g.save(); g.translate(h.x, h.y); g.rotate(a); g.scale(hs, hs); g.strokeStyle = ink; g.lineWidth = 2.4;
    for (const q of [-1, 1]) { // horns
      g.fillStyle = '#fff0cc'; g.beginPath(); g.moveTo(-4, q * 7); g.quadraticCurveTo(-16, q * 13, -29, q * 11); g.quadraticCurveTo(-17, q * 7, -8, q * 2); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = E.c; g.beginPath(); g.moveTo(-2, q * 9); g.lineTo(-13, q * 18); g.lineTo(-7, q * 8); g.closePath(); g.fill(); g.stroke();
    }
    if (open > 0.3) { g.fillStyle = '#4a0f1c'; g.beginPath(); g.moveTo(2, -8); g.lineTo(26, -9 * open); g.lineTo(26, 9 * open); g.lineTo(2, 8); g.closePath(); g.fill(); g.fillStyle = E.hi; g.beginPath(); g.arc(17, 0, 6.5 * open, 0, TAU); g.fill(); }
    for (const q of [-1, 1]) { // the two jaws part sideways so the open mouth reads from above
      g.save(); g.translate(2, q * 1); g.rotate(q * open * 0.3); g.fillStyle = base;
      g.beginPath(); g.moveTo(-10, 0); g.quadraticCurveTo(-9, q * 11, 1, q * 11); g.quadraticCurveTo(12, q * 9, 25, q * 5.5); g.quadraticCurveTo(29, q * 2, 25, 0); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = '#fff'; if (open > 0.3) for (const x of [12, 17, 22]) { g.beginPath(); g.moveTo(x - 2, 0); g.lineTo(x, -q * 4); g.lineTo(x + 2, 0); g.fill(); }
      g.fillStyle = ink; g.beginPath(); g.arc(23, q * 3, 1.2, 0, TAU); g.fill(); g.restore();
    }
    g.fillStyle = base; g.beginPath(); g.ellipse(-3, 0, 9.5, 8.5, 0, 0, TAU); g.fill();
    g.fillStyle = E.c; g.lineWidth = 1.4; g.beginPath(); g.moveTo(9, 0); g.lineTo(-3, -4.5); g.lineTo(-12, 0); g.lineTo(-3, 4.5); g.closePath(); g.fill(); g.stroke();
    for (const q of [-1, 1]) { g.fillStyle = ink; g.beginPath(); g.ellipse(4, q * 7.4, 5, 3.4, q * 0.35, 0, TAU); g.fill(); g.fillStyle = E.hi; g.beginPath(); g.ellipse(4.6, q * 7.4, 3.5, 2.3, q * 0.35, 0, TAU); g.fill(); g.fillStyle = '#1a0a10'; g.beginPath(); g.ellipse(5.4, q * 7.4, 1, 2.1, 0, 0, TAU); g.fill(); }
    g.restore();
  }
})();
