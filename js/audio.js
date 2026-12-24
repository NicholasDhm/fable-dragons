(function () {
  const FD = globalThis.FD, A = FD.A = { muted: false }; let c, out, noise, loops = {}, last = {}, step = 0, next = 0, mus;
  A.start = function () {
    if (c) { c.resume(); return; } const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    c = new AC(); const comp = c.createDynamicsCompressor(); out = c.createGain(); out.gain.value = A.muted ? 0 : 0.5; out.connect(comp); comp.connect(c.destination);
    noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    mus = c.createGain(); mus.gain.value = 0.3; mus.connect(out); next = c.currentTime + 0.1;
    for (const [k, f, q] of [['fire', 520, 0.6], ['bolt', 2600, 5]]) { const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = noise; s.loop = true; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; s.connect(b); b.connect(g); g.connect(out); s.start(); loops[k] = g; }
  };
  A.mute = function () { A.muted = !A.muted; if (out) out.gain.value = A.muted ? 0 : 0.5; };
  function tone(f0, f1, d, v, type, dst, at) { const t = at || c.currentTime, o = c.createOscillator(), g = c.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + d); o.connect(g); g.connect(dst || out); o.start(t); o.stop(t + d); }
  function hiss(f0, f1, d, v, dst, at) { const t = at || c.currentTime, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = noise; b.type = 'lowpass'; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + d); s.connect(b); b.connect(g); g.connect(dst || out); s.start(t, Math.random()); s.stop(t + d); }
  function roar(b, d, v) { for (const k of [1, 1.03, 1.51]) tone(b * k * 1.5, b * k * 0.6, d, v * 0.4, 'sawtooth'); hiss(1500, 200, d, v); }
  A.event = function (e) {
    if (!c) return; const t = c.currentTime, lim = (k, g) => { if (t - (last[k] || 0) < g) return false; last[k] = t; return true; };
    if (e.t === 'kill' && lim('k', 0.05)) { hiss(1400, 120, 0.2, 0.35); tone(190, 60, 0.16, 0.25, 'triangle'); }
    else if (e.t === 'eat' && lim('e', 0.04)) tone(620 + Math.random() * 260, 1200, 0.09, 0.09);
    else if (e.t === 'shard' && lim('s', 0.07)) tone(1900, 900, 0.07, 0.05, 'triangle');
    else if (e.t === 'react' && lim('r', 0.07)) { hiss(3200, 100, 0.35, 0.5); tone(320, 45, 0.3, 0.4, 'square'); }
    else if (e.t === 'dash') hiss(900, 3000, 0.18, 0.3);
    else if (e.t === 'bite') tone(420, 90, 0.1, 0.3, 'square');
    else if (e.t === 'hurt') tone(230, 70, 0.22, 0.45, 'sawtooth');
    else if ((e.t === 'quake' || e.t === 'zone') && lim(e.t, 0.08)) { tone(110, 28, 0.45, e.t === 'zone' ? 0.3 : 0.8); hiss(700, 60, 0.4, 0.4); }
    else if (e.t === 'crush' && lim('c', 0.06)) hiss(900, 200, 0.15, 0.3);
    else if (e.t === 'takeoff') hiss(300, 1400, 0.35, 0.4);
    else if (e.t === 'level') [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.3, 0.14, 'triangle', out, t + i * 0.07));
    else if (e.t === 'pick') tone(700, 1050, 0.14, 0.18, 'triangle');
    else if (e.t === 'evostart') tone(70, 640, 1.3, 0.3, 'sawtooth');
    else if (e.t === 'evolve') roar(120 - e.stage * 22, 1.5, 0.7);
    else if (e.t === 'judge') { roar(75, 2.4, 0.6); tone(900, 180, 2.4, 0.16, 'sawtooth'); }
    else if (e.t === 'omen') tone(55, 50, 2.4, 0.6, 'sawtooth');
    else if (e.t === 'boss') roar(85 - e.n * 14, 1.9, 0.8);
    else if (e.t === 'roar') roar(110, 0.8, 0.35);
    else if (e.t === 'tell') tone(330, 420, 0.25, 0.16, 'square');
    else if (e.t === 'bossdown') { roar(60, 2.4, 0.9); hiss(5000, 60, 1.8, 0.7); }
    else if (e.t === 'dead') roar(90, 1.8, 0.7);
    else if (e.t === 'strike' && lim('st' + e.kind, 0.07)) { if (e.kind === 'sky') { hiss(9000, 300, 0.25, 0.3); tone(1400, 90, 0.16, 0.16, 'sawtooth'); } else if (e.kind === 'geyser') hiss(2600, 700, 0.4, 0.35); else { hiss(1400, 60, 0.5, 0.45); tone(120, 32, 0.4, 0.45); } }
    else if (e.t === 'shatter' || e.t === 'chip' || e.t === 'freeze') { if (lim('ch', 0.06)) { tone(2600, 1300, 0.12, 0.12, 'triangle'); hiss(7000, 2000, 0.14, e.t === 'shatter' ? 0.7 : 0.12); } }
    else if (e.t === 'shield') { tone(400, 1500, 0.4, 0.3, 'triangle'); hiss(8000, 400, 0.3, 0.3); } else if (e.t === 'roarwave') roar(120, 0.7, 0.5); else if (e.t === 'tail') hiss(1600, 300, 0.2, 0.35); else if (e.t === 'devour' && lim('dv', 0.05)) tone(260, 70, 0.14, 0.35, 'square');
    else if (e.t === 'stun') [880, 660, 990].forEach((f, i) => tone(f, f * 0.8, 0.2, 0.2, 'triangle', out, t + i * 0.1)); else if (e.t === 'sever') roar(70, 1.6, 0.9); else if (e.t === 'inhale') hiss(200, 1800, 2.6, 0.7); else if (e.t === 'eclipse') tone(200, 40, 1.4, 0.5, 'sawtooth');
    else if (e.t === 'shot' && lim('sh', 0.08)) tone(e.kind === 'mage' ? 500 : 900, 300, 0.09, 0.07, 'triangle');
  };
  const SC = [0, 3, 5, 7, 10], RT = [38, 38, 34, 36], hz = (n) => 440 * Math.pow(2, (n - 69) / 12);
  A.frame = function (sim) {
    if (!c) return; const p = sim && sim.p, live = p && !sim.pending && !sim.over && !A.paused, f = live && p.firing, b = live && p.beam > 0;
    loops.fire.gain.setTargetAtTime((f && p.heads.includes('fire')) || b ? 0.3 : 0, c.currentTime, 0.05); loops.bolt.gain.setTargetAtTime((f && p.heads.includes('bolt')) || b ? 0.22 : 0, c.currentTime, 0.03);
    if (next < c.currentTime - 0.5) next = c.currentTime + 0.05;
    const boss = sim && sim.boss, d = boss ? 0.125 : 0.155;
    while (next < c.currentTime + 0.15) {
      const s = step % 16, root = RT[(step >> 4) % 4];
      if (s % 8 === 0 || (boss && s % 4 === 0)) tone(120, 38, 0.2, 0.9, 'sine', mus, next); if (s % 8 === 4) hiss(2400, 500, 0.12, 0.35, mus, next); if (live && s % 2) hiss(8000, 5000, 0.03, 0.12, mus, next);
      if (s % 4 === 0 || s === 6 || s === 14) tone(hz(root), hz(root), 0.26, 0.4, 'sawtooth', mus, next);
      if ([0, 3, 6, 8, 11, 14].includes(s)) { const n = root + 24 + SC[(step * 7 + (step >> 5) * 3) % 5]; tone(hz(n), hz(n), 0.3, 0.17, 'triangle', mus, next); }
      if (s === 0) for (const k of [0, 7, 15]) tone(hz(root + 12 + k), hz(root + 12 + k), d * 15, 0.07, 'sawtooth', mus, next);
      next += d; step++;
    }
  };
})();
