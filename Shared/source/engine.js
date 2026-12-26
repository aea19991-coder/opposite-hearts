/* ===== ДВИЖОК ===== */
const $ = id => document.getElementById(id), ROOT = document.documentElement;
{ const f = document.createElement('div'); f.style.cssText = 'display:flex;flex-direction:column;row-gap:1px;position:absolute;visibility:hidden'; f.innerHTML = '<b></b><b></b>'; document.body.appendChild(f); if (!f.scrollHeight) ROOT.classList.add('nogap'); f.remove(); } /* см. конец стилей */
/* Голоса. a t y r m e и b o n стоят на экране, k u d q p только говорят, x — случайный человек, его имя написано прямо в строке сценария */
const NAMES = { a: 'Аой', t: 'Такуми', y: 'Юи', r: 'Рё', m: 'Мики', e: 'Эран', b: 'Сакаи', o: 'Ода', n: 'Нао', k: 'Кадзу', u: 'Тору', d: 'Дежурная', q: 'Мама', p: 'Отец Юи' };
const KANA = { a: 'アオイ', t: 'タクミ', y: 'ユイ', r: 'リョウ', m: 'ミキ', e: 'エラン', b: 'サカイ', o: 'オダ', n: 'ナオ', k: 'カズ', u: 'トオル', d: 'FM 88,4', q: 'お母さん', p: '森田' };
const SPR = { a: 'aoi', t: 'tak', y: 'yui', r: 'ryo', m: 'mik', e: 'era', b: 'sak', o: 'oda', n: 'nao' };
const COL = { a: '#7fb4ff', t: '#ffb35c', y: '#a5dfa8', r: '#c3a4ea', m: '#ff9fc4', e: '#f1ece0', b: '#b7c3d9', o: '#8fd0e6', n: '#ff9a62', k: '#e6cd74', u: '#8bd3b4', d: '#8ee6ff', q: '#f3b9c9', p: '#cdb594', x: '#b3b8dc' };
const calmOS = matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---------- Хранилище: при недоступном localStorage игра работает без сохранения. У версии 2.2 свои ключи (oh22_), данные прежних версий (oh21_, oh2_ и oh_) только читаются ---------- */
const OWN = 'oh22_';
/* В приложении каждое сохранение лежит отдельным файлом, а хранилище браузера остаётся второй копией. При запуске верны файлы: они записываются сразу, даже если телефон закроет игру посреди фразы */
const BOX = (() => {
  if (!APP) return null; const b = {}, d = window.OHDATA, own = k => k.startsWith(OWN), here = () => { try { return Object.keys(localStorage).filter(own); } catch (e) { return []; } };
  if (d && d[OWN + 'ver']) {
    Object.keys(d).filter(own).forEach(k => { b[k] = d[k]; });
    try { here().forEach(k => { if (!(k in b)) localStorage.removeItem(k); }); for (const k in b) if (localStorage.getItem(k) !== b[k]) localStorage.setItem(k, b[k]); } catch (e) { }
  } else here().forEach(k => { b[k] = localStorage.getItem(k); tell('put', k, b[k]); });
  return b;
})();
const store = {
  raw(k) { try { const v = BOX && k.startsWith(OWN) ? BOX[k] : localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch (e) { return null; } },
  get(k, d) { const v = store.raw(OWN + k); return v === null ? d : v; },
  set(k, v) { const n = OWN + k, t = JSON.stringify(v); let ok = false; if (BOX) { BOX[n] = t; tell('put', n, t); ok = true; } try { localStorage.setItem(n, t); ok = true; } catch (e) { } return ok; },
  del(k) { const n = OWN + k; if (BOX) { delete BOX[n]; tell('del', n); } try { localStorage.removeItem(n); } catch (e) { } }
};
const cfg = Object.assign({ speed: 24, auto: 1, music: .5, sfx: .6, mute: false, anim: !calmOS, cam: !calmOS }, store.get('cfg', null) || oldCfg());
function oldCfg() { const a = store.raw('oh21_cfg') || store.raw('oh2_cfg'), b = store.raw('oh_cfg'), o = {}; if (a) return a; if (b && store.raw('oh_ver') === 2) ['speed', 'music', 'sfx', 'mute'].forEach(k => { if (k in b) o[k] = b[k]; }); return o; }
/* Прочитанные строки, открытые картинки и ответы, которые уже выбирались в любом из прохождений */
const seen = new Set(store.get('seen', [])), gal = new Set(store.get('gal', [])), tried = new Set(store.get('tried', []));

/* ---------- Разбор сценария ----------
   == узел; @команда; ? вопрос; * ответ | последствия | подсказка | узел; -> узел; {условие} перед строкой или ответом.
   Строки с @@ (иллюстрация, запись в журнале) крепятся к следующей операции */
const SAY = /^(m?[atyrmebonkudqp])(?:\.(\w+))?: (.*)$/, SAYX = /^x\.([^:]{2,24}): (.*)$/;
function parseStory(src) {
  const nodes = {}; let cur = null, choice = null, pre = null;
  const add = op => { if (pre) { op.pre = pre; pre = null; } cur.push(op); };
  src.split(/\r?\n/).forEach(raw => {
    let l = raw.trim(); if (!l) return;
    let m = l.match(/^== (\w+)/); if (m) { cur = nodes[m[1]] = []; choice = null; pre = null; return; }
    if (!cur) return;
    if ((m = l.match(/^@@(\w+)\s*(.*)$/))) { (pre = pre || []).push({ k: m[1], arg: m[2] }); return; }
    if (l[0] === '?') { choice = { k: 'choice', who: '', text: l.slice(1).trim(), opts: [] }; add(choice); return; }
    if (l[0] === '*') { l = l.slice(1).trim(); const q = l.match(/^\{(.+?)\}\s*(.*)$/), p = (q ? q[2] : l).split('|').map(s => s.trim()); choice.opts.push({ text: p[0], fx: p[1], toast: p[2], to: p[3], cond: q ? cond(q[1]) : null }); return; }
    if (l.startsWith('->')) { add({ k: 'go', to: l.slice(2).trim() }); return; }
    if ((m = l.match(/^@if (.+) -> (\w+)$/))) { add({ k: 'if', cond: cond(m[1]), to: m[2] }); return; }
    if ((m = l.match(/^@(\w+)\s*(.*)$/))) { add({ k: m[1], arg: m[2] }); return; }
    const op = { k: 'say', who: '' };
    if ((m = l.match(/^\{(.+?)\}\s*(.*)$/))) { op.cond = cond(m[1]); l = m[2]; }
    if ((m = l.match(SAY))) { op.who = m[1]; op.emo = m[2]; l = m[3]; } else if ((m = l.match(SAYX))) { op.who = 'x'; op.name = m[1]; l = m[2]; }
    op.text = l; add(op);
  });
  return nodes;
}
function cond(c) { const fn = new Function('A', 'H', 'T', 'Y', 'R', 'W', 'S', 'K', 'f', 'return !!(' + c + ')'); return s => fn(s.v.a, s.v.h, s.v.t, s.v.y, s.v.r, s.v.w, s.strikes, keyCount(s), s.f); }
const keyCount = s => ['honest', 'bounds', 'helped', 'kept'].filter(k => s.f[k]).length;
const STORY = parseStory($('story').textContent);
/* Какая иллюстрация должна быть на экране в этом месте сценария: зависит только от места, поэтому подходит к любому сохранению */
function cgAt(n, i) {
  let cg = ''; const ops = STORY[n] || [];
  for (let j = 0; j <= i && j < ops.length; j++) { (ops[j].pre || []).forEach(p => { if (p.k === 'cg') cg = p.arg === '-' ? '' : p.arg; }); if (j < i && /^(bg|ch|end)$/.test(ops[j].k)) cg = ''; }
  return cg && hasPic('s_cg_' + cg) ? cg : '';
}

/* ---------- Состояние ----------
   v: отношения; f: сюжетные флаги (кто что знает, кому помог, что обещал); picks: сделанные ответы вида «узел:номер»; jr: журнал */
function newState() {
  return { n: 'start', i: 0, v: { a: 35, h: 5, t: 85, y: 45, r: 20, w: 0 }, strikes: 0, f: {}, picks: [], log: [], met: [], jr: [], view: { bg: '', cars: [], chars: [], emo: {}, music: '', amb: '', fx: 'none', ch: '' } };
}
/* Запись в журнал: ch глава, ev событие, pick решение и то, как оно отозвалось */
function mark(s, k, key, t) { if (!s.jr.some(e => e[0] === k && e[1] === key)) s.jr.push([k, key, t]); }
/* Изменение доверия (a,t,y,r), интереса Аой и Юи (h,w) и сюжетных флагов */
function changeStat(s, key, d) { s.v[key] = Math.max(0, Math.min(100, s.v[key] + d)); }
function applyFx(s, fx) {
  const notes = [], was = Object.assign({}, s.v);
  (fx || '').split(/\s+/).filter(Boolean).forEach(t => {
    if (t.includes('?')) { const [c, r] = t.split('?'); if (!s.f[c]) return; t = r; if (t === 'kept') notes.push('Ты сдержал обещание'); if (t === 'broke') notes.push('Ты нарушил обещание'); }
    const m = t.match(/^([ahtyrw])([+-]\d+)$/);
    if (m) changeStat(s, m[1], +m[2]); else if (t === 'strike') s.strikes++; else s.f[t] = 1;
  });
  let p = s.jr.length - 1; while (p >= 0 && s.jr[p][0] !== 'pick') p--;
  if (p >= 0) for (const k in s.v) if (s.v[k] !== was[k]) s.jr[p][4][k] = (s.jr[p][4][k] || 0) + s.v[k] - was[k];
  return notes;
}
/* Общий шаг сценария: возвращает операцию, на которой нужно остановиться */
function advance(s, hook) {
  for (let guard = 0; guard < 500; guard++) {
    const ops = STORY[s.n]; if (!ops) throw Error('Нет узла ' + s.n);
    const op = ops[s.i]; if (!op) throw Error('Обрыв узла ' + s.n);
    if (op.pre) op.pre.forEach((p, j) => { if (p.k === 'ev') mark(s, 'ev', s.n + ':' + s.i + ':' + j, p.arg); else if (hook) hook(p, s); });
    if (op.k === 'go') { s.n = op.to; s.i = 0; continue; }
    if (op.k === 'if') { if (op.cond(s)) { s.n = op.to; s.i = 0; } else s.i++; continue; }
    if (op.k === 'set') { applyFx(s, op.arg); s.i++; continue; }
    if (op.k === 'say') { if (op.cond && !op.cond(s)) { s.i++; continue; } meet(s, op); return op; }
    if (op.k === 'ch') mark(s, 'ch', s.n + ':' + s.i, op.arg);
    if (op.k === 'choice' || op.k === 'ch' || op.k === 'end') return op;
    if (hook) hook(op, s); s.i++;
  }
  throw Error('Зацикливание в ' + s.n);
}
/* Ответы, доступные сейчас: у некоторых есть условие. Номер ответа всегда считается по полному списку, поэтому сохранения не путаются */
const openOpts = (s, op) => op.opts.map((o, i) => i).filter(i => !op.opts[i].cond || op.opts[i].cond(s));
function pick(s, op, i) {
  const o = op.opts[i]; s.jr.push(['pick', s.n + ':' + s.i, op.text, o.text, {}]); const notes = applyFx(s, o.fx);
  s.picks.push(s.n + ':' + i); s.n = o.to; s.i = 0; return [o.toast, ...notes].filter(Boolean);
}
/* Команды сценария меняют только описание сцены; на экран его выводит change() */
function viewCmd(o, s) {
  const v = s.view, a = o.arg.trim();
  if (o.k === 'bg') { const [n, cars] = a.split(/\s+/); v.bg = n; v.cars = cars ? cars.split(',') : []; }
  else if (o.k === 'c') { v.chars = a ? a.split(/\s+/) : []; v.chars.forEach(c => { v.emo[c] = 'neutral'; if (!s.met.includes(c)) s.met.push(c); }); }
  else if (o.k === 'm') v.music = a; else if (o.k === 'a') v.amb = a; else if (o.k === 'fx') v.fx = a;
}
const chapName = arg => { const [n, t] = arg.split('|'); return [n === 'E' ? 'Эпилог' : 'Глава ' + n, t]; };
const isMsg = o => o.who.length > 1, whoOf = o => isMsg(o) ? o.who[1] : o.who;
const nameOf = o => o.who === 'x' ? o.name : NAMES[whoOf(o)] || '', label = o => nameOf(o) ? nameOf(o) + (isMsg(o) ? ', сообщение' : '') : '';
function meet(s, o) { const c = whoOf(o); if (c && c !== 'x' && c !== 'e' && !s.met.includes(c)) s.met.push(c); }
function note(s, o) { const last = s.log[s.log.length - 1]; if (!last || last[1] !== o.text) { s.log.push([label(o), o.text]); if (s.log.length > 220) s.log.shift(); } }
/* Пройти сценарий без экрана по списку ответов до нужного места. guide отвечает там, где в списке ответа нет */
function replay(picks, stop, guide) {
  const s = newState(); let k = 0;
  try {
    for (let g = 0; g < 5000; g++) {
      const o = advance(s, viewCmd); if (o.k === 'ch') s.view.ch = o.arg.split('|').slice(0, 2).join('|'); if (stop(s, o)) return s; if (o.k === 'end') return null;
      if (o.k === 'choice') {
        const open = openOpts(s, o), p = (picks[k] || '').split(':'); let i = p[0] === s.n ? +p[1] : guide ? guide(s, o, open) : -1; if (p[0] === s.n) k++; if (!open.includes(i)) { if (!guide) return null; i = open[0]; }
        note(s, o); s.log.push(['>', o.opts[i].text]); pick(s, o, i);
      } else { if (o.k === 'say') { note(s, o); if (o.emo && !isMsg(o) && s.view.chars.includes(o.who)) s.view.emo[o.who] = o.emo; } s.i++; }
    }
  } catch (e) { console.error(e); } return null;
}
const fixState = s => s && STORY[s.n] && STORY[s.n][s.i] && Array.isArray(s.jr) && s.v && 'w' in s.v ? s : null;
/* Остановка на карте дорог: начало дня или главы. Хранятся только ответы, которые к ней привели, остальное восстанавливает replay() */
function mile(s) { if (s.re) return; const m = store.get('road', {}); m[s.n + ':' + s.i] = [Date.now(), s.picks.slice()]; store.set('road', m); }
const atMile = key => { const m = store.get('road', {})[key]; return m ? replay(m[1], (s, o) => o.k === 'ch' && s.n + ':' + s.i === key && s.picks.length === m[1].length) : null; };

/*SOUND*/
/* Размер экрана изменился. iPhone при повороте сначала сообщает новый размер окна и только потом раскладывает страницу, поэтому здесь ждут и того и другого */
const onSize = f => { addEventListener('resize', f); if (window.ResizeObserver) new ResizeObserver(f).observe($('stage')); };
/* ---------- Погода и воздух ----------
   Задний холст за персонажами: дальний и средний слой, брызги, листья. Передний, половинного размера: близкие капли и крупный снег */
const fx = (() => {
  const A = $('fx'), B = $('fx2'), ga = A.getContext('2d'), gb = B.getContext('2d'); let mode = 'none', air = '', P = [], N = [], F = [], D = [], raf = 0, last = 0, W = 0, H = 0, held = false, splash = false;
  const R = Math.random, soft = (() => { const c = document.createElement('canvas'), g = c.getContext('2d'), q = g.createRadialGradient(16, 16, 0, 16, 16, 16); c.width = c.height = 32; q.addColorStop(0, '#fff'); q.addColorStop(.45, '#ffffffb0'); q.addColorStop(1, '#fff0'); g.fillStyle = q; g.fillRect(0, 0, 32, 32); return c; })();
  const LEAF = ['#d8642c', '#e9a03a', '#b4432b', '#f0bb4d', '#c9762e'];
  function size() { const w = A.clientWidth, h = A.clientHeight; if (w === W && h === H) return false; W = A.width = w; H = A.height = h; B.width = Math.ceil(w / 2); B.height = Math.ceil(h / 2); return true; }
  function seed() {
    P = []; N = []; F = []; D = []; const k = Math.max(.4, Math.min(1.25, W * H / 2073600));
    if (mode === 'rain') { for (let i = 0; i < 200 * k; i++) P.push({ x: R() * 1.1, y: R(), z: i % 5 < 3 ? 0 : 1 }); for (let i = 0; i < 26 * k; i++) N.push({ x: R() * 1.1, y: R() }); }
    if (mode === 'snow') { for (let i = 0; i < 120 * k; i++) { const z = R(); P.push({ x: R(), y: R(), z, a: R() * 7 }); } for (let i = 0; i < 13 * k; i++) N.push({ x: R(), y: R(), z: R(), a: R() * 7 }); }
    if (air === 'leaf') for (let i = 0; i < 15 * k; i++) F.push({ x: R(), y: R(), z: .5 + R() * .5, a: R() * 7, b: R() * 7, c: LEAF[i % 5] });
    if (air === 'dust') for (let i = 0; i < 34 * k; i++) F.push({ x: R(), y: R(), z: .3 + R() * .7, a: R() * 7 });
  }
  function rain(dt) {
    const s = H / 1080; for (let l = 0; l < 2; l++) {
      ga.beginPath(); ga.lineWidth = l ? 1.5 : 1; ga.strokeStyle = l ? '#cfe2ff62' : '#c4d8ff38'; const v = l ? 1.55 : 1.05, n = (l ? 30 : 17) * s;
      for (const p of P) if (p.z === l) { p.y += v * dt; p.x -= v * .06 * dt; if (p.y > 1.03) { if (splash && l && D.length < 40) D.push({ x: p.x * W, y: H * (.66 + R() * .32), t: 0 }); p.y = -.04; p.x = R() * 1.12; } const x = p.x * W, y = p.y * H; ga.moveTo(x, y); ga.lineTo(x + n * .1, y - n); } ga.stroke();
    }
    ga.strokeStyle = '#d6e6ff'; ga.lineWidth = 1; for (let i = D.length; i--;) { const d = D[i]; d.t += dt * 4; if (d.t >= 1) { D.splice(i, 1); continue; } ga.globalAlpha = .34 * (1 - d.t); ga.beginPath(); ga.ellipse(d.x, d.y, 2 + 9 * d.t * s, (1 + 3 * d.t) * s, 0, 0, 7); ga.stroke(); } ga.globalAlpha = 1;
    const w = B.width, h = B.height; gb.beginPath(); gb.lineWidth = 1.6; gb.strokeStyle = '#dbe8ff2e'; for (const p of N) { p.y += 2.3 * dt; p.x -= .16 * dt; if (p.y > 1.1) { p.y = -.05; p.x = R() * 1.12; } const x = p.x * w, y = p.y * h; gb.moveTo(x, y); gb.lineTo(x + h * .008, y - h * .1); } gb.stroke();
  }
  function snow(dt, t) {
    const s = H / 1080; ga.fillStyle = '#fff'; for (const p of P) { p.y += (.05 + .075 * p.z) * dt; p.x += Math.sin(t * .6 + p.a) * .011 * dt * (1 + p.z) - .008 * dt; if (p.y > 1.01) { p.y = -.01; p.x = R(); } if (p.x < -.01) p.x = 1; const r = (1 + 2.6 * p.z) * Math.max(.7, s); ga.globalAlpha = .45 + .45 * p.z; ga.beginPath(); ga.arc(p.x * W, p.y * H, r, 0, 7); ga.fill(); } ga.globalAlpha = 1;
    const w = B.width, h = B.height; for (const p of N) { p.y += (.16 + .1 * p.z) * dt; p.x += Math.sin(t * .5 + p.a) * .03 * dt - .015 * dt; if (p.y > 1.05) { p.y = -.06; p.x = R(); } const r = (7 + 9 * p.z) * s; gb.globalAlpha = .34 + .2 * p.z; gb.drawImage(soft, p.x * w - r, p.y * h - r, r * 2, r * 2); } gb.globalAlpha = 1;
  }
  function leaves(dt, t) {
    const s = Math.max(.6, H / 1080); for (const p of F) {
      p.y += (.05 + .04 * p.z) * dt; p.x -= (.035 + Math.sin(t * .8 + p.a) * .05) * dt; p.b += dt * (1.2 + p.z); if (p.y > 1.04 || p.x < -.04) { p.y = R() < .6 ? -.04 : R() * .5; p.x = p.y < 0 ? R() * 1.1 : 1.04; }
      const r = (5 + 7 * p.z) * s, c = Math.cos(p.b), f = Math.cos(p.b * 1.7 + p.a); ga.save(); ga.translate(p.x * W, p.y * H); ga.rotate(p.a + c * .7); ga.scale(1, .25 + .75 * Math.abs(f)); ga.globalAlpha = .85; ga.fillStyle = p.c; ga.beginPath(); ga.moveTo(-r, 0); ga.quadraticCurveTo(-r * .2, -r * .95, r, 0); ga.quadraticCurveTo(-r * .2, r * .95, -r, 0); ga.fill(); ga.restore();
    } ga.globalAlpha = 1;
  }
  function dust(dt, t) { for (const p of F) { p.y -= .012 * p.z * dt; p.x += (.008 + Math.sin(t * .4 + p.a) * .012) * dt; if (p.y < -.02) { p.y = 1; p.x = R(); } if (p.x > 1.02) p.x = -.01; const r = (3 + 5 * p.z) * Math.max(.6, H / 1080); ga.globalAlpha = Math.max(0, .5 * Math.sin(t * (.7 + p.z) + p.a)); ga.drawImage(soft, p.x * W - r, p.y * H - r, r * 2, r * 2); } ga.globalAlpha = 1; }
  const idle = () => held || !cfg.anim || mode === 'none' && !air;
  function wipe() { ga.clearRect(0, 0, W, H); gb.clearRect(0, 0, B.width, B.height); }
  function draw(ms) { raf = 0; if (idle()) return; const t = ms / 1000, dt = Math.min(.05, Math.max(0, t - last)); last = t; wipe(); if (mode === 'rain') rain(dt); else if (mode === 'snow') snow(dt, t); if (air === 'leaf') leaves(dt, t); else if (air === 'dust') dust(dt, t); raf = requestAnimationFrame(draw); }
  function run() { cancelAnimationFrame(raf); raf = 0; if (idle()) { if (!held) wipe(); return; } raf = requestAnimationFrame(draw); }
  function set(m, a, wet) { m = m || 'none'; a = a || ''; splash = !!wet; const z = size(); if (m !== mode || a !== air || z) { mode = m; air = a; seed(); } run(); }
  onSize(() => { if (size()) { seed(); run(); } });
  return { set, run, hold(v) { if (held !== v) { held = v; run(); } }, info: () => ({ mode, air, n: P.length + N.length + F.length, on: !!raf }) };
})();
/* Лёгкий сдвиг камеры за мышью: фон и персонажи сдвигаются по-разному, и у кадра появляется глубина */
const cam = (() => {
  let tx = 0, ty = 0, x = 0, y = 0, raf = 0; const sc = [$('scene'), $('menubg')], ch = $('chars');
  function tick() { raf = 0; x += (tx - x) * .07; y += (ty - y) * .07; const t = `translate3d(${(-x * 1).toFixed(3)}%,${(-y * .8).toFixed(3)}%,0)`; sc.forEach(e => { e.style.transform = t; }); ch.style.transform = `translate3d(${(-x * 2.1).toFixed(3)}%,0,0)`; if (Math.abs(tx - x) + Math.abs(ty - y) > .002) raf = requestAnimationFrame(tick); }
  const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };
  addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || !cfg.anim || !cfg.cam || portrait()) return; tx = e.clientX / innerWidth - .5; ty = e.clientY / innerHeight - .5; kick(); });
  return { reset() { tx = ty = 0; kick(); } };
})();
function applyCfg() { ROOT.classList.toggle('still', !cfg.anim); ROOT.classList.toggle('nocam', !cfg.anim || !cfg.cam); if (!cfg.anim || !cfg.cam) cam.reset(); snd.volume(); fx.run(); if (APP) tell('sound', cfg.mute || !cfg.music && !cfg.sfx ? 0 : 1); }

