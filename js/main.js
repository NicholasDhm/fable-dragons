(function () {
  const FD = globalThis.FD, R = FD.R, A = FD.A, EL = FD.EL, $ = (i) => document.getElementById(i), cv = $('c'), g = cv.getContext('2d');
  let sim = null, state = 'menu', acc = 0, prev = 0, ban = null, el = 'bolt', hintT = 0, endT = 0, mt = 0, ups = 0, hold = 0, toast = 0; const keys = {}, m = { x: 700, y: 300, l: false }, edge = {};
  const best = () => { try { return JSON.parse(localStorage.getItem('fable-dragons')) || {}; } catch (e) { return {}; } };
  function size() { const d = Math.min(2, devicePixelRatio || 1); R.w = innerWidth; R.h = innerHeight; cv.width = R.w * d; cv.height = R.h * d; g.setTransform(d, 0, 0, d, 0, 0); }
  addEventListener('resize', size); size(); R.init(g);
  const show = (id) => { for (const k of ['menu', 'cards', 'pause', 'end']) $(k).hidden = k !== id; };
  const banner = (a, b, c) => { ban = { a, b, c: c || '#fff', t: 3 }; };

  function eggs() { document.querySelectorAll('.egg').forEach((e) => e.classList.toggle('on', e.dataset.el === el)); }
  const seen = () => { try { return JSON.parse(localStorage.getItem('fable-dragons-album')) || []; } catch (e) { return []; } };
  function discover() { const k = sim.form(), l = seen(); if (sim.train || !FD.TRIADS.includes(k) || l.includes(k)) return false; l.push(k); try { localStorage.setItem('fable-dragons-album', JSON.stringify(l)); } catch (e) { /* private mode */ } return true; }
  function album() { const l = seen(); $('albumn').textContent = `Álbum: ${l.length} de ${FD.TRIADS.length} dragões`; $('album').innerHTML = FD.TRIADS.map((k) => { const on = l.includes(k); return `<button class="chip${on ? ' on' : ''}" data-k="${k}"><span>${k.split(',').map((e) => `<i style="background:${EL[e].c}"></i>`).join('')}</span><b>${on ? FD.NAMES[k] : 'Desconhecido'}</b></button>`; }).join(''); tip(null); }
  function tip(k) { $('tip').textContent = k ? (seen().includes(k) ? `${FD.FORMS[k][0]}: ${FD.FORMS[k][1]}.` : 'Evolua até este dragão numa partida para revelar o poder.') : 'Clique em um dragão para treinar com ele.'; }
  function start(stage, heads) {
    A.start(); sim = new FD.Sim({ el, heads, stage: stage || 0, seed: (Math.random() * 1e9) | 0 }); sim.train = !!stage; R.reset(); R.snap = true; hold = 0; state = 'play'; hintT = 0; ups = 0; A.paused = false; for (const k in edge) delete edge[k]; m.l = false; show(null);
    const F = FD.formOf(sim.p.heads); banner(F ? FD.dragonName(sim.p.heads) : FD.STAGES[sim.p.stage].name, F ? `${F[0]}: ${F[1]}` : FD.dragonName(sim.p.heads), '#ffe28a'); ban.t = F ? 5 : 3;
  }
  function menu() { state = 'menu'; sim = null; show('menu'); eggs(); album(); const b = best(); $('best').textContent = b.kills ? `Melhor caçada: ${b.kills} abates, ${b.name}` : ''; }
  function pause(on) { if (state !== 'play' || !sim || sim.pending || sim.over) return; A.paused = on; show(on ? 'pause' : null); }

  function cards() {
    ups = sim.pending; $('cardrow').innerHTML = ups.choices.map((k, i) => { const u = FD.UPS[k], n = sim.has(k); return `<button class="card${u.fx ? ' fx' : ''}" data-i="${i}" style="--k:${u.el ? EL[u.el].c : '#ffd35a'}"><kbd>${i + 1}</kbd><b>${u.n}</b><span>${u.d}</span><i>${u.fx ? 'Poder' : 'Atributo'}${n ? ', nível ' + (n + 1) : ''}</i></button>`; }).join(''); show('cards'); m.l = false;
  }
  function pick(i) { if (!sim || !sim.pending || mt < pickAt) return; sim.choose(i); for (const k in edge) delete edge[k]; show(null); }
  let pickAt = 0;
  function end() {
    const w = sim.over === 'win', p = sim.p, b = best(), name = FD.dragonName(p.heads), min = Math.floor(sim.t / 60), sec = String(Math.floor(sim.t % 60)).padStart(2, '0');
    if (sim.kills > (b.kills || 0)) try { localStorage.setItem('fable-dragons', JSON.stringify({ kills: sim.kills, name })); } catch (e) { /* private mode */ }
    $('endt').textContent = w ? 'O céu é seu' : 'O dragão caiu'; $('endd').textContent = `${name}, ${FD.STAGES[p.stage].name}. Nível ${p.level}, ${sim.kills} abates em ${min}:${sec}.`; state = 'end'; show('end');
  }

  addEventListener('keydown', (e) => {
    const k = e.code; if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(k)) e.preventDefault(); if (e.repeat) return; keys[k] = true;
    if (k === 'KeyM') A.mute();
    if (state === 'play') { if (sim.pending) { const i = ['Digit1', 'Digit2', 'Digit3'].indexOf(k); if (i >= 0) pick(i); return; } if (k === 'Escape' || k === 'KeyP') pause(!A.paused); if (k === 'Space') edge.dash = 1; if (k === 'ShiftLeft' || k === 'ShiftRight' || k === 'KeyE') edge.fly = 1; if (k === 'KeyQ') edge.special = 1; }
    else if (k === 'Enter') start(0); else if (state === 'end' && k === 'Escape') menu();
  });
  addEventListener('keyup', (e) => { keys[e.code] = false; });
  addEventListener('blur', () => { for (const k in keys) keys[k] = false; m.l = false; pause(true); });
  addEventListener('mousemove', (e) => { m.x = e.clientX; m.y = e.clientY; });
  cv.addEventListener('mousedown', (e) => { if (e.button === 0) m.l = true; if (e.button === 2) edge.special = 1; }); addEventListener('mouseup', (e) => { if (e.button === 0) m.l = false; }); addEventListener('contextmenu', (e) => e.preventDefault());
  document.querySelectorAll('.egg').forEach((b) => b.addEventListener('click', () => { el = b.dataset.el; eggs(); }));
  $('play').onclick = () => start(0); $('train').onclick = () => start(2); $('resume').onclick = () => pause(false); $('quit').onclick = menu; $('again').onclick = () => start(0); $('tomenu').onclick = menu;
  $('album').addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (b) start(2, b.dataset.k.split(',')); }); for (const v of ['mouseover', 'focusin']) $('album').addEventListener(v, (e) => { const b = e.target.closest('.chip'); if (b) tip(b.dataset.k); });
  $('cardrow').addEventListener('click', (e) => { const b = e.target.closest('.card'); if (b) pick(+b.dataset.i); });

  const HINTS = [[0.5, 'WASD move, mouse mira, segure o clique para soprar'], [8, 'Espaço dá o bote: atravessa golpes e morde'], [16, 'Coma as essências: a mais comida vira sua próxima cabeça'], [25, 'Cada região do mapa tem um elemento. Cace onde quiser evoluir']];
  function bar(x, y, w, h, k, c, label) { g.fillStyle = 'rgba(20,12,30,.78)'; g.beginPath(); g.roundRect(x - 3, y - 3, w + 6, h + 6, h / 2 + 3); g.fill(); if (k > 0.01) { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, Math.max(h, w * Math.min(1, k)), h, h / 2); g.fill(); g.fillStyle = 'rgba(255,255,255,.25)'; g.beginPath(); g.roundRect(x + 3, y + 2, Math.max(1, w * Math.min(1, k) - 6), h * 0.3, h * 0.15); g.fill(); } if (label) { txt(label, x + w / 2, y + h / 2 + 5, 14, '#fff', 'center'); } }
  function txt(s, x, y, z, c, al) { g.font = `800 ${z}px "Trebuchet MS",sans-serif`; g.textAlign = al || 'left'; g.lineJoin = 'round'; g.lineWidth = z * 0.24; g.strokeStyle = 'rgba(25,14,30,.9)'; g.strokeText(s, x, y); g.fillStyle = c; g.fillText(s, x, y); }

  function hud(dt) {
    const p = sim.p, W = R.w, H = R.h, b = sim.boss;
    bar(24, 24, 280, 20, p.hp / p.maxHp, '#ef5a52', `${Math.ceil(p.hp)} / ${Math.round(p.maxHp)}`);
    bar(24, 54, 200, 10, p.breath, p.blown ? '#8a7f86' : '#ffb04a'); txt('Sopro', 234, 64, 13, '#fff');
    if (p.stage >= 1) { bar(24, 76, 200, 10, p.stam, '#8fd8ff'); txt('Voo (Shift)', 234, 86, 13, '#fff'); }
    const y = p.stage ? 98 : 76; bar(24, y, 200, 10, p.charge / 100, '#ffe04a'); txt(p.charge >= 100 ? 'JUÍZO! Q ou botão direito' : 'Juízo', 234, y + 10, 13, p.charge >= 100 ? '#ffe04a' : '#fff');
    txt(`${FD.dragonName(p.heads)}, ${FD.STAGES[p.stage].name}`, 24, y + 38, 18, '#fff'); const F = FD.formOf(p.heads); if (F) txt(F[0], 34 + p.heads.length * 24, y + 62, 15, '#fff'); if (toast > 0) { toast -= dt; txt('Novo dragão no álbum!', W / 2, H * 0.24 + 74, 19, '#ffe28a', 'center'); } p.heads.forEach((e, i) => { g.fillStyle = EL[e].c; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(33 + i * 24, y + 56, 8, 0, 7); g.fill(); g.stroke(); });

    const need = FD.need(p.level), xw = Math.min(520, W * 0.4); bar(W / 2 - xw / 2, H - 34, xw, 14, sim.gate ? 1 : p.xp / need, '#ffd35a'); txt(sim.gate ? p.stage === 3 ? 'Derrote o Rei Oco' : 'Derrote o rival para evoluir' : `Nível ${p.level}`, W / 2, H - 46, 16, '#fff', 'center');
    if (p.heads.length < 3) { const top = Math.max(1, p.ess.fire, p.ess.ice, p.ess.bolt); txt('Próxima cabeça', W / 2 + xw / 2 + 24, H - 58, 13, '#fff'); FD.ELS.forEach((e, i) => { bar(W / 2 + xw / 2 + 26, H - 48 + i * 13, 90, 6, p.ess[e] / top, EL[e].c); }); }
    const M = 150, mx = W - M - 20, my = H - M - 20, k = M / FD.W; g.globalAlpha = 0.88; g.drawImage(R.map, mx, my, M, M); g.globalAlpha = 1; g.strokeStyle = '#f3ead2'; g.lineWidth = 3; g.strokeRect(mx, my, M, M);
    for (const e of sim.enemies) if (e.still) { g.fillStyle = '#5d2b22'; g.fillRect(mx + e.x * k - 1.5, my + e.y * k - 1.5, 3, 3); } if (b) { g.fillStyle = '#ff3b3b'; g.beginPath(); g.arc(mx + b.x * k, my + b.y * k, 5, 0, 7); g.fill(); } g.fillStyle = '#ffd35a'; g.strokeStyle = '#2b1d25'; g.lineWidth = 2; g.beginPath(); g.arc(mx + p.x * k, my + p.y * k, 5, 0, 7); g.fill(); g.stroke();
    txt(`${sim.kills} abates`, W - 24, 40, 18, '#fff', 'right'); txt(`${Math.floor(sim.t / 60)}:${String(Math.floor(sim.t % 60)).padStart(2, '0')}`, W - 24, 64, 16, '#fff', 'right');
    if (b) {
      const w = Math.min(620, W * 0.44); txt(`${b.name}, ${b.title}`, W / 2, 34, 22, '#fff', 'center'); bar(W / 2 - w / 2, 46, w, 14, b.hp / b.maxHp, b.pal.w);
      const c = R.cam, sx = (b.x - c.x) * c.z, sy = (b.y - c.y) * c.z; if (Math.abs(sx) > W / 2 || Math.abs(sy) > H / 2) { const a = Math.atan2(sy, sx), q = Math.min((W / 2 - 50) / Math.abs(Math.cos(a) || 1e-6), (H / 2 - 90) / Math.abs(Math.sin(a) || 1e-6)); g.save(); g.translate(W / 2 + Math.cos(a) * q, H / 2 + Math.sin(a) * q); g.rotate(a); g.fillStyle = '#ff4a4a'; g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.moveTo(20, 0); g.lineTo(-12, -14); g.lineTo(-12, 14); g.closePath(); g.fill(); g.stroke(); g.restore(); }
    }
    if (ban) { ban.t -= dt; const a = Math.min(1, ban.t, 1); if (ban.t <= 0) ban = null; else { g.globalAlpha = Math.max(0, a); txt(ban.a, W / 2, H * 0.24, Math.min(64, W * 0.06), ban.c, 'center'); if (ban.b) txt(ban.b, W / 2, H * 0.24 + 38, 24, '#fff', 'center'); g.globalAlpha = 1; } }
    if (sim.p.stage === 0 && !sim.evo) { hintT += dt; let h = null; for (const q of HINTS) if (hintT > q[0] && hintT < q[0] + 7) h = q[1]; if (h) txt(h, W / 2, H - 92, 19, '#fff', 'center'); }
    g.strokeStyle = '#2b1d25'; g.lineWidth = 5; for (const c of [0, 1]) { g.beginPath(); g.arc(m.x, m.y, 12, 0, 7); g.moveTo(m.x - 18, m.y); g.lineTo(m.x - 7, m.y); g.moveTo(m.x + 7, m.y); g.lineTo(m.x + 18, m.y); g.moveTo(m.x, m.y - 18); g.lineTo(m.x, m.y - 7); g.moveTo(m.x, m.y + 7); g.lineTo(m.x, m.y + 18); g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 2; }
  }

  const md = { x: 0, y: 0, face: -0.35, aim: -0.35, t: 0, scale: 2, heads: ['fire', 'bolt', 'ice'], z: 0, vx: 0, vy: 0, stage: 3, pose: 0.95 };
  function drawMenu(dt) {
    const W = R.w, H = R.h; md.t += dt; md.scale = Math.min(W / 640, H / 400); md.x = W * 0.68; md.y = H * 0.56; const a = Math.atan2(m.y - md.y, m.x - md.x); md.face = -2.5 + Math.sin(md.t * 0.4) * 0.06; md.aim += Math.atan2(Math.sin(a - md.aim), Math.cos(a - md.aim)) * 0.05;
    const s = g.createLinearGradient(0, 0, 0, H); s.addColorStop(0, '#1b1440'); s.addColorStop(0.6, '#5a2a5e'); s.addColorStop(1, '#c9573f'); g.fillStyle = s; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 70; i++) { const x = (i * 197.3 + md.t * (6 + i % 7 * 4)) % W, y = (i * 91.7) % H; g.globalAlpha = 0.35 + 0.3 * Math.sin(md.t * 2 + i); g.fillStyle = EL[FD.ELS[i % 3]].hi; g.fillRect(x, y, 2 + i % 3, 2 + i % 3); } g.globalAlpha = 1;
    const q = g.createRadialGradient(md.x, md.y, 20, md.x, md.y, H * 0.75); q.addColorStop(0, 'rgba(255,205,100,.5)'); q.addColorStop(1, 'rgba(255,205,100,0)'); g.fillStyle = q; g.fillRect(0, 0, W, H); FD.drawDragon(g, md);
  }

  const ON = {
evolve: (e) => { const F = FD.formOf(sim.p.heads), nw = discover(); banner(`${FD.STAGES[e.stage].name}: ${FD.dragonName(sim.p.heads)}`, F ? (e.stage === 3 ? `${F[0]} ficou mais forte` : `${F[0]}: ${F[1]}`) : '', EL[e.el].c); ban.t = 5.5; if (nw) toast = 6; hold = 0.12; },
    arena: () => banner('Ninguém sai', 'Faça Nevasca bater nos pilares de gelo', '#bfeaff'), inhale: () => banner('Cinzal está devorando!', 'Cause dano para interromper', '#ffb08a'), eclipse: () => banner('Eclipse', 'Siga os olhos no escuro', '#c79bff'),
    sever: (e) => { banner('Uma cabeça caiu', 'E ainda está lutando', EL[e.el].c); hold = 0.18; }, shatter: () => { hold = 0.14; }, stun: () => { hold = 0.1; }, bossdown: () => { hold = 0.3; }, devour: () => { hold = Math.max(hold, 0.03); }, shield: () => { hold = 0.07; },
    strike: (e) => { if (e.kind === 'meteor') hold = Math.max(hold, 0.025); },
    omen: () => banner('Algo se aproxima...', 'Um rival sentiu seu cheiro', '#ff8a7a'),
    boss: (e) => banner(FD.BOSSES[e.n].name, FD.BOSSES[e.n].title, '#ff8a7a'), judge: () => banner('JUÍZO', '', '#ffe04a')
  };
  function frame(now) {
    const dt = Math.min(0.05, (now - prev) / 1000 || 0); prev = now; mt += dt;
    if (state === 'menu') drawMenu(dt);
    else {
      const c = R.cam, run = !A.paused && !sim.pending;
      if (run && state === 'play') {
        if (hold > 0) hold -= dt; else acc += dt;
        while (acc >= 1 / 60) {
          acc -= 1 / 60; const wx = c.x + (m.x - R.w / 2) / c.z, wy = c.y + (m.y - R.h / 2) / c.z, dn = (a, b) => (keys[a] || keys[b] ? 1 : 0);
          sim.step({ mx: dn('KeyD', 'ArrowRight') - dn('KeyA', 'ArrowLeft'), my: dn('KeyS', 'ArrowDown') - dn('KeyW', 'ArrowUp'), ax: wx, ay: wy, fire: m.l, dash: edge.dash, fly: edge.fly, special: edge.special }, 1 / 60); for (const k in edge) delete edge[k];
        }
      }
      for (const e of sim.ev) { R.event(e, sim); A.event(e); if (ON[e.t]) ON[e.t](e); } sim.ev.length = 0;
      if (run) R.tick(dt); R.world(sim, run ? dt : 0, m); hud(run ? dt : 0);
      if (sim.pending && ups !== sim.pending) { cards(); pickAt = mt + 0.35; }
      if (sim.over && state === 'play') { endT += dt; if (endT > 1.8) end(); } else endT = 0;
    }
    cv.style.cursor = state === 'play' && !A.paused && !(sim && sim.pending) ? 'none' : 'default';
    A.frame(sim); requestAnimationFrame(frame);
  }
  FD.debug = { get sim() { return sim; }, start, menu, m, set el(v) { el = v; } };
  menu(); requestAnimationFrame(frame);
})();
