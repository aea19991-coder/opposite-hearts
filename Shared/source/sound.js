/* ---------- Звук: всё рассчитывается на месте, готовых записей нет ----------
   Собран в одну функцию, потому что её же целиком берёт себе отдельный поток (aside). Он ничего не играет, только считает звуки */
const SND = aside => {
  let ac, mus, sfx, rvb, dly, timer = 0, cur = null, wantM = '', wantA = '', T = null, bus = null, R = {}, bar = 0, nextBar = 0, amb = null, nextCar = 0, seed = 7, dry = 0, turn = 0, fxT = 0, relay = null;
  const B = {}, PI2 = Math.PI * 2, hz = n => 440 * Math.pow(2, (n - 69) / 12);
  const rnd = () => { const p = seed * 16807, h = Math.floor(p / 2147483648); seed = p - h * 2147483647; if (seed >= 2147483647) seed -= 2147483647; return seed / 2147483647; }, jit = k => (rnd() - .5) * 2 * k;

  /* Буферы: каждый звук рассчитывается один раз */
  const WAIT = {}; let dryT = 0, made = 0; /* при подготовке темы за один приём считается не больше 8 мс и хотя бы один звук */
  function mk(id, sec, fill, n = 1) {
    if (B[id]) return B[id]; if (dry && !aside && made++ && performance.now() - dryT > 8) throw WAIT; const sr = ac.sampleRate, L = Math.ceil(sr * sec);
    if (aside) { const l = []; for (let c = 0; c < n; c++) fill(l[c] = new Float32Array(L), sr, c); postMessage([id, l], l.map(y => y.buffer)); return B[id] = true; }
    const b = ac.createBuffer(n, L, sr); for (let c = 0; c < n; c++) fill(b.getChannelData(c), sr, c);
    return B[id] = b;
  }
  function norm(y, pk) { let m = 0; for (let i = 0; i < y.length; i++) m = Math.max(m, Math.abs(y[i])); if (m) for (let i = 0; i < y.length; i++) y[i] *= pk / m; }
  /* Шумовая петля без щелчка на стыке */
  function loop(y, sr, gen) {
    const X = sr * .4 | 0, L = y.length, r = new Float32Array(L + X); for (let i = 0; i < r.length; i++) r[i] = gen(i / sr);
    for (let i = 0; i < L; i++) y[i] = i < X ? r[i] * Math.sqrt(i / X) + r[L + i] * Math.sqrt(1 - i / X) : r[i];
  }

  /* Струна по алгоритму Карплуса — Стронга. ring: сколько звучит, hf: сколько живут высокие, bright: яркость щипка, pos: место щипка */
  const STR = { a: { sec: 3.2, ring: 3.4, hf: .6, bright: .5, pos: .2 }, e: { sec: 3.6, ring: 6, hf: 1.4, bright: .5, pos: .13 }, m: { sec: .5, ring: .4, hf: .11, bright: .45, pos: .1 }, b: { sec: 1.6, ring: 2.6, hf: .32, bright: .4, pos: .16 }, k: { sec: 1.9, ring: 1.7, hf: .55, bright: .9, pos: .07 } };
  function str(kind, n) {
    const q = STR[kind];
    return mk(kind + n, q.sec, (y, sr) => {
      const f = hz(n), w = PI2 * f / sr, g = Math.pow(10, -3 / (f * q.ring)), r = Math.pow(10, -6 / (f * q.hf)), k = 1 - r * Math.cos(PI2 * 3000 / sr);
      const a = Math.min(.92, (k - Math.sqrt(k * k - (1 - r) * (1 - r))) / (1 - r)), P = sr / f - Math.atan2(a * Math.sin(w), 1 - a * Math.cos(w)) / w;
      const N = Math.floor(P - .15), D = P - N, C = (1 - D) / (1 + D), e = new Float64Array(N), d = new Float64Array(N), off = Math.max(1, Math.round(N * q.pos));
      let lp = 0, m = 0, pk = 0; for (let i = 0; i < N * 2; i++) { lp += q.bright * (rnd() * 2 - 1 - lp); e[i % N] = lp; }
      for (let i = 0; i < N; i++) { d[i] = e[i] - .85 * e[(i - off + N) % N]; m += d[i] / N; }
      for (let i = 0; i < N; i++) { d[i] -= m; pk = Math.max(pk, Math.abs(d[i])); } for (let i = 0; i < N; i++) d[i] /= pk;
      let p = 0, z = 0, ax = 0, ay = 0;
      for (let i = 0; i < y.length; i++) { const v = d[p]; y[i] = v; z = g * (1 - a) * v + a * z; const o = C * z + ax - C * ay; ax = z; ay = o; d[p] = o; if (++p >= N) p = 0; }
    });
  }
  /* Стеклянный тон для тихих мелодий */
  const glass = n => mk('g' + n, 2.6, (y, sr) => { const w = PI2 * hz(n); for (let i = 0; i < y.length; i++) { const t = i / sr; y[i] = Math.min(1, t * 400) * (Math.sin(w * t) * Math.exp(-t * 1.9) + .24 * Math.sin(3 * w * t) * Math.exp(-t * 5) + .1 * Math.sin(6.2 * w * t) * Math.exp(-t * 13)) * Math.min(1, (2.6 - t) * 8); } });

  /* Фортепиано: восемь затухающих обертонов, каждый считается простым рекуррентным фильтром */
  const piano = n => mk('p' + n, 3, (y, sr) => {
    const f = hz(n), L = y.length; for (let k = 1; k <= 8; k++) { const fk = f * k * Math.sqrt(1 + 4e-4 * k * k); if (fk > sr * .45) break; const w = PI2 * fk / sr, r = Math.exp(-(1.1 + .55 * k + f * k / 900) / sr), c = 2 * r * Math.cos(w), q = r * r; let a = 0, b = [1, .62, .34, .22, .15, .09, .06, .04][k - 1] * Math.sin(w); for (let i = 0; i < L; i++) { y[i] += b; const z = c * b - q * a; a = b; b = z; } }
    for (let i = 0; i < sr * .012; i++) y[i] += (rnd() - .5) * .22 * (1 - i / (sr * .012)); for (let i = 0; i < 60; i++) y[i] *= i / 60; for (let i = 0; i < sr * .1; i++) y[L - 1 - i] *= i / (sr * .1); norm(y, .9);
  });

  /* Ударные */
  const hats = k => (y, sr) => { let a = 0, b = 0; for (let i = 0; i < y.length; i++) { const x = rnd() * 2 - 1, h = x - a, u = h - b; a = x; b = h; y[i] = u * .4 * Math.exp(-i / sr * k); } };
  const DRUM = {
    kick: [.45, (y, sr) => { let p = 0; for (let i = 0; i < y.length; i++) { const t = i / sr; p += PI2 * (48 + 135 * Math.exp(-t * 40)) / sr; y[i] = Math.sin(p) * Math.exp(-t * 10) + (rnd() - .5) * .8 * Math.exp(-t * 300); } }],
    snare: [.36, (y, sr) => { let a = 0; for (let i = 0; i < y.length; i++) { const t = i / sr, x = rnd() * 2 - 1, h = x - .55 * a; a = x; y[i] = .5 * Math.sin(PI2 * 188 * t) * Math.exp(-t * 26) + .3 * Math.sin(PI2 * 331 * t) * Math.exp(-t * 34) + .42 * h * Math.exp(-t * 15); } }],
    rim: [.12, (y, sr) => { for (let i = 0; i < y.length; i++) { const t = i / sr; y[i] = (Math.sin(PI2 * 830 * t) + .6 * Math.sin(PI2 * 1720 * t)) * .5 * Math.exp(-t * 85) + (rnd() - .5) * .5 * Math.exp(-t * 200); } }],
    hat: [.1, hats(58)], open: [.42, hats(9)], crash: [2.4, hats(2.3)],
    /* Шорох старого приёмника */
    crk: [3.1, (y, sr) => { let a = 0; for (let i = 0; i < y.length; i++) { a += .25 * (rnd() * 2 - 1 - a); y[i] = a * .05; } for (let k = 0; k < 34; k++) { const at = rnd() * (y.length - 200) | 0, v = .15 + .85 * Math.pow(rnd(), 3); for (let i = 0; i < 90; i++) y[at + i] += v * (rnd() * 2 - 1) * Math.exp(-i / 14); } }]
  };

  /* Тракты инструментов собираются от выхода ко входу */
  const gn = (v, to) => { const g = ac.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
  const fl = (type, f, q, g, to) => { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; if (q) b.Q.value = q; if (g) b.gain.value = g; b.connect(to); return b; };
  const pn = (x, to) => { if (!ac.createStereoPanner) return gn(1, to); const p = ac.createStereoPanner(); p.pan.value = x; p.connect(to); return p; };
  const drive = (k, to) => { const w = ac.createWaveShaper(), c = new Float32Array(2049); for (let i = 0; i < 2049; i++) c[i] = Math.tanh(k * (i / 1024 - 1) + .15) - Math.tanh(.15); w.curve = c; w.oversample = '2x'; w.connect(to); return w; };
  const out = (r, d) => { const g = gn(1, bus.o); if (r) g.connect(gn(r, bus.r)); if (d) g.connect(gn(d, bus.d)); return g; };
  const amp = x => fl('highpass', 115, .7, 0, drive(5, fl('peaking', 2200, .9, 3.5, fl('lowpass', 3700, .8, 0, gn(.19, pn(x, out(.06, 0)))))));
  const CH = {
    ac: () => fl('peaking', 108, 1.4, 4, fl('peaking', 215, 1.4, 3, fl('highshelf', 5000, 0, -4, out(.22, 0)))),
    cl: () => fl('highpass', 130, .7, 0, fl('lowpass', 4300, .7, 0, out(.3, .3))),
    dl: () => amp(-.65), dr: () => amp(.65),
    ld: () => fl('highpass', 170, .7, 0, drive(9, fl('peaking', 1400, .8, 3, fl('lowpass', 3300, .8, 0, gn(.11, out(.26, .24)))))),
    bs: () => fl('lowpass', 950, .7, 0, out(0, 0)), sy: () => out(.22, 0), ar: () => out(.14, .35), gl: () => out(.45, .16), pn: () => out(.34, .1), kt: () => fl('highpass', 210, .7, 0, out(.34, .3)), le: () => fl('lowpass', 3400, .6, 0, out(.34, .34)), dm: () => out(.07, 0), sn: () => out(.24, 0)
  };
  const ch = n => dry ? null : R[n] || (R[n] = CH[n]());

  /* Игра на инструментах */
  function pl(buf, t, len, v, to, o = {}) {
    if (dry) return; const s = ac.createBufferSource(), g = ac.createGain(), rel = o.rel || .12; s.buffer = buf;
    g.gain.setValueAtTime(v, t); g.gain.setValueAtTime(v, t + len); g.gain.linearRampToValueAtTime(0, t + len + rel);
    if (o.bend) { s.playbackRate.setValueAtTime(.944, t); s.playbackRate.linearRampToValueAtTime(1, t + .07); }
    if (o.vib && len > .32) { const l = ac.createOscillator(), d = gn(0); l.frequency.value = 5.3; d.gain.setValueAtTime(0, t); d.gain.setValueAtTime(0, t + .18); d.gain.linearRampToValueAtTime(.005, t + .42); l.connect(d); d.connect(s.playbackRate); l.start(t); l.stop(t + len + rel); }
    s.connect(g); g.connect(to); s.start(t); s.stop(t + len + rel + .02);
  }
  function syn(type, n, t, len, v, to, o = {}) {
    if (dry) return; const g = ac.createGain(), q = ac.createBiquadFilter(), r = o.r || .08; q.type = 'lowpass'; q.frequency.value = o.lp || 900; q.connect(g); g.connect(to);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + (o.a || .006)); if (o.d) g.gain.exponentialRampToValueAtTime(v * .02, t + len); else g.gain.setValueAtTime(v, t + len); g.gain.linearRampToValueAtTime(0, t + len + r);
    (o.det ? [-o.det, o.det] : [0]).forEach(d => { const s = ac.createOscillator(); s.type = type; s.frequency.value = hz(n); s.detune.value = d; s.connect(q); s.start(t); s.stop(t + len + r + .03); });
  }
  const dr = (n, t, v) => { const d = DRUM[n]; pl(mk(n, d[0], d[1]), Math.max(0, t + jit(.0015)), d[0] - .06, v * (n === 'snare' ? 1 : .8) * (1 + jit(.06)), ch(n === 'snare' ? 'sn' : 'dm'), { rel: .05 }); };
  const mel = (a, t, b, fn) => { for (let i = 0, p = t; i < a.length; i += 2) { if (a[i]) fn(a[i], p, a[i + 1] * b, a[i + 1]); p += a[i + 1] * b; } };
  /* Перебор: номера струн аккорда по долям, с живыми неровностями */
  const pick = (kind, c, pat, t, st, v, to, hold) => pat.forEach((x, i) => { if (x !== null) [].concat(x).forEach(k => pl(str(kind, c[k]), Math.max(0, t + i * st + jit(.007)), hold, v * (k === 0 ? 1.1 : i % 2 ? .76 : .92) * (1 + jit(.11)), to, { rel: .25 })); });
  const pad = (c, t, len, v, lp) => [c[2], c[3], c[4]].forEach(n => syn('sawtooth', n, t, len, v, ch('sy'), { a: .35, r: .6, lp, det: 7 }));
  const low = (n, t, len, v) => pl(str('b', n), t, len, v, ch('bs'), { rel: .06 });
  const lead = v => (n, p, d, q) => pl(str('e', n), p, d * .95, v, ch('ld'), { vib: 1, bend: q >= 1.5, rel: .1 });
  const power = (n, t, len, v, third) => ['dl', 'dr'].forEach((c, i) => [n, n + 7, third || n + 12].forEach(k => pl(str('e', k), t + i * .009 + rnd() * .004, len, v, ch(c), { rel: .05 })));
  const chug = (n, t, v) => ['dl', 'dr'].forEach((c, i) => [n, n + 7].forEach(k => pl(str('m', k), t + i * .008 + rnd() * .003, .16, v * (1 + jit(.08)), ch(c), { rel: .05 })));

  /* Аккорды: бас, второй бас и три верхние струны. Мелодии: нота, доли, нота, доли; 0 — пауза */
  const V = { C: [48, 52, 55, 60, 64], CM: [48, 52, 55, 59, 64], CE: [40, 52, 55, 60, 64], G: [43, 50, 55, 59, 67], G6: [43, 50, 55, 59, 64], GB: [47, 50, 55, 62, 67], Gs: [43, 50, 55, 60, 67], EG: [43, 52, 55, 59, 64], Am: [45, 52, 57, 60, 64], A7: [45, 52, 55, 60, 64], F: [41, 53, 57, 60, 64], Em: [40, 52, 55, 62, 64], E: [40, 52, 56, 59, 64], Dd: [42, 50, 57, 62, 66], Dm: [50, 57, 60, 65, 69] };
  const M = {
    calm: [[76, 1.5, 74, .5, 72, 1, 67, 1], [74, 3, 0, 1], [72, 1.5, 74, .5, 76, 1, 72, 1], [69, 3, 0, 1], [67, 1, 72, 1, 76, 1.5, 74, .5], [74, 1.5, 71, .5, 67, 2], [69, 1, 72, 1, 77, 1, 76, 1], [74, 3, 0, 1]],
    romance: [[76, 2, 72, 1, 74, 1], [74, 2, 71, 1, 67, 1], [71, 2, 74, 1, 76, 1], [72, 3, 69, 1], [69, 1, 72, 1, 77, 1.5, 76, .5], [74, 2, 71, 1, 74, 1], [76, 3, 79, 1], [72, 4]],
    sad: [[76, 2, 72, 2], [71, 3, 67, 1], [69, 2, 72, 2], [67, 4], [77, 1.5, 76, .5, 74, 2], [72, 4], [69, 2, 65, 2], [68, 4]],
    dawn: [[72, 1, 74, .5, 76, 1.5, 79, 1], [74, 2, 71, .5, 74, .5, 76, 1], [79, 1.5, 76, .5, 74, 1, 71, 1], [72, 3, 71, .5, 72, .5], [72, 1, 74, .5, 76, 1.5, 81, 1], [79, 1.5, 77, .5, 76, 1, 74, 1], [76, 3, 74, .5, 72, .5], [72, 3, 0, 1]],
    rock: [[76, .5, 79, .5, 81, 1, 79, .5, 76, .5, 74, 1], [74, .5, 76, .5, 74, .5, 72, .5, 69, 2], [69, .5, 72, .5, 73, 1, 76, 1, 81, 1], [83, 1.5, 81, .5, 79, 1, 76, 1]],
    koto: { 1: [76, .25, 77, .25, 76, .5, 72, .5, 71, 2.5], 3: [69, .5, 71, .5, 72, 1, 76, 2], 5: [83, .25, 84, .25, 83, .5, 79, .5, 76, 2.5], 7: [72, .5, 76, .5, 79, .5, 84, 2.5] },
    drive: [[71, 1.5, 74, .5, 76, 2], [79, 1, 76, 1, 74, 1, 71, 1], [74, 3, 71, .5, 69, .5], [69, 2, 66, 1, 69, 1], [71, 1, 76, 1, 79, 1.5, 78, .5], [76, 2, 74, 1, 76, 1], [74, 1.5, 71, .5, 67, 2], [69, 3, 0, 1]],
    minor: [[69, 1, 71, .5, 72, 1.5, 76, 1], [71, 2, 67, .5, 71, .5, 72, 1], [76, 1.5, 72, .5, 71, 1, 67, 1], [69, 3, 67, .5, 69, .5], [69, 1, 71, .5, 72, 1.5, 77, 1], [76, 1.5, 74, .5, 72, 1, 71, 1], [72, 3, 71, .5, 69, .5], [69, 3, 0, 1]],
    night: { 3: [0, 1, 76, .5, 79, .5, 76, .5, 74, .5, 71, 1], 5: [0, 2, 69, .5, 72, .5, 74, 1], 7: [0, .5, 74, .5, 76, .5, 79, .5, 81, 1, 79, 1] },
    garage: [[0, .5, 71, .5, 74, 1, 76, 1, 74, 1], [71, 1.5, 69, .5, 67, 2], [0, .5, 72, .5, 76, 1, 79, 1, 76, 1], [74, 3, 0, 1], [0, .5, 69, .5, 72, 1, 76, 1, 74, 1], [71, 1.5, 67, .5, 64, 2], [67, 1, 72, 1, 74, 1, 76, 1], [74, 2, 0, 2]],
    radio: [[0, 1, 76, .5, 79, .5, 81, 1, 79, 1], [76, 3, 0, 1], [0, 1, 72, .5, 76, .5, 79, 1, 76, 1], [74, 3, 0, 1], [0, 1, 76, .5, 79, .5, 84, 1, 81, 1], [79, 2, 76, 2], [74, 1, 72, 1, 69, 1, 72, 1], [74, 3, 0, 1]],
    snow: [[79, 2, 76, 1, 74, 1], [74, 3, 0, 1], [72, 1, 74, 1, 76, 1, 79, 1], [76, 3, 0, 1], [81, 2, 79, 1, 76, 1], [79, 2, 74, 2], [72, 1, 74, 1, 76, 2], [74, 3, 0, 1]]
  };
  const TH = {
    /* Главное меню: японский синтвейв. Кото, пульсирующий бас и главная мелодия игры, она вернётся на рассвете и в финалах */
    menu: { bpm: 92, len: 16, lvl: .56, play(i, t, b) {
      const c = [V.F, V.G, V.Em, V.Am, V.F, V.G, V.C, V.C][i % 8], full = i >= 8, n = c[0] > 45 ? c[0] - 12 : c[0]; pad(c, t, b * 4, full ? .024 : .031, full ? 1500 : 1000);
      for (let k = 0; k < 8; k++) syn('sawtooth', n + (k % 4 === 3 ? 12 : 0), t + k * b / 2, b * .42, .3, ch('bs'), { lp: 560, d: 1 });
      for (let k = 0; k < 16; k++) syn('sawtooth', c[2 + [0, 1, 2, 1][k % 4]] + 12, t + k * b / 4, b * .24, full ? .05 : .062, ch('ar'), { lp: full ? 2500 : 1800, d: 1 });
      [0, 1.5, 2].forEach(k => dr('kick', t + k * b, .5)); [1, 3].forEach(k => dr('snare', t + k * b, .34)); for (let k = 0; k < 8; k++) dr('hat', t + k * b / 2, k % 2 ? .1 : .15); if (i === 8) dr('crash', t, .16);
      if (M.koto[i % 8]) mel(M.koto[i % 8], t, b, (n, p, d) => pl(str('k', n), p, d, full ? .15 : .3, ch('kt'), { rel: .4 }));
      if (full) mel(M.dawn[i - 8], t, b, (n, p, d) => { syn('sawtooth', n, p, d * .92, .062, ch('le'), { a: .025, r: .16, lp: 2300, det: 8 }); syn('triangle', n + 12, p, d * .9, .03, ch('le'), { a: .03, r: .16, lp: 5000 }); });
    } },
    /* Ночные поездки: спокойный J-rock, чистая гитара, ровный бас и тёплые аккорды синтезатора */
    drive: { bpm: 104, len: 16, lvl: .52, play(i, t, b) {
      const c = [V.Em, V.CM, V.G, V.Dd][i % 4], full = i >= 8, e = b / 2; pick('e', c, [1, 2, 3, 4, 3, 2, 3, 2], t, e, full ? .19 : .25, ch('cl'), b * 1.6); pad(c, t, b * 4, .02, full ? 1300 : 900);
      for (let k = 0; k < 8; k++) low((c[0] > 43 ? c[0] - 12 : c[0]) + (k === 7 ? 12 : 0), t + k * e, e * .86, .5);
      if (full) power(c[0], t, b * 3.7, .1); [0, 2.5].forEach(k => dr('kick', t + k * b, .44)); [1, 3].forEach(k => dr('snare', t + k * b, .24)); for (let k = 0; k < 8; k++) dr('hat', t + k * e, k % 2 ? .08 : .14);
      if (full) mel(M.drive[i - 8], t, b, (n, p, d) => pl(str('e', n), p, d * .96, .36, ch('cl'), { vib: 1, bend: d > b, rel: .2 }));
    } },
    /* Финал: фортепиано и струнные, главная мелодия медленно и целиком */
    fin: { bpm: 68, len: 16, lvl: .62, play(i, t, b) {
      const c = [V.F, V.G, V.Em, V.Am, V.F, V.G, V.C, V.C][i % 8], full = i >= 8, g = ch('pn'); pad(c, t, b * 4, full ? .024 : .012, full ? 1500 : 800);
      pl(piano(c[0]), t, b * 3.8, .3, g, { rel: .4 }); [2, 3, 4, 3, 2, 3, 4].forEach((k, j) => pl(piano(c[k]), t + (j + 1) * b / 2 + jit(.008), b * 1.4, .15 * (1 + jit(.12)), g, { rel: .5 }));
      mel(M.dawn[i % 8], t, b, (n, p, d) => { pl(piano(n), p, Math.min(2.7, d + .4), .36, g, { rel: .4 }); if (full) syn('sawtooth', n, p, d * .96, .026, ch('sy'), { a: .12, r: .3, lp: 1900, det: 9 }); });
      if (full) { dr('kick', t, .3); [1.5, 3.5].forEach(k => dr('hat', t + k * b, .07)); dr('rim', t + 2 * b, .1); }
    } },
    /* Та же мелодия в миноре: одно фортепиано и ветер струнных */
    finsad: { bpm: 58, len: 16, lvl: .78, play(i, t, b) {
      const c = [V.Am, V.EG, V.CE, V.F, V.Dm, V.E, V.Am, V.Am][i % 8], g = ch('pn'); pad(c, t, b * 4, .015, 620);
      pl(piano(c[0]), t, b * 3.8, .28, g, { rel: .5 }); [[1, 2], [2, 3], [3, 2]].forEach(([k, q]) => pl(piano(c[q]), t + k * b + jit(.01), b * 1.3, .13, g, { rel: .5 }));
      if (i >= 8 || i % 4 < 3) mel(M.minor[i % 8], t, b, (n, p, d) => pl(piano(n), p, Math.min(2.7, d + .5), i >= 8 ? .36 : .27, g, { rel: .5 })); if (i >= 8) mel(M.minor[i - 8], t, b, (n, p, d) => syn('sawtooth', n - 12, p, d * .96, .017, ch('sy'), { a: .2, r: .4, lp: 1200, det: 9 }));
    } },
    /* Ночной ретровейв с редкими фразами чистой гитары */
    night: { bpm: 84, len: 8, lvl: .74, play(i, t, b) {
      const c = [[45, 0, 57, 60, 67], [38, 0, 57, 60, 65], [41, 0, 57, 60, 64], [40, 0, 55, 59, 62]][i % 4]; pad(c, t, b * 4, .024, 900);
      [0, .75, 1.5, 2, 2.75, 3.5].forEach((k, j) => syn('sawtooth', c[0] + (j === 2 || j === 5 ? 12 : 0), t + k * b, b * .6, .26, ch('bs'), { lp: 480, d: 1 }));
      for (let k = 0; k < 8; k++) syn('square', c[2 + [0, 2, 1, 2][k % 4]] + 12, t + k * b / 2, b * .4, .05, ch('ar'), { lp: 1900, d: 1 });
      dr('kick', t, .5); dr('kick', t + 1.75 * b, .32); dr('snare', t + 2 * b, .3); for (let k = 0; k < 8; k++) dr('hat', t + k * b / 2, k % 2 ? .07 : .12);
      if (M.night[i]) mel(M.night[i], t, b, (n, p, d) => pl(str('e', n), p, d * .95, .26, ch('cl'), { vib: 1 }));
    } },
    /* Акустическая гитара, спокойный перебор */
    calm: { bpm: 78, len: 16, lvl: .7, play(i, t, b) {
      const c = [V.CM, V.GB, V.A7, V.F, V.CM, V.Em, V.F, V.Gs][i % 8], g = ch('ac');
      pick('a', i % 8 === 7 ? c.map((n, k) => k === 3 ? 60 : n) : c, i % 2 ? [[0, 4], 2, 3, 4, 1, 3, 2, 3] : [[0, 3], 2, 4, 3, 1, 2, 3, 4], t, b / 2, .4, g, b * 1.7);
      if (i >= 8) mel(M.calm[i - 8], t, b, (n, p, d) => pl(str('a', n), p, d, .42, g, { rel: .3 }));
      pad(c, t, b * 4, .014, 700);
    } },
    /* Гитарный перебор триолями и стеклянная мелодия */
    romance: { bpm: 62, len: 16, lvl: .74, play(i, t, b) {
      const c = [V.F, V.G6, V.Em, V.Am, V.Dm, V.G6, V.CM, V.C][i % 8];
      pick('a', c, [0, 2, 3, 4, 3, 2, 1, 2, 3, 4, 3, 2], t, b / 3, .36, ch('ac'), b * 1.5); pad(c, t, b * 4, .011, 800);
      if (i >= 8) mel(M.romance[i - 8], t, b, (n, p, d) => pl(glass(n), p, Math.min(2.2, d + .6), .13, ch('gl'), { rel: .3 }));
    } },
    /* Чистая гитара с эхом, медленно */
    sad: { bpm: 60, len: 16, lvl: .84, play(i, t, b) {
      const c = [V.Am, V.EG, V.F, V.CE, V.Dm, V.Am, V.F, V.E][i % 8];
      pick('e', c, [0, 2, 3, 4, null, 3, 2, null], t, b / 2, .26, ch('cl'), b * 2); pad(c, t, b * 4, .013, 620);
      if (i >= 8) mel(M.sad[i - 8], t, b, (n, p, d) => pl(glass(n), p, Math.min(2.2, d + .5), .11, ch('gl'), { rel: .3 }));
    } },
    /* J-rock: глушёные струны, бас и барабаны */
    tense: { bpm: 136, len: 16, lvl: .42, play(i, t, b) {
      const n = [40, 40, 48, 50, 40, 43, 48, 47][i % 8], full = i >= 8, e = b / 2;
      if (full) [[0, 3], [3, 3], [6, 2]].forEach(([k, l]) => power(n, t + k * e, l * e * .94, .3)); else for (let k = 0; k < 8; k++) k % 8 === 0 || k === 3 || k === 6 ? power(n, t + k * e, e * .8, .28) : chug(n, t + k * e, .5);
      for (let k = 0; k < 8; k++) { low(n - 12, t + k * e, e * .9, .6); dr('hat', t + k * e, k % 2 ? .12 : .2); }
      (full ? [0, 1.5, 2.5] : [0, 1.5, 3]).forEach(k => dr('kick', t + k * b, .6)); (full ? [1, 3] : [2]).forEach(k => dr('snare', t + k * b, .42)); if (i % 8 === 0) dr('crash', t, .22);
      if (full) for (let k = 0; k < 8; k++) pl(str('e', [76, 71, 67, 71, 74, 71, 67, 71][k]), t + k * e, e * 1.4, .15, ch('cl'));
    } },
    /* Светлый J-rock: бой, бас, барабаны и ведущая гитара */
    dawn: { bpm: 132, len: 16, lvl: .42, play(i, t, b, all) {
      const n = [41, 43, 40, 45, 41, 43, 48, 48][i % 8], c = [V.F, V.G, V.EG, V.Am, V.F, V.G, V.C, V.C][i % 8], full = i >= 8, e = b / 2;
      pick('e', c, [4, 3, 2, 3, 4, 3, 2, 3], t, e, full ? .15 : .24, ch('cl'), b * 1.2); if (!full) pad(c, t, b * 4, .022, 1000);
      if (full) for (let k = 0; k < 8; k++) power(n, t + k * e, e * (k % 4 === 3 ? .5 : .92), k % 2 ? .2 : .27); else if (all > 1) power(n, t, b * 3.8, .18);
      if (all < 2) return; for (let k = 0; k < 8; k++) low(n - 12, t + k * e, e * .92, .6);
      [0, 1.5, 2].forEach(k => dr('kick', t + k * b, .56)); [1, 3].forEach(k => dr('snare', t + k * b, .4)); for (let k = 0; k < 8; k++) dr(full && k % 2 === 0 ? 'open' : 'hat', t + k * e, full ? .13 : .15); if (i % 8 === 0) dr('crash', t, .24);
      if (full) mel(M.dawn[i - 8], t, b, lead(.55));
    } },
    /* Старый рок с диска в машине */
    rock: { bpm: 138, len: 8, lvl: .41, play(i, t, b) {
      const n = [45, 45, 50, 45, 40, 50, 45, 40][i], e = b / 2;
      for (let k = 0; k < 8; k++) ['dl', 'dr'].forEach((c, j) => [n, n + ((k >> 1) % 2 ? 9 : 7)].forEach(q => pl(str('e', q), t + k * e + j * .01, e * (k % 2 ? .55 : .85), k % 2 ? .24 : .32, ch(c), { rel: .04 })));
      [0, 4, 7, 9].forEach((k, j) => low(n - 12 + k, t + j * b, b * .85, .66));
      [0, 2, 2.5].forEach(k => dr('kick', t + k * b, .58)); [1, 3].forEach(k => dr('snare', t + k * b, .46)); for (let k = 0; k < 8; k++) dr('hat', t + k * e, k % 2 ? .13 : .22); if (i === 0) dr('crash', t, .24);
      if (i >= 4) mel(M.rock[i - 4], t, b, lead(.5));
    } },
    /* Мастерская Такуми: ленивый фанк, гитара отвечает не вовремя, бас ходит сам */
    garage: { bpm: 98, len: 16, lvl: .56, play(i, t, b) {
      const c = [V.G, V.G6, V.CM, V.C, V.Am, V.Em, V.C, V.Gs][i % 8], full = i >= 8, n = c[0] > 43 ? c[0] - 12 : c[0], sw = b * .1;
      [[.5, .3], [1.5, .22], [2, .5], [3.5, .26]].forEach(([k, l]) => [2, 3, 4].forEach((q, j) => pl(str('e', c[q]), t + k * b + (k % 1 ? sw : 0) + j * .011, b * l, .19 * (1 + jit(.15)), ch('cl'), { rel: .07 })));
      [[0, 0], [.75, 0], [1.5, 7], [2, 12], [2.5, 10], [3.25, 7], [3.5, 5]].forEach(([k, q]) => low(n + q, t + k * b + (k % 1 ? sw * .6 : 0), b * .4, q ? .46 : .6));
      [0, 1.75, 2.5].forEach(k => dr('kick', t + k * b, .46)); [1, 3].forEach(k => dr(full ? 'snare' : 'rim', t + k * b, full ? .22 : .3)); for (let k = 0; k < 8; k++) dr('hat', t + k * b / 2 + (k % 2 ? sw : 0), k % 2 ? .09 : .15); if (i % 4 === 3) dr('open', t + 3.5 * b + sw, .1);
      if (full) mel(M.garage[i - 8], t, b, (m, p, d) => pl(str('e', m), p, d * .9, .34, ch('cl'), { vib: 1, bend: d > b, rel: .12 }));
    } },
    /* 88,4 FM: тихая ночная волна. Мягкие аккорды, щётки и шорох приёмника */
    radio: { bpm: 74, len: 16, lvl: .7, play(i, t, b) {
      const c = [V.F, V.Em, V.A7, V.CM, V.F, V.Em, [38, 50, 53, 57, 60], V.Gs][i % 8], sw = b * .13, g = ch('gl');
      [0, 1.5, 2.5].forEach((k, j) => c.slice(1).forEach((n, q) => pl(glass(n), t + k * b + (k % 1 ? sw : 0) + q * .014, b * (j ? .8 : 1.3), (j ? .05 : .075) * (1 + jit(.15)), g, { rel: .35 })));
      low(c[0] > 43 ? c[0] - 12 : c[0], t, b * 1.3, .5); low(c[0] > 43 ? c[0] - 12 : c[0], t + 1.5 * b + sw, b * .4, .34); low((c[0] > 43 ? c[0] - 12 : c[0]) + 7, t + 2.5 * b + sw, b * 1.2, .4);
      dr('kick', t, .34); dr('kick', t + 2.5 * b + sw, .24); [1, 3].forEach(k => dr('rim', t + k * b + .018, .13)); for (let k = 0; k < 8; k++) dr('hat', t + k * b / 2 + (k % 2 ? sw : 0), k % 2 ? .05 : .08); dr('crk', t, .12);
      if (i >= 8) mel(M.radio[i - 8], t, b, (n, p, d) => pl(piano(n), p + (Math.abs(p - t) / b % 1 ? sw : 0), Math.min(2.6, d + .3), .2, ch('pn'), { rel: .4 }));
    } },
    /* За тоннелем: фортепиано, снег и много воздуха */
    snow: { bpm: 66, len: 16, lvl: .86, play(i, t, b) {
      const c = [V.C, V.GB, V.Am, V.Em, V.F, V.CE, V.Dm, V.Gs][i % 8], g = ch('pn'); pad(c, t, b * 4, .012, 760);
      [[0, 0], [1, 2], [1.5, 3], [2, 4], [3, 3]].forEach(([k, q]) => pl(piano(c[q]), t + k * b + jit(.012), b * (q ? 1.6 : 3.4), (q ? .13 : .24) * (1 + jit(.12)), g, { rel: .5 }));
      if (i >= 8) mel(M.snow[i - 8], t, b, (n, p, d) => pl(piano(n), p, Math.min(2.7, d + .5), .27, g, { rel: .5 })); else if (i % 2) pl(glass(c[4] + 12), t + 2.5 * b, 1.6, .07, ch('gl'), { rel: .5 });
    } }
  };

  /* Оппозитный мотор: вспышки идут неровно, парами. fr(t): пар в секунду, am(t): громкость */
  function flat4(y, sr, fr, am, wrap) {
    const n = sr * .075 | 0, p = new Float32Array(n);
    for (let i = 0; i < n; i++) { const t = i / sr; p[i] = (.5 * Math.sin(PI2 * 74 * t) * Math.exp(-t * 46) + .8 * Math.sin(PI2 * 151 * t) * Math.exp(-t * 60) + .8 * Math.sin(PI2 * 318 * t) * Math.exp(-t * 95) + .5 * Math.sin(PI2 * 560 * t) * Math.exp(-t * 150) + .2 * Math.sin(PI2 * 1130 * t) * Math.exp(-t * 240)) * Math.min(1, i / 30); }
    let ph = 1, half = 1;
    for (let i = 0; i < y.length; i++) {
      const t = i / sr; let a = 0; ph += fr(t) / sr; if (ph >= 1) { ph -= 1; half = 0; a = 1; } else if (!half && ph >= .56) { half = 1; a = .62; }
      if (a) { a *= am(t) * (1 + jit(.07)); for (let k = 0; k < n; k++) { const j = i + k; if (j < y.length) y[j] += p[k] * a; else if (wrap) y[j - y.length] += p[k] * a; } }
    }
  }
  const seg = pts => t => { for (let i = 1; i < pts.length; i++) if (t < pts[i][0]) { const [a, x] = pts[i - 1], [b, z] = pts[i]; return x + (z - x) * (t - a) / (b - a); } return pts[pts.length - 1][1]; };
  /* Звон: частота, громкость, затухание */
  /* Затухающая синусоида считается рекуррентно, без синусов и экспонент на каждый отсчёт, и обрывается, когда её уже не слышно */
  const damp = (y, sr, at, n, f, d, v, soft) => { const w = PI2 * f / sr, r = Math.exp(-d / sr), c = 2 * r * Math.cos(w), q = r * r, L = y.length, e = soft ? Math.min(n, Math.ceil(sr / soft)) : 0; let a = 0, b = r * Math.sin(w), j = at + 1; for (let k = 1; k < n; k++, j++) { if (j >= L) j -= L; y[j] += k < e ? v * b * k / sr * soft : v * b; const z = c * b - q * a; a = b; b = z; } };
  const ding = (y, sr, at, v, parts) => { const s = at * sr | 0; for (const [f, g, d] of parts) damp(y, sr, s, Math.min(y.length - s, Math.ceil(11 / d * sr)), f, d, g * v, 700); };

  /* Фоновые петли */
  const AV = { rain: .13, city: .045, engine: .085, cafe: .11, wind: .09, birds: .04, sea: .12, hum: .06 };
  const LOOP = {
    rain: () => mk('rain', 6, (y, sr) => {
      let a = 0, b = 0; loop(y, sr, () => { a += .3 * (rnd() * 2 - 1 - a); b += .035 * (a - b); return (a - b) * .3; });
      for (let k = 0; k < 1300; k++) { const at = rnd() * y.length | 0, f = 900 + rnd() * 3600, d = 260 + rnd() * 600, v = .04 + .5 * Math.pow(rnd(), 4), n = sr * .014 | 0; damp(y, sr, at, n, f, d, v); }
    }, 2),
    city: () => mk('city', 9, (y, sr) => { let a = 0, b = 0; loop(y, sr, t => { a += .045 * (rnd() * 2 - 1 - a); b += .05 * (a - b); return b * 5 * (1 + .25 * Math.sin(PI2 * t / 4.5)); }); }, 2),
    engine: () => mk('engine', 3.5, (y, sr) => { let a = 0, b = 0; loop(y, sr, () => { a += .06 * (rnd() * 2 - 1 - a); b += .2 * (a - b); return b * .35; }); const m = new Float32Array(y.length); flat4(m, sr, () => 119 / (y.length / sr), () => 1, true); norm(m, .8); for (let i = 0; i < y.length; i++) y[i] += m[i]; }),
    /* Кофейня: негромкий гул голосов и звон ложек */
    cafe: () => mk('cafe', 9, (y, sr) => {
      const N = 5, z = Array.from({ length: N }, () => { const f = 380 + rnd() * 520, a = rnd() * 7, k = 3.2 + rnd() * 2.4, b = rnd() * 7; return { p: 0, q: 0, c: 2 * .985 * Math.cos(PI2 * f / sr), a: Math.sin(a), A: Math.cos(a), k: Math.sin(k / sr), K: Math.cos(k / sr), b: Math.sin(b), B: Math.cos(b) }; }), j = Math.sin(.7 / sr), J = Math.cos(.7 / sr);
      loop(y, sr, () => { const x = (rnd() * 2 - 1) * .02; let s = 0; for (let i = 0; i < N; i++) { const v = z[i], o = x + v.c * v.p - .970225 * v.q; v.q = v.p; v.p = o; if (v.a > 0 && v.b > 0) s += o * v.a * v.b; const a = v.a * v.K + v.A * v.k, b = v.b * J + v.B * j; v.A = v.A * v.K - v.a * v.k; v.a = a; v.B = v.B * J - v.b * j; v.b = b; } return s; }); norm(y, .55);
      for (let k = 0; k < 7; k++) { const at = rnd() * (y.length - sr), f = 2600 + rnd() * 1900, g = .1 + rnd() * .2; for (let i = 0; i < sr * .4; i++) y[(at | 0) + i] += g * (Math.sin(PI2 * f * i / sr) + .5 * Math.sin(PI2 * f * 1.51 * i / sr)) * Math.exp(-i / sr * 17); }
    }, 2),
    wind: () => mk('wind', 10, (y, sr) => { let a = 0, b = 0, c = 0; const p = rnd() * 7; loop(y, sr, t => { const k = .02 + .022 * (1 + Math.sin(PI2 * t / 5 + p)) + .01 * Math.sin(PI2 * t / 2 + 1); a += k * (rnd() * 2 - 1 - a); b += k * (a - b); c += .004 * (b - c); return (b - c) * (5 + 3.4 * Math.sin(PI2 * t / 5 + p)); }); norm(y, .8); }, 2),
    /* Море у причала: волна приходит раз в шесть секунд, слева и справа не одновременно */
    sea: () => mk('sea', 12, (y, sr, c) => { let a = 0, b = 0; loop(y, sr, t => { const w = Math.pow(Math.max(0, Math.sin(PI2 * t / 6 + c * .7)), 2) * (1 + .35 * Math.sin(PI2 * t / 12)); a += (.035 + .3 * w) * (rnd() * 2 - 1 - a); b += .012 * (a - b); return (a - b) * (.32 + 1.1 * w); }); norm(y, .8); }, 2),
    /* Насосная: гул сети и неторопливый ход машины */
    hum: () => mk('hum', 4, (y, sr, c) => { let a = 0; loop(y, sr, t => { a += .08 * (rnd() * 2 - 1 - a); const p = .85 + .15 * Math.sin(PI2 * t * 2); return p * (.32 * Math.sin(PI2 * 50 * t) + .4 * Math.sin(PI2 * 100 * t + c) + .3 * Math.sin(PI2 * 200 * t) + .17 * Math.sin(PI2 * 300 * t + c) + .07 * Math.sin(PI2 * 400 * t) + .1 * Math.sin(PI2 * 147 * t + c)) + a * 1.1 * (1 + .5 * Math.sin(PI2 * t * 4)); }); norm(y, .8); }, 2),
    /* Утренние птицы: короткие посвисты с паузами */
    birds: () => mk('birds', 11, (y, sr) => {
      let a = 0; loop(y, sr, () => { a += .03 * (rnd() * 2 - 1 - a); return a * .5; }); for (let k = 0; k < 13; k++) { let at = rnd() * (y.length - sr * 1.2) | 0; const f = 2700 + rnd() * 2100, m = 2 + (rnd() * 4 | 0), g = .16 + rnd() * .5, up = rnd() < .5 ? 1 : -1; for (let q = 0; q < m; q++) { const L = sr * (.05 + rnd() * .06) | 0; let ph = 0; for (let i = 0; i < L; i++) { const u = i / L; ph += PI2 * (f + up * 700 * u + 260 * Math.sin(u * 9)) / sr; y[at + i] += g * Math.sin(ph) * Math.sin(Math.PI * u); } at += L + sr * (.03 + rnd() * .07) | 0; } }
    }, 2)
  };
  /* Машина проезжает мимо */
  function car(t) {
    const s = ac.createBufferSource(), q = fl('bandpass', 260, .8, 0, gn(1, sfx)), g = gn(0), dir = rnd() < .5 ? -1 : 1, p = pn(0, q), v = .05 + rnd() * .06; s.buffer = LOOP.city(); s.loop = true; s.playbackRate.value = 3; s.connect(g); g.connect(p);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 2.2); g.gain.linearRampToValueAtTime(0, t + 4.8); q.frequency.setValueAtTime(260, t); q.frequency.linearRampToValueAtTime(620, t + 2.2); q.frequency.linearRampToValueAtTime(240, t + 4.8);
    if (p.pan) { p.pan.setValueAtTime(-.8 * dir, t); p.pan.linearRampToValueAtTime(.8 * dir, t + 4.8); } s.start(t, rnd() * 8); s.stop(t + 5);
  }

  /* Короткие звуки */
  const FV = { engine: .3, gap: .18, away: .25, door: .55, bell: .16, ring: .17, can: .4, notify: .19, click: .15, pick: .2, save: .16, chapter: .34, day: .22, idle: .26, keys: .2, knock: .42 }, UI = { click: 1, pick: 1, save: 1, chapter: 1, day: 1 };
  const FX = {
    engine: [2.9, (y, sr) => { for (let k = 0; k < 6; k++) ding(y, sr, k * .115, .5, [[92, 1, 30], [186, .6, 40], [410, .35, 60], [1250, .12, 90]]); const m = new Float32Array(y.length); flat4(m, sr, seg([[0, 6], [.66, 8], [1, 42], [1.5, 24], [2.1, 14], [2.9, 13]]), seg([[0, 0], [.64, 0], [.8, 1], [1.2, 1], [2.1, .6], [2.8, 0]])); norm(m, .9); for (let i = 0; i < y.length; i++) y[i] += m[i]; }],
    gap: [3.3, (y, sr) => { flat4(y, sr, seg([[0, 15], [1, 50], [1.6, 50], [2.3, 78], [3.3, 40]]), seg([[0, .5], [.9, 1], [1.02, .28], [1.55, .24], [1.75, 1.15], [2.4, 1.1], [3.2, 0]])); norm(y, .95); }],
    away: [3.4, (y, sr) => { flat4(y, sr, seg([[0, 18], [.9, 62], [.98, 41], [1.9, 64], [1.98, 46], [3.4, 60]]), seg([[0, .7], [.5, 1], [1.4, .55], [2.4, .22], [3.3, 0]])); let a = 0; for (let i = 0; i < y.length; i++) { a += Math.max(.02, .5 * Math.exp(-i / sr * 1.1)) * (y[i] - a); y[i] = a; } norm(y, .95); }],
    door: [.6, (y, sr) => { ding(y, sr, 0, .9, [[84, .7, 20], [167, .8, 30], [345, .6, 42], [640, .45, 60], [1180, .25, 85]]); ding(y, sr, .03, .5, [[720, .4, 90], [1650, .25, 140], [2900, .12, 190]]); for (let i = 0; i < sr * .05; i++) y[i] += (rnd() - .5) * .7 * Math.exp(-i / sr * 160); norm(y, .95); }],
    knock: [.7, (y, sr) => { ding(y, sr, 0, 1, [[92, 1, 26], [181, .6, 38]]); ding(y, sr, .01, .5, [[610, .35, 60], [1240, .22, 85], [2380, .12, 120]]); for (let i = 0; i < sr * .09; i++) y[i] += (rnd() - .5) * .55 * Math.exp(-i / sr * 62); for (let i = sr * .12 | 0; i < sr * .5; i++) y[i] += (rnd() - .5) * .07 * Math.exp(-(i / sr - .12) * 11); norm(y, .9); }],
  bell: [1.7, (y, sr) => { const p = [[2093, 1, 3.6], [2794, .5, 5], [4186, .35, 7], [5588, .18, 11]]; ding(y, sr, 0, .7, p); ding(y, sr, .14, 1, p.map(([f, g, d]) => [f * .84, g, d])); norm(y, .9); }],
    ring: [2.3, (y, sr) => { [0, 1.1].forEach(z => [88, 83, 79, 83, 88, 83].forEach((n, k) => ding(y, sr, z + k * .13, 1, [[hz(n), 1, 11], [hz(n) * 2, .35, 15], [hz(n) * 4, .15, 26]]))); norm(y, .95); }],
    can: [1, (y, sr) => { ding(y, sr, 0, 1, [[118, 1, 24], [236, .5, 34], [520, .3, 50]]); [.17, .25, .31, .35].forEach((z, k) => ding(y, sr, z, .7 - k * .13, [[1430, .5, 34], [2210, .35, 44], [3170, .25, 60], [330, .4, 45]])); norm(y, .9); }],
    notify: [.8, (y, sr) => { ding(y, sr, 0, .8, [[880, 1, 9], [1760, .25, 14], [3520, .08, 24]]); ding(y, sr, .13, 1, [[1174.7, 1, 7], [2349.3, .25, 12], [4698.6, .08, 22]]); norm(y, .9); }],
    click: [.09, (y, sr) => { ding(y, sr, 0, 1, [[740, 1, 60], [1480, .4, 90]]); norm(y, .8); }],
    pick: [.5, (y, sr) => { ding(y, sr, 0, .8, [[659.3, 1, 14], [1318.5, .3, 22]]); ding(y, sr, .07, 1, [[987.8, 1, 11], [1975.5, .3, 18]]); norm(y, .85); }],
    save: [.9, (y, sr) => { [72, 76, 79].forEach((n, k) => ding(y, sr, k * .08, .8, [[hz(n), 1, 7], [hz(n) * 2, .3, 12], [hz(n) * 3, .1, 18]])); norm(y, .85); }],
    /* Начало главы: два низких удара навстречу друг другу и вздох воздуха */
    chapter: [2.2, (y, sr) => { [0, .24].forEach((z, k) => { let p = 0; for (let i = z * sr | 0, j = 0; i < y.length; i++, j++) { const t = j / sr; p += PI2 * (52 + (k ? 60 : 44) * Math.exp(-t * 26)) / sr; y[i] += Math.sin(p) * Math.exp(-t * (k ? 3.4 : 9)) * (k ? 1 : .8); } }); let a = 0; for (let i = 0; i < y.length; i++) { const t = i / sr; a += (.05 + .2 * Math.exp(-Math.pow((t - .25) * 4, 2))) * (rnd() * 2 - 1 - a); y[i] += a * .5 * Math.exp(-Math.pow((t - .28) * 2.4, 2)); } norm(y, .9); }],
    /* Новый день: два коротких удара по дереву */
    day: [1.3, (y, sr) => { ding(y, sr, 0, .8, [[392, 1, 9], [1080, .3, 26], [98, .7, 13]]); ding(y, sr, .15, 1, [[587.3, 1, 7], [1620, .25, 24], [147, .5, 12]]); norm(y, .85); }],
    /* Десять секунд холостого хода, которые Аой получит в три часа ночи */
    idle: [6, (y, sr) => { let a = 0; for (let i = 0; i < y.length; i++) { a += .06 * (rnd() * 2 - 1 - a); y[i] = a * .16; } flat4(y, sr, () => 13.5, seg([[0, 0], [.5, 1], [4.4, 1], [6, 0]])); norm(y, .9); for (let i = 0; i < sr * .5; i++) { y[i] *= i / (sr * .5); y[y.length - 1 - i] *= i / (sr * .5); } }],
    keys: [1.1, (y, sr) => { for (let k = 0; k < 9; k++) ding(y, sr, .02 + rnd() * .42, .3 + rnd() * .6, [[2300 + rnd() * 2600, 1, 22], [5200 + rnd() * 1500, .5, 34]]); norm(y, .85); }]
  };

  /* ---------- Отдельный поток ----------
     Готовые звуки он отдаёт игре, поэтому на слабом телефоне текст и погода не дёргаются, пока готовится музыка. Сначала то, что звучит сейчас (now), потом тема, потом заготовки (later) */
  if (aside) {
    let theme = '', i = 0, on = false; const now = [], later = [], one = k => k.startsWith('fx_') ? mk(k, ...FX[k.slice(3)]) : LOOP[k]();
    const step = () => { if (now.length) one(now.shift()); else if (theme) { if (i < TH[theme].len) TH[theme].play(i++, 0, .5, 2); else { postMessage(theme); theme = ''; } } else if (later.length) one(later.shift()); else { on = false; return; } setTimeout(step, 0); };
    dry = 1; onmessage = e => { const m = e.data; if (m.rate) ac = { sampleRate: m.rate }; if (m.now) now.push(m.now); if (m.theme) { theme = m.theme; i = 0; } if (m.later) later.push(...m.later); if (!on) { on = true; setTimeout(step, 0); } }; return;
  }
  /* Если браузер не даёт отдельный поток или тот молчит шесть секунд, всё считается здесь же, маленькими порциями */
  let aid = null, due = null, wait = [], dogT = 0;
  const dog = () => { clearTimeout(dogT); if (due || wait.length) dogT = setTimeout(fire, 6000); };
  function hire() {
    try {
      const w = new Worker(URL.createObjectURL(new Blob([`'use strict';(${SND})(true)`], { type: 'text/javascript' })));
      w.onmessage = e => {
        const m = e.data; if (typeof m === 'string') { const d = due; if (d && d.n === m) { due = null; d.go(); } return dog(); }
        const [id, l] = m; if (!B[id]) { const b = ac.createBuffer(l.length, l[0].length, ac.sampleRate); l.forEach((y, c) => b.getChannelData(c).set(y)); B[id] = b; } wait = wait.filter(([k, f]) => !B[k] || f()); dog();
      };
      w.onerror = e => { e.preventDefault(); fire(); }; w.postMessage({ rate: ac.sampleRate }); aid = w;
    } catch (e) { }
  }
  function fire() { if (!aid) return; aid.terminate(); aid = null; clearTimeout(dogT); const d = due, l = wait; due = null; wait = []; if (d) d.warm(); l.forEach(x => x[1]()); }

  /* Управление */
  function init() {
    if (ac) { if (ac.state !== 'running' && !document.hidden && !asleep) ac.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    try { ac = new C(); } catch (e) { return; }
    const lim = ac.createDynamicsCompressor(); lim.threshold.value = -7; lim.knee.value = 5; lim.ratio.value = 14; lim.attack.value = .003; lim.release.value = .18; lim.connect(ac.destination);
    mus = gn(0, lim); sfx = gn(0, lim);
    rvb = ac.createConvolver(); rvb.buffer = mk('ir', 2.1, (y, sr) => { let a = 0; for (let i = 0; i < y.length; i++) { const t = i / sr; a += (.7 - .25 * Math.min(1, t)) * (rnd() * 2 - 1 - a); y[i] = a * Math.exp(-t * 3.3) * Math.min(1, t * 80); } }, 2); rvb.connect(mus);
    dly = ac.createDelay(1.5); const lp = fl('lowpass', 2600, .5, 0, gn(.7, mus)), fb = gn(.33, dly); dly.connect(lp); lp.connect(fb);
    volume(); timer = setInterval(tick, 120); hire(); music(wantM); ambient(wantA); if (aid) aid.postMessage({ later: Object.keys(FX).map(k => 'fx_' + k) });
  }
  function volume() { if (!ac) return; const t = ac.currentTime; mus.gain.setTargetAtTime(cfg.mute ? 0 : cfg.music * 2, t, .05); sfx.gain.setTargetAtTime(cfg.mute ? 0 : cfg.sfx / .6, t, .05); }
  function tick() {
    if (!ac || ac.state !== 'running') return; const now = ac.currentTime;
    if (T) { if (nextBar < now) nextBar = now + .08; while (nextBar < now + .7) { const b = 60 / T.bpm; T.play(bar % T.len, nextBar, b, bar); nextBar += b * 4; bar++; } }
    if (amb && amb.n === 'city' && nextCar < now + .3) { car(now + .3); nextCar = now + 7 + rnd() * 9; }
  }
  function music(n) {
    wantM = n; if (!ac || cur === n) return; cur = n; const t = ac.currentTime, old = bus;
    if (old) { [old.o, old.r, old.d].forEach(g => { g.gain.setValueAtTime(old.v, t); g.gain.linearRampToValueAtTime(0, t + .9); }); setTimeout(() => [old.o, old.r, old.d].forEach(g => g.disconnect()), 6000); }
    T = null; bus = null; const N = TH[n], id = ++turn; let i = 0; if (!N) return;
    const o = bus = { v: N.lvl, o: gn(N.lvl, mus), r: gn(N.lvl, rvb), d: gn(N.lvl, dly) }; R = {}; dly.delayTime.setValueAtTime(45 / N.bpm, t);
    /* Струны темы рассчитываются до её начала */
    const go = () => { if (id !== turn) return; T = N; bus = o; bar = 0; nextBar = Math.max(ac.currentTime + .1, t + (old ? .5 : .12)); };
    function warm() {
      if (id !== turn) return; dryT = performance.now(); made = 0; dry = 1; try { while (i < N.len && performance.now() - dryT < 10) { N.play(i, 0, .5, 2); i++; } } catch (e) { if (e !== WAIT) throw e; } finally { dry = 0; }
      if (i < N.len) return setTimeout(warm, 12); go();
    }
    if (aid) { due = { n, go, warm }; aid.postMessage({ theme: n }); dog(); } else warm();
  }
  function ambient(n) {
    wantA = n; if (!ac) return; const k = LOOP[n] ? n : 'none', t = ac.currentTime; if ((amb ? amb.n : 'none') === k) return;
    if (amb) { amb.g.gain.setTargetAtTime(0, t, .35); amb.s.stop(t + 2.5); amb = null; } if (k === 'none') return;
    const start = () => {
      if (wantA !== n || amb) return; const s = ac.createBufferSource(), g = gn(0, sfx), t = ac.currentTime; s.buffer = LOOP[k](); s.loop = true; s.connect(g); s.start(t); g.gain.setTargetAtTime(AV[k], t, .5); amb = { n: k, s, g }; nextCar = t + 2 + rnd() * 4;
      if (k === 'engine') { const l = ac.createOscillator(), d = gn(.02, s.playbackRate); l.frequency.value = .11; l.connect(d); l.start(t); s.onended = () => l.stop(); }
    };
    if (!aid || B[k]) return start(); wait.push([k, start]); aid.postMessage({ now: k }); dog();
  }
  /* Два звука подряд (дверь, потом мотор) не накладываются друг на друга */
  function play(n) { if (!ac || !FX[n]) return; const d = FX[n], s = ac.createBufferSource(); s.buffer = mk('fx_' + n, d[0], d[1]); s.connect(gn(FV[n], sfx)); if (UI[n]) return s.start(ac.currentTime); const t = Math.max(ac.currentTime, fxT); s.start(t); fxT = t + Math.min(.5, d[0]); }
  /* Реле поворотников: щёлк-щёлк, пока на экране мигает аварийка */
  function tick2(on) {
    if (!ac || !!relay === on) return; if (!on) { const r = relay; relay = null; r.g.gain.setTargetAtTime(0, ac.currentTime, .08); r.s.stop(ac.currentTime + .5); return; }
    const s = ac.createBufferSource(), g = gn(.1, sfx); s.buffer = mk('relay', .8, (y, sr) => { ding(y, sr, 0, 1, [[2100, 1, 190], [3300, .6, 260], [420, .5, 120]]); ding(y, sr, .4, .7, [[1700, 1, 210], [2800, .5, 280], [360, .5, 130]]); norm(y, .8); }); s.loop = true; s.connect(g); s.start(); relay = { s, g };
  }
  /* Свёрнутая игра молчит. То же самое, когда приложение сообщает о звонке или уходе в фон */
  const sleep = () => { if (ac) document.hidden || asleep ? ac.suspend() : ac.resume(); }; document.addEventListener('visibilitychange', sleep);
  /* Фон ближайших сцен готовится заранее, по одному, пока игрок читает */
  function prep(l) { if (aid) { l = l.filter(k => LOOP[k] && !B[k]); if (l.length) aid.postMessage({ later: l }); return; } const k = l.shift(); if (!k || !ac) return; if (LOOP[k]) LOOP[k](); setTimeout(prep, 150, l); }
  return { init, volume, music, ambient, play, prep, sleep, tick: tick2, info: () => ac ? { state: ac.state, music: cur, air: amb && amb.n, at: ac.currentTime, on: !!T, aside: !!aid, made: Object.keys(B).length } : null };
};
const snd = SND();