/* ---------- Отображение ---------- */
let S = null, op = null, typing = 0, full = '', skip = false, skipT = 0, auto = false, autoT = 0, busy = false, cover = false;
let layer = 0, zTop = 1, shown = '', place = '', bgT = 0, trT = 0, trGo = null, cue = [];
const viewKey = () => { const cg = cgAt(S.n, S.i), v = S.view; return cg ? 'cg_' + cg : sceneKey(v.bg || 'raincity', v.cars); };
const hasSpr = c => !!(SPR[c] && CH[SPR[c]] && CH[SPR[c]].w && hasPic(SPR[c]));
function unlock(key) { if (gal.has(key) || !hasPic('s_' + key)) return; gal.add(key); store.set('gal', [...gal]); }
function showScene(key, now) {
  const L = document.querySelectorAll('#scene .bg'), old = L[layer]; layer ^= 1; const n = L[layer]; clearTimeout(bgT);
  n.style.transition = 'none'; n.classList.remove('on'); n.style.zIndex = ++zTop; n.innerHTML = scene(key); fitPics(n); old.style.transition = 'none'; n.getBoundingClientRect(); if (!now) n.style.transition = ''; n.classList.add('on');
  const wipe = () => { old.classList.remove('on'); old.innerHTML = ''; }; if (now) wipe(); else bgT = setTimeout(wipe, 950);
  const o = sceneInfo(key); $('chars').classList.toggle('seat', !!o.seat); $('chars').style.setProperty('--lit', o.lit || 1); shown = key; place = S.view.bg; unlock(key); if (place && key.startsWith('cg_')) unlock(sceneKey(place, S.view.cars));
}
/* Погода и фоновый звук сцены. Там, где в сценарии тишина, звучит само место: кофейня, ветер на горе, утренние птицы */
function weather(key) { const o = sceneInfo(key), v = S.view, cg = key.startsWith('cg_'); fx.set(o.fx || (o.seat ? 'none' : v.fx), o.air, !cg && !o.seat && /^(raincity|konbini|empty|gas|yard)/.test(key)); snd.ambient(v.amb && v.amb !== 'none' ? v.amb : o.amb || (cg && sceneInfo(sceneKey(v.bg || 'raincity', v.cars)).amb) || 'none'); snd.tick(!!o.tick); }
/* Спрайты персонажей. Во время сюжетной иллюстрации герои уже нарисованы на ней, спрайты уходят */
function showChars(now) {
  const box = $('chars'), cg = shown.startsWith('cg_'), want = cg ? [] : S.view.chars.filter(hasSpr);
  [...box.children].forEach(d => { if (!want.includes(d.dataset.c)) { d.classList.remove('in'); d.dataset.c = ''; if (now) d.remove(); else setTimeout(() => d.remove(), 420); } });
  if (!want.length) return; const pos = portrait() ? [[50], [27, 73], [18, 50, 82]] : sceneInfo(shown).x || TWO; box.classList.toggle('n3', want.length > 2);
  want.forEach((c, i) => {
    let d = [...box.children].find(q => q.dataset.c === c); const e = faceOf(SPR[c], S.view.emo[c]), x = pos[want.length - 1][i];
    if (!d) { d = document.createElement('div'); d.className = 'ch'; d.dataset.c = c; d.style.setProperty('--from', x > 50 ? '3%' : x < 50 ? '-3%' : '0%'); box.append(d); requestAnimationFrame(() => requestAnimationFrame(() => d.classList.add('in'))); }
    d.style.left = x + '%';
    if (d.dataset.e !== e) { const first = !d.dataset.e; if (first) d.innerHTML = sprite(SPR[c], e); else setFace(d, e); d.dataset.e = e; if (!first) react(d.firstChild, e); }
  });
}
/* Короткое движение при сильной эмоции */
const REACT = { surprised: 'hop', laugh: 'hop', angry: 'shake', jealous: 'shake' };
function react(sp, e) { sp.classList.remove('hop', 'shake'); if (REACT[e] && !skip) { sp.getBoundingClientRect(); sp.classList.add(REACT[e]); } }
function focusChar(c) { [...$('chars').children].forEach(d => d.classList.toggle('talk', !c || d.dataset.c === c)); }
let toastQ = [], toastOn = false;
function toast(list) { toastQ.push(...list); if (!toastOn) nextToast(); }
function nextToast() { const t = toastQ.shift(); if (!t) { toastOn = false; return; } toastOn = true; $('toast').firstChild.textContent = t; $('toast').classList.add('on'); setTimeout(() => { $('toast').classList.remove('on'); setTimeout(nextToast, 350); }, 2300); }

