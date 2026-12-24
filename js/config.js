(function () {
  const FD = globalThis.FD ||= {};
  FD.W = 5200; FD.HUB = 900;
  FD.EL = {
    fire: { name: 'Fogo', c: '#ff7a2b', hi: '#ffe6a0', lo: '#a8290f' },
    ice: { name: 'Gelo', c: '#5fd0ff', hi: '#eafaff', lo: '#1f6fa8' },
    bolt: { name: 'Raio', c: '#ffd83d', hi: '#fffbe0', lo: '#a8780a' }
  };
  FD.ELS = ['fire', 'ice', 'bolt'];
  FD.STAGES = [
    { name: 'Filhote', scale: 0.62, r: 17, hp: 80, speed: 215, heads: 1, zoom: 1.45, dmg: 1 },
    { name: 'Jovem', scale: 0.92, r: 25, hp: 140, speed: 232, heads: 2, zoom: 1.18, dmg: 1.2 },
    { name: 'Adulto', scale: 1.35, r: 37, hp: 250, speed: 248, heads: 3, zoom: 0.92, dmg: 1.6 },
    { name: 'Ancião', scale: 1.95, r: 54, hp: 420, speed: 262, heads: 3, zoom: 0.7, dmg: 2.5 }
  ];
  FD.EVOLVE_AT = 4;
  FD.GATES = { 8: 0, 12: 1, 16: 2 };
  FD.need = (l) => 16 + l * 13;
  FD.TYPES = {
    sheep: { hp: 8, sp: 120, r: 13, dmg: 0, xp: 1, heal: 10 },
    wolf: { hp: 22, sp: 172, r: 15, dmg: 7, xp: 2, range: 34, wind: 0.28, cd: 0.9 },
    spear: { hp: 36, sp: 108, r: 14, dmg: 10, xp: 3, range: 62, wind: 0.45, cd: 1.2 },
    archer: { hp: 24, sp: 96, r: 13, dmg: 9, xp: 3, range: 430, wind: 0.7, cd: 1.9 },
    mage: { hp: 42, sp: 82, r: 14, dmg: 13, xp: 5, range: 470, wind: 0.9, cd: 2.8 },
    knight: { hp: 95, sp: 92, r: 18, dmg: 16, xp: 7, range: 60, wind: 0.5, cd: 1.4 },
    hunter: { hp: 120, sp: 132, r: 17, dmg: 11, xp: 9, range: 400, wind: 0.75, cd: 3.2 },
    ballista: { hp: 120, sp: 0, r: 24, dmg: 24, xp: 9, range: 800, wind: 1.3, cd: 3 },
    skull: { hp: 420, sp: 150, r: 24, dmg: 14, xp: 14, range: 430, wind: 0.6, cd: 1.7 },
    hut: { hp: 75, sp: 0, r: 38, dmg: 0, xp: 5, heal: 18, still: true },
    tower: { hp: 150, sp: 0, r: 32, dmg: 11, xp: 10, range: 520, wind: 0.8, cd: 2.2, still: true }
  };
  FD.WAVES = [
    { wolf: 6, spear: 2, archer: 1 },
    { wolf: 4, spear: 4, archer: 3, mage: 1.5, knight: 0.7 },
    { wolf: 2, spear: 4, archer: 4, mage: 3, knight: 3, hunter: 1.5, ballista: 1 },
    { spear: 4, archer: 5, mage: 4, knight: 5, hunter: 3, ballista: 2.5 }
  ];
  FD.BOSSES = [
    { name: 'Nevasca', title: 'a Víbora Branca', hp: 3400, scale: 1.25, heads: ['ice'], dmg: 13, sp: 200, pal: { a: '#dcefff', b: '#7fa9cc', c: '#2f4f74', w: '#6aa7d8' } },
    { name: 'Cinzal', title: 'o Devorador', hp: 12000, scale: 1.7, heads: ['fire', 'fire'], dmg: 19, sp: 225, pal: { a: '#d8493a', b: '#8c1f22', c: '#3a0d14', w: '#e0662c' } },
    { name: 'Nocthar', title: 'o Rei Oco', hp: 34000, scale: 2.2, heads: ['fire', 'bolt', 'ice'], dmg: 25, sp: 245, pal: { a: '#6d5a96', b: '#372a5c', c: '#140d28', w: '#8a3fd0' } }
  ];
  FD.GOLD = { a: '#ffd35a', b: '#d08f1f', c: '#5d3209', w: '#e8862a' };
  // fx: changes how you play; the others are plain numbers
  FD.UPS = {
    lungs: { n: 'Pulmões de Fornalha', d: 'Sopro e poderes causam +22% de dano' },
    gulp: { n: 'Fôlego Longo', d: 'Sopro dura 35% mais e vai 20% mais longe' },
    hide: { n: 'Couro Dourado', d: '+22% de vida máxima e cura metade' },
    wings: { n: 'Asas Largas', d: '+8% de velocidade, voo 35% mais longo' },
    blood: { n: 'Sangue Ancestral', d: 'Regenera vida o tempo todo' },
    fury: { n: 'Ira do Rei', d: 'Juízo carrega 35% mais rápido' },
    chain: { n: 'Reação em Cadeia', d: 'Reações entre elementos +45% de dano e área' },
    wake: { n: 'Rastro Elemental', d: 'Seu bote deixa um rastro que fere quem pisa', fx: 1 },
    tail: { n: 'Cauda Viva', d: 'A cauda varre sozinha quem chega por trás', fx: 1 },
    hunger: { n: 'Cabeça Faminta', d: 'Uma cabeça morde sozinha quem está perto e te cura', fx: 1 },
    brood: { n: 'Ninhada', d: 'Um dragãozinho te segue e atira', fx: 1 },
    roar: { n: 'Rugido de Dor', d: 'Ao ser ferido, uma onda empurra todos e apaga projéteis', fx: 1 },
    mirror: { n: 'Escamas Espelhadas', d: 'O bote devolve flechas, orbes e virotes', fx: 1 },
    devour: { n: 'Devorar', d: 'O bote engole inimigos fracos, cura e recarrega na hora', fx: 1 },
    bombs: { n: 'Chuva de Escamas', d: 'Voando, você solta escamas que explodem', fx: 1, stage: 1 },
    fire: { n: 'Incêndio', d: 'Queimadura +80% e passa para os vizinhos ao matar', el: 'fire', fx: 1 },
    ice: { n: 'Zero Absoluto', d: 'Gelo congela 50% mais rápido', el: 'ice' },
    shatter: { n: 'Estilhaçar', d: 'Inimigo gelado que morre explode em lanças de gelo', el: 'ice', fx: 1 },
    bolt: { n: 'Tempestade', d: 'Raio salta para +2 inimigos', el: 'bolt', fx: 1 }
  };
  FD.NAMES = {
    'bolt': 'Faísca', 'fire': 'Brasa', 'ice': 'Geada',
    'bolt,bolt': 'Trovão Gêmeo', 'fire,fire': 'Fornalha', 'ice,ice': 'Inverno', 'bolt,fire': 'Plasma', 'fire,ice': 'Névoa Ardente', 'bolt,ice': 'Aurora',
    'bolt,bolt,bolt': 'Rei da Tempestade', 'fire,fire,fire': 'Sol Rubro', 'ice,ice,ice': 'Fim do Mundo Branco',
    'bolt,bolt,fire': 'Relâmpago Solar', 'bolt,fire,fire': 'Coroa de Magma', 'bolt,bolt,ice': 'Trovão Boreal', 'bolt,ice,ice': 'Nevasca Elétrica',
    'fire,fire,ice': 'Gêiser', 'fire,ice,ice': 'Coração Vulcânico', 'bolt,fire,ice': 'Rei dos Três Céus'
  };
  FD.dragonName = (h) => FD.NAMES[h.slice().sort().join(',')] || 'Dragão';
  // hub in the middle, three elemental sectors around it
  FD.biome = function (x, y) {
    const dx = x - FD.W / 2, dy = y - FD.W / 2;
    const d = Math.hypot(dx, dy) + Math.sin(x / 210) * 60 + Math.cos(y / 170) * 60;
    if (d < FD.HUB) return 'hub';
    const a = Math.atan2(dy, dx) + Math.sin(d / 260) * 0.12;
    const k = ((a + Math.PI / 2 + Math.PI / 3 + Math.PI * 4) % (Math.PI * 2)) / (Math.PI * 2 / 3);
    return FD.ELS[Math.floor(k) % 3];
  };
  FD.headPose = function (d, i) {
    const n = d.heads.length, k = i - (n - 1) / 2, s = d.scale;
    let rel = Math.atan2(Math.sin(d.aim - d.face), Math.cos(d.aim - d.face));
    rel = Math.max(-1.6, Math.min(1.6, rel));
    const c = Math.cos(d.face), sn = Math.sin(d.face), bx = 20 * s, by = k * 13 * s;
    const x0 = d.x + c * bx - sn * by, y0 = d.y + sn * bx + c * by;
    const t = d.t || 0;
    const a = d.face + rel * 0.85 + k * 0.42 + Math.sin(t * 1.7 + i * 2.1) * 0.09;
    const len = (n === 1 ? 44 : 62 + (k === 0 ? 12 : 0)) * s + Math.sin(t * 2.3 + i) * 2 * s;
    let x = x0 + Math.cos(a) * len, y = y0 + Math.sin(a) * len, q = a; const g = d.lunge;
    if (g && g.i === i) { const u = Math.sin(Math.min(1, g.t / 0.32) * Math.PI); x += (g.x - x) * u * 0.85; y += (g.y - y) * u * 0.85; q = Math.atan2(g.y - y0, g.x - x0); }
    return { x0, y0, x, y, a: q, k };
  };
})();