/* ---------- Ход игры ---------- */
/* Вывести описание сцены на экран и продолжить. Внутри одного места кадр плавно меняется, между местами экран уходит в темноту; щелчок завершает переход сразу */
function change(after) {
  const v = S.view, key = viewKey(), soft = v.bg === place, cues = cue; cue = [];
  if (S.view.music !== undefined) snd.music(v.music); cues.forEach(([k, a]) => { if (k === 's') { if (!skip) snd.play(a); } else toast([a]); });
  const put = now => { showScene(key, now); showChars(now); weather(key); };
  if (key === shown) { showChars(); weather(key); return after(); }
  if (skip || !cfg.anim || !shown || cover) { put(true); return after(); }
  busy = true; hideText(true);
  const end = () => { clearTimeout(trT); trGo = null; busy = false; hideText(false); after(); };
  /* По ссылке рисунок может ещё качаться: переход ждёт его, но не дольше восьми секунд. Щелчок не ждёт */
  const hold = go => { const till = performance.now() + 8000, look = () => { if (here(key) || performance.now() > till) go(); else trT = setTimeout(look, 50); }; look(); };
  if (soft) { const go = () => { clearTimeout(trT); put(false); trGo = end; trT = setTimeout(end, key.startsWith('cg_') ? 1500 : 600); }; trGo = go; return hold(go); }
  const veil = $('veil'), mid = () => { clearTimeout(trT); put(true); veil.classList.remove('on'); trGo = end; trT = setTimeout(end, 430); };
  veil.classList.add('on'); trGo = () => { mid(); end(); }; trT = setTimeout(() => hold(mid), 360);
}
function hideText(v) { $('dlg').classList.toggle('off', v); }
function stopAll() { clearTimeout(trT); clearTimeout(autoT); clearTimeout(skipT); clearTimeout(chT); clearInterval(typing); typing = 0; trGo = null; busy = false; op = null; cue = []; toastQ = []; $('veil').classList.remove('on'); $('choices').innerHTML = ''; setSkip(false); setAuto(false); showUI(true); }
function save() { if (!S.re) store.set('auto', { t: Date.now(), key: shown, s: S }); }
function step() {
  clearInterval(typing); typing = 0; clearTimeout(autoT); $('choices').innerHTML = '';
  try { op = advance(S, (o, s) => { viewCmd(o, s); if (o.k === 's') cue.push(['s', o.arg.trim()]); else if (o.k === 'toast') cue.push(['t', o.arg.trim()]); }); } catch (e) { console.error(e); return; }
  if (op.k === 'ch') { const was = S.view.ch; S.view.ch = op.arg.split('|').slice(0, 2).join('|'); save(); mile(S); return chapter(op, was === S.view.ch && !!shown); }
  if (op.k === 'end') return finish(op.arg.trim());
  const o = op; change(() => { if (op !== o) return; save(); say(o); lookAhead(); });
}
/* Заранее раскодировать картинки, которые понадобятся в ближайших репликах. По ссылке смотрим дальше, и за развилки тоже: рисунки и персонажей нужно успеть скачать */
function lookAhead(st = S) {
  const live = st === S, got = new Set(live ? [shown] : []), air = new Set(), who = new Set(), walk = (n, i, bg, cars, left) => {
    const ops = STORY[n]; for (; ops && i < ops.length && left > 0 && got.size < (!NET ? 4 : APP ? 5 : 9); i++, left--) {
      const o = ops[i]; if (o.k === 'a') air.add(o.arg.trim()); if (NET) { if (o.k === 'c') o.arg.trim().split(/\s+/).forEach(c => who.add(c)); else if (o.k === 'if') walk(o.to, 0, bg, cars, Math.min(left - 1, 8)); else if (o.k === 'choice') new Set(o.opts.map(q => q.to).filter(Boolean)).forEach(t => walk(t.trim(), 0, bg, cars, Math.min(left - 1, 10))); } if (o.k === 'bg') { const [b, c] = o.arg.trim().split(/\s+/); bg = b; cars = c ? c.split(',') : []; got.add(sceneKey(bg, cars)); }
      (o.pre || []).forEach(p => { if (p.k === 'cg') got.add(p.arg === '-' ? sceneKey(bg || 'raincity', cars) : 'cg_' + p.arg); });
      if (o.k === 'go') return walk(o.to, 0, bg, cars, left - 1); if (o.k === 'end' || o.k === 'choice') return;
    }
  };
  if (!live) { const v = st.view, cg = cgAt(st.n, st.i); if (cg || v.bg) got.add(cg ? 'cg_' + cg : sceneKey(v.bg, v.cars || [])); } if (NET) (st.view.chars || []).forEach(c => who.add(c));
  walk(st.n, st.i + (live ? 1 : 0), st.view.bg, st.view.cars, !NET ? 12 : APP ? 16 : 40); if (live) got.delete(shown); const l = [...got]; l.forEach(k => air.add(sceneInfo(k).amb));
  setTimeout(() => { if (NET) l.forEach((k, i) => partsOf(k).forEach(n => ready(n, i > 2))); else l.forEach(k => ready('s_' + k)); who.forEach(c => castReady(SPR[c])); if (live) snd.prep([...air]); }, 200);
}
let chT = 0;
const KAN = { 1: '第一章', 2: '第二章', 3: '第三章', 4: '第四章', 5: '第五章', 6: '第六章', 7: '第七章', E: '終章' };
/* Новая глава показывается большой заставкой, новый день внутри той же главы короткой */
function chapter(o, day) {
  const [n, title, time] = o.arg.split('|'), c = $('card'), [head] = chapName(o.arg); chapLabel(); hideText(true); busy = true; focusChar('');
  const [d, h] = time.replace(/, (\d+:\d+)$/, '|$1').split('|');
  c.innerHTML = day ? `<i class="st1"></i><i class="st2"></i><div class="ct"><h2>${d}</h2>${h ? `<div class="t">${h}</div>` : ''}</div>` : `<div class="kan" aria-hidden="true">${KAN[n]}</div><i class="st1"></i><i class="st2"></i><div class="ct"><div class="n">${head}</div><h2>${title}</h2><div class="t">${time === 'Эпилог' ? 'オポジット・ハーツ' : time}</div></div>`;
  c.classList.toggle('day', !!day); c.classList.add('open'); if (!skip) snd.play(day ? 'day' : 'chapter');
  let done = false; const go = () => { if (done) return; done = true; clearTimeout(chT); if (op !== o || !S) return; busy = false; S.i++; cover = true; step(); cover = false; hideText(false); c.classList.remove('open'); };
  c.onclick = go; chT = setTimeout(go, skip ? 450 : day ? 1900 : cfg.anim ? 3500 : 2600);
}
function chapLabel() { const [a, b] = S && S.view.ch ? chapName(S.view.ch) : []; $('chap').innerHTML = a ? `<b>${a}</b> ${b || ''}` : ''; }
function say(o) {
  const c = whoOf(o), msg = isMsg(o), air = o.who === 'd', cg = shown.startsWith('cg_'), on = !msg && !cg && S.view.chars.includes(c) && hasSpr(c);
  if (!msg && c && S.view.chars.includes(c)) S.view.emo[c] = o.emo || S.view.emo[c] || 'neutral'; if (on) showChars();
  focusChar(on ? c : (c ? '-' : '')); const d = $('dlg');
  $('name').innerHTML = c ? `<span>${nameOf(o)}</span><small>${msg ? 'メール' : KANA[c] || ''}</small>` : ''; d.style.setProperty('--spk', COL[c] || '#5b62b8'); d.classList.toggle('who', !!c); d.classList.toggle('mail', msg);
  const p = $('port'), face = c && !on && hasSpr(c); p.classList.toggle('on', !!face || air); if (face) p.innerHTML = `<b>${sprite(SPR[c], o.emo || 'neutral', true)}</b>`; else if (air) p.innerHTML = '<b class="fm"><span>88,4</span><i></i><i></i><i></i><i></i><i></i></b>';
  $('text').className = msg ? c === 'e' ? 'msg mine' : 'msg' : air ? 'air' : c ? '' : 'nar'; $('text').scrollTop = 0; $('live').textContent = (c ? label(o) + ': ' : '') + o.text; note(S, o);
  const id = S.n + ':' + S.i, read = seen.has(id); if (!read) { seen.add(id); store.set('seen', [...seen]); }
  if (skip && !read) setSkip(false);
  type(o.text, () => { if (o.k === 'choice') showChoices(o); else if (skip) skipT = setTimeout(nextLine, 60); else autoNext(); });
}
let onTyped = null;
function type(t, cb) {
  full = t; onTyped = cb; $('dlg').classList.remove('done'); let i = 0, rest = 0; const el = $('text'); el.innerHTML = '<span></span><span class="rest"></span>'; const [a, b] = el.children;
  if (!cfg.speed || skip) return endType();
  b.textContent = t; typing = setInterval(() => { if (rest > 0) { rest--; return; } i++; a.textContent = t.slice(0, i); b.textContent = t.slice(i); if (i >= t.length) return endType(); if (t[i] === ' ') rest = /[.!?…]/.test(t[i - 1]) ? 7 : /[,:;]/.test(t[i - 1]) ? 3 : 0; }, cfg.speed);
}
function endType() { clearInterval(typing); typing = 0; $('text').innerHTML = '<span></span>'; $('text').firstChild.textContent = full; $('dlg').classList.toggle('done', op.k !== 'choice'); const f = onTyped; onTyped = null; if (f) f(); }
const blocked = () => !S || ['sys', 'menu', 'end', 'viewer'].some(i => $(i).classList.contains('open'));
function nextLine() {
  if (blocked()) return; if (!uiOn) return showUI(true); if (trGo) return trGo();
  if (busy || !op) return; if (typing) return endType();
  if (op.k !== 'say') return; S.i++; step();
}
let armT = 0;
function showChoices(o) {
  setSkip(false); const box = $('choices'); box.innerHTML = ''; box.classList.add('arm'); clearTimeout(armT); armT = setTimeout(() => box.classList.remove('arm'), 380); /* чтобы быстрый щелчок по тексту не выбрал ответ случайно */
  openOpts(S, o).forEach((i, j) => { const b = document.createElement('button'), was = tried.has(S.n + ':' + i); b.innerHTML = `<i>${j + 1}</i><span></span>`; b.lastChild.textContent = o.opts[i].text; if (was) { b.classList.add('was'); b.title = 'Так ты уже отвечал'; } b.style.animationDelay = j * 80 + 'ms'; b.onclick = e => { e.stopPropagation(); choose(o, i); }; box.append(b); });
}
function choose(o, i) { if (op !== o || !$('choices').children.length) return; snd.play('pick'); S.log.push(['>', o.opts[i].text]); if (!S.re) { tried.add(S.n + ':' + i); store.set('tried', [...tried]); } toast(pick(S, o, i)); step(); }
function setSkip(v) { skip = v; clearTimeout(skipT); if (v && auto) setAuto(false); mode('bSkip', v); if (v && op && op.k === 'say' && !busy) { if (typing) endType(); else nextLine(); } else if (v && trGo) trGo(); }
/* Автоматическое чтение: пауза зависит от длины реплики */
function setAuto(v) { if (auto !== v) awake(v); auto = v; clearTimeout(autoT); if (v && skip) setSkip(false); mode('bAuto', v); if (v && !typing && !busy) autoNext(300); }
function autoNext(t) { clearTimeout(autoT); if (!auto || !op || op.k !== 'say') return; autoT = setTimeout(() => { if (!auto) return; if (document.hidden || asleep || blocked() || !uiOn) return autoNext(700); if (!typing) nextLine(); }, t || (1000 + full.length * 42) * cfg.auto); }
/* Пока игра читает сама, экран не гаснет. asleep: приложение ушло в фон или звонит телефон */
let asleep = false, lamp = null;
async function awake(v) { if (APP) return tell('awake', v ? 1 : 0); if (lamp) { lamp.release().catch(() => { }); lamp = null; } if (v && navigator.wakeLock) try { const l = await navigator.wakeLock.request('screen'); if (auto) lamp = l; else l.release(); } catch (e) { } }
function mode(id, v) { $(id).classList.toggle('on', v); $(id).setAttribute('aria-pressed', v); $('stage').classList.toggle(id === 'bSkip' ? 'skipping' : 'reading', v); }
/* Спрятать окно с текстом и рассмотреть картинку */
let uiOn = true;
function showUI(v) { uiOn = v; $('stage').classList.toggle('bare', !v); }

function begin(st, news) {
  stopAll(); S = fixState(st); if (!S) return openMenu(); closeSys(true); ['menu', 'end', 'card', 'viewer'].forEach(i => $(i).classList.remove('open')); hold(); if (APP) tell('play', 1);
  $('menubg').innerHTML = ''; $('chars').innerHTML = ''; shown = ''; place = ''; $('text').innerHTML = ''; $('name').innerHTML = ''; hideText(false); chapLabel();
  const v = $('veil'), fade = cfg.anim && S.view.bg; if (fade) { v.style.transition = 'none'; v.classList.add('on'); v.getBoundingClientRect(); v.style.transition = ''; } step(); if (fade) v.classList.remove('on'); if (news) toast([news]);
}
function startNew() { snd.init(); begin(newState()); }
function load(k) { const p = store.get(k || 'auto', null); if (p && p.s) { begin(p.s, p.old); if (p.old) { delete p.old; store.set(k || 'auto', p); } } }
/* Полный экран: в программе его включает окно Windows, в браузере сам браузер. На iPhone такой возможности нет, там строка не показывается */
const canFull = () => APP ? !!HOST : !!document.fullscreenEnabled && !matchMedia('(display-mode:fullscreen)').matches || !!document.fullscreenElement, isFull = () => innerWidth >= screen.width - 2 && innerHeight >= screen.height - 2;
function setFull(v) { if (HOST) tell(v ? 'full' : 'window'); else if (v) ROOT.requestFullscreen({ navigationUI: 'hide' }).catch(() => { }); else if (document.fullscreenElement) document.exitFullscreen(); }

/* ---------- Управление ---------- */
$('dlg').onclick = nextLine; $('scene').onclick = nextLine; $('chars').onclick = nextLine;
$('bAuto').onclick = () => setAuto(!auto); $('bSkip').onclick = () => setSkip(!skip); $('bHide').onclick = () => showUI(false);
['pointerdown', 'pointerup', 'touchend', 'click'].forEach(n => document.addEventListener(n, () => snd.init(), true));
document.addEventListener('contextmenu', e => { if (!blocked() && !$('card').classList.contains('open')) { e.preventDefault(); showUI(!uiOn); } });
/* На iPhone и iPad долгое нажатие не вызывает меню, поэтому игра замечает его сама */
if (IOS) {
  let t = 0, at = null, eat = 0; const off = () => { clearTimeout(t); t = 0; };
  $('stage').addEventListener('pointerdown', e => { off(); eat = 0; if (e.pointerType !== 'touch' || e.target.closest('button') || blocked() || $('card').classList.contains('open')) return; at = [e.clientX, e.clientY]; t = setTimeout(() => { t = 0; eat = performance.now(); showUI(!uiOn); }, 520); });
  $('stage').addEventListener('pointermove', e => { if (t && Math.hypot(e.clientX - at[0], e.clientY - at[1]) > 12) off(); }); ['pointerup', 'pointercancel'].forEach(n => $('stage').addEventListener(n, () => { off(); if (eat) eat = performance.now(); }));
  $('stage').addEventListener('click', e => { if (eat && performance.now() - eat < 700) { e.stopPropagation(); e.preventDefault(); } eat = 0; }, true);
}
$('stage').addEventListener('wheel', e => { if (e.deltaY < -20 && !blocked() && !busy && S.log.length) openSys('log'); }, { passive: true });
document.addEventListener('keydown', e => {
  snd.init(); if (e.ctrlKey || e.metaKey || e.altKey || e.target.tagName === 'TEXTAREA' && e.key !== 'Escape') return; const k = e.key;
  if ($('viewer').classList.contains('open')) return viewerKey(e);
  if (k === 'Escape') { if (sysOpen()) closeSys(); else if (S && !e.repeat && !$('end').classList.contains('open')) { if (!uiOn) showUI(true); else openSys(); } return; }
  if (sysOpen() || !S || $('end').classList.contains('open')) return;
  const card = $('card').classList.contains('open'), box = $('choices');
  if (/^[1-6]$/.test(k)) { const b = box.children[k - 1]; if (b && !box.classList.contains('arm')) b.click(); return; }
  if ((k === 'ArrowDown' || k === 'ArrowUp') && box.children.length) { e.preventDefault(); const l = [...box.children], i = l.indexOf(document.activeElement); l[(i + (k === 'ArrowDown' ? 1 : i < 0 ? 0 : l.length - 1)) % l.length].focus(); return; }
  if (k === ' ' || k === 'Enter') { if (e.target.tagName === 'BUTTON') return; e.preventDefault(); if (card) $('card').click(); else if (!e.repeat) nextLine(); return; }
  if (e.repeat || card) return; const l = k.toLowerCase();
  if ('aф'.includes(l)) setAuto(!auto); else if ('sы'.includes(l)) setSkip(!skip); else if ('hр'.includes(l)) showUI(!uiOn); else if ('lд'.includes(l)) openSys('log'); else if ('jо'.includes(l)) openSys('jour'); else if ('rк'.includes(l)) openSys('rel'); else if ('mь'.includes(l)) openSys('road');
});
let fitT = 0; const refit = () => { fitPics(); if (S && shown) showChars(); };
let wasP = portrait(); onSize(() => { clearTimeout(fitT); fitT = setTimeout(refit, 60); fitPics(); if (portrait() === wasP) return; wasP = portrait(); cam.reset(); if ($('menu').classList.contains('open')) menuPic(); });

/* ---------- Самопроверка: selfTest(20000) в консоли прогоняет случайные прохождения ---------- */
function selfTest(n = 20000) {
  const res = { nodes: Object.keys(STORY).length, ends: {}, routes: {}, errors: [], badLinks: [], noScene: [], noCg: [], noFace: [], twice: [], closed: [], onlyOne: [], marks: { cg: 0, ev: 0, other: 0 } }, vis = new Set(), miss = new Set(), scn = new Set(), cgs = new Set(), one = {}, stat = {};
  for (const k in STORY) STORY[k].forEach(o => {
    (o.opts || [o]).forEach(q => { if (q.to && !STORY[q.to]) res.badLinks.push(k + '->' + q.to); });
    if (o.k === 'bg') { const [b, c] = o.arg.trim().split(/\s+/), full = b + (c ? '_' + c.split(',').join('_') : ''); if (!hasPic('s_' + full)) scn.add(full); }
    if (o.k === 'say' && o.who && o.emo && o.emo !== 'neutral') { const c = whoOf(o), id = SPR[c]; if (id && (!CH[id] || !CH[id].e || !CH[id].e[o.emo])) miss.add(id + '.' + o.emo); }
    (o.pre || []).forEach(p => { if (p.k === 'cg') { res.marks.cg++; if (p.arg !== '-' && !hasPic('s_cg_' + p.arg)) cgs.add(p.arg); } else if (p.k === 'ev') res.marks.ev++; else res.marks.other++; });
  });
  res.noFace = [...miss]; res.noScene = [...scn]; res.noCg = [...cgs];
  for (let j = 0; j < n; j++) {
    const s = newState(), been = new Set(); let w = 0, last = '';
    try {
      for (let g = 0; g < 3000; g++) {
        const o = advance(s); if (s.n !== last) { if (been.has(s.n)) res.twice.push(s.n); been.add(s.n); vis.add(s.n); last = s.n; }
        if (o.text) w += o.text.split(/\s+/).length;
        if (o.k === 'end') {
          const e = o.arg.trim(), r = ['ra', 'rt', 'ry', 'rs'].find(k => s.f[k]) + (s.f.brk_a || s.f.brk_t || s.f.brk_y ? '+d' : ''), q = stat[e] = stat[e] || { n: 0, w: [1e9, 0, 0], c: [99, 0] };
          res.ends[e] = (res.ends[e] || 0) + 1; res.routes[r] = (res.routes[r] || 0) + 1; q.n++; q.w = [Math.min(q.w[0], w), Math.max(q.w[1], w), q.w[2] + w]; q.c = [Math.min(q.c[0], s.picks.length), Math.max(q.c[1], s.picks.length)]; break;
        }
        if (o.k === 'choice') { const l = openOpts(s, o); if (!l.length) { res.closed.push(s.n); break; } if (l.length < 2) one[s.n] = (one[s.n] || 0) + 1; pick(s, o, l[Math.random() * l.length | 0]); } else s.i++;
      }
    } catch (e) { if (res.errors.length < 5) res.errors.push(e.message); }
  }
  res.onlyOne = Object.keys(one); res.twice = [...new Set(res.twice)]; res.length = {}; for (const e in stat) { const q = stat[e]; res.length[e] = `${q.w[0]}–${q.w[1]}, в среднем ${Math.round(q.w[2] / q.n)} слов; ответов ${q.c.join('–')}`; }
  res.routed = Object.keys(STORY).filter(k => !vis.has(k)); return res;
}
