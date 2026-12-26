/* Проверки версии 2.2: любое место сценария по адресу, автопрохождение настоящими кнопками, посадка текста */
window.__err = []; addEventListener('error', e => __err.push(e.message ? String(e.message) + ' ' + (e.filename || '').slice(-20) + ':' + (e.lineno || '') : 'no picture ' + ((e.target.closest && e.target.closest('[data-k]') || { dataset: {} }).dataset.k || e.target.tagName)), true); addEventListener('unhandledrejection', e => __err.push('promise ' + (e.reason && e.reason.message || e.reason)));
const wait_ = ms => new Promise(r => setTimeout(r, ms));
/* Куда вообще можно попасть из узла (без учёта условий): нужно, чтобы случайный прогон шёл в сторону цели */
const NEXT = {}; for (const k in STORY) NEXT[k] = [...new Set(STORY[k].flatMap(o => o.opts ? o.opts.map(q => q.to) : o.to ? [o.to] : []))];
window.__reach = want => { const w = new Set([].concat(want)); for (let go = 1; go;) { go = 0; for (const k in NEXT) if (!w.has(k) && NEXT[k].some(n => w.has(n))) { w.add(k); go = 1; } } return w; };
/* Состояние в нужном месте: случайные прохождения в сторону цели, пока не попадём в узел и строку */
window.__at = (node, idx, test, tries = 3000) => { const R = __reach(node); for (let j = 0; j < tries; j++) { const s = newState(); for (let g = 0; g < 3000; g++) { const o = advance(s, viewCmd); if (o.k === 'ch') s.view.ch = o.arg.split('|').slice(0, 2).join('|'); if (s.n === node && s.i >= idx && (!test || test(s))) return s; if (o.k === 'end' || !R.has(s.n)) break; if (o.k === 'choice') { const l = openOpts(s, o), q = l.filter(i => R.has(o.opts[i].to) || o.opts[i].to === node); if (!q.length) break; pick(s, o, q[Math.random() * q.length | 0]); } else { if (o.k === 'say' && o.emo && o.who.length === 1 && s.view.chars.includes(o.who)) s.view.emo[o.who] = o.emo; s.i++; } } } return null; };
window.__go = (node, idx = 0, test) => { const s = __at(node, idx, test); if (!s) return 'no way to ' + node + ':' + idx; begin(s); if (typing) endType(); return S.n + ':' + S.i + ' ' + shown; };
/* Ответы, ведущие к концовке; score выбирает лучший из найденных путей */
window.__paths = (want, n, score) => { const R = __reach('end_' + want); let best = null, bv = -1e9, hits = 0; for (let j = 0; j < n; j++) { const s = newState(); for (let g = 0; g < 3000; g++) { const o = advance(s); if (o.k === 'end') { if (o.arg.trim() === want) { hits++; const v = score ? score(s) : 0; if (v > bv) { bv = v; best = s.picks.slice(); } } break; } if (!R.has(s.n) && s.n !== 'end_' + want) break; if (o.k === 'choice') { const q = openOpts(s, o).filter(i => R.has(o.opts[i].to)); if (!q.length) break; pick(s, o, q[Math.random() * q.length | 0]); } else s.i++; } } return { best, bv, hits, n }; };
/* Лежит ли элемент сверху: спрашиваем у движка, что окажется под пальцем в его середине. Заставка главы, которая уже закрыта и гаснет, не считается: робот быстрее её полсекунды */
window.__top = e => { const r = e.getBoundingClientRect(), t = document.elementsFromPoint(r.left + r.width / 2, r.top + r.height / 2).find(q => !q.closest('#card:not(.open)')); return !!t && e.contains(t); };
/* Прохождение настоящими кнопками по списку ответов вида «узел:номер» */
window.__play = async (path, maxMs = 60000, each) => {
  const t0 = Date.now(); let k = 0, steps = 0, faces = 0; const scenes = new Set(), badFace = new Set(), broken = new Set(), extra = new Set(), empty = new Set(), covered = new Set(); startNew();
  while (Date.now() - t0 < maxMs) {
    if ($('end').classList.contains('open')) break; if ($('card').classList.contains('open')) { $('card').click(); await wait_(4); continue; }
    if (trGo) { trGo(); await wait_(2); continue; }
    if (op) {
      scenes.add(shown); if (!hasPic('s_' + shown)) empty.add(shown); document.querySelectorAll('#scene .bg.on img,#chars img').forEach(i => { if (i.complete && !i.naturalWidth) broken.add(i.src.slice(-12)); });
      const cg = shown.startsWith('cg_'); if (cg && [...$('chars').children].some(d => d.dataset.c)) extra.add(S.n + ':' + S.i);
      if (op.k === 'say' && op.who && op.who.length === 1 && !cg && S.view.chars.includes(op.who) && hasSpr(op.who)) { const e = faceOf(SPR[op.who], S.view.emo[op.who]), d = [...$('chars').children].find(q => q.dataset.c === op.who); if (e !== 'neutral') { faces++; if (!(d && d.querySelector('.face.on'))) badFace.add(op.who + '.' + e); } }
      if (!busy && !cover && op.k === 'say' && (!__top($('dlg')) || !__top($('tools').firstElementChild))) covered.add('text at ' + S.n + ':' + S.i + ' ' + shown);
      if (each) each();
    }
    if (op && op.k === 'choice' && !typing && $('choices').children.length) { const b = $('choices').children, want = path[k++], i = want ? openOpts(S, op).indexOf(+want.split(':')[1]) : 0; if (want && want.split(':')[0] !== S.n || i < 0) return { end: 'WRONG WAY at ' + S.n + ', expected ' + want }; $('choices').classList.remove('arm'); if ([...b].some(x => !__top(x))) covered.add('answers at ' + S.n + ' ' + shown); b[i].click(); steps++; } else { nextLine(); steps++; }
    await wait_(4);
  }
  const h = $('end').classList.contains('open') ? document.querySelector('#end h2').textContent : 'NOT FINISHED at ' + (S && S.n) + ':' + (S && S.i);
  return { end: h, picks: k, steps, scenes: scenes.size, faces, badFace: [...badFace], broken: [...broken], empty: [...empty], spritesOverArt: [...extra], covered: [...covered], sec: Math.round((Date.now() - t0) / 100) / 10 };
};
/* Проверка текста сценария: опечатки в разметке, неизвестные флаги и имена */
window.__lint = () => {
  const bad = [], set = new Set(), use = new Set(), src = $('story').textContent.split('\n'), known = /^(ch|bg|fx|a|m|s|c|if|set|toast|end|cg|ev)$/; let node = '';
  src.forEach((l, i) => {
    l = l.trim(); if (!l) return; const at = node + ' (' + (i + 1) + '): '; let m = l.match(/^== (\w+)$/); if (m) { node = m[1]; return; }
    if (/^==/.test(l)) bad.push(at + 'узел: ' + l); if ((m = l.match(/^@@?(\w+)/)) && !known.test(m[1])) bad.push(at + 'команда: ' + l); if (/^\{[^}]*\}\s*@/.test(l)) bad.push(at + 'условие перед командой: ' + l);
    for (const q of l.matchAll(/\bf\.(\w+)/g)) use.add(q[1]); for (const q of l.matchAll(/\b(\w+)\?(\w+)/g)) if (l[0] === '*' || l.startsWith('@set')) use.add(q[1]);
    const fx = l[0] === '*' ? l.replace(/\{[^}]*\}/, '').split('|')[1] : l.startsWith('@set') ? l.slice(4) : ''; (fx || '').trim().split(/\s+/).filter(Boolean).forEach(t => { if (t.includes('?')) t = t.split('?')[1]; if (/^[a-z]\w*$/i.test(t) && t !== 'strike') set.add(t); else if (!/^[ahtyrw][+-]\d+$/.test(t) && t !== 'strike') bad.push(at + 'последствие: ' + t); });
    if (l[0] === '*' && l.replace(/\{[^}]*\}/, '').split('|').length !== 4) bad.push(at + 'столбцы ответа: ' + l); if (l[0] !== '@' && l[0] !== '*' && l[0] !== '-' && /\||->|@/.test(l.replace(/^\{[^}]*\}/, ''))) bad.push(at + 'лишний знак: ' + l);
    if (/ {2,}|\s[,.!?;:](?!\.)|[а-яё][A-Za-z]|[A-Za-z][а-яё]/i.test(l.replace(/^\{[^}]*\}/, '')) && l[0] !== '@' && l[0] !== '*') bad.push(at + 'опечатка? ' + l.slice(0, 90));
    if (/—/.test(l)) bad.push(at + 'длинное тире: ' + l.slice(0, 80)); if (((l.match(/«/g) || []).length) !== ((l.match(/»/g) || []).length)) bad.push(at + 'кавычки: ' + l.slice(0, 80));
  });
  for (const k in STORY) { const L = STORY[k][STORY[k].length - 1]; if (!L) bad.push(k + ': пустой узел'); else if (!/^(go|choice|end)$/.test(L.k)) bad.push(k + ': узел обрывается на ' + L.k); STORY[k].forEach(o => { if (o.k === 'say' && /^[a-z.]{1,12}:/i.test(o.text)) bad.push(k + ': неразобранная реплика ' + o.text.slice(0, 60)); if (o.k === 'c') o.arg.split(/\s+/).filter(Boolean).forEach(c => { if (!NAMES[c]) bad.push(k + ': кто это ' + c); }); if (o.k === 'say' && o.who.length === 1 && o.who !== 'x' && o.who !== 'd' && !o.text) bad.push(k + ': пустая реплика'); }); }
  const start = new Set(['start']); for (let go = 1; go;) { go = 0; for (const k of [...start]) for (const n of NEXT[k] || []) if (!start.has(n)) { start.add(n); go = 1; } }
  return { bad, unset: [...use].filter(f => !set.has(f)), unused: [...set].filter(f => !use.has(f)), lost: Object.keys(STORY).filter(k => !start.has(k)), nodes: Object.keys(STORY).length };
};
window.__fit = () => {
  begin(newState()); clearTimeout(chT); $('card').classList.remove('open'); clearInterval(typing); typing = 0; hideText(false); const T = $('text'), P = $('port'), D = $('dlg'); let n = 0, over = [], ch = [], maxH = 0; T.innerHTML = '<span></span>'; const sp = T.firstChild;
  for (const k in STORY) STORY[k].forEach((o, i) => {
    if (!o.text) return; n++; const msg = isMsg(o), face = o.who === 'd' || !!SPR[whoOf(o)]; T.className = msg ? 'msg' : o.who === 'd' ? 'air' : o.who ? '' : 'nar'; P.classList.toggle('on', face); if (o.who && !P.firstChild) P.innerHTML = '<b></b>'; sp.textContent = o.text; const d = msg ? T.getBoundingClientRect().bottom - $('win').getBoundingClientRect().bottom : T.scrollHeight - T.clientHeight; if (d > 2) over.push(k + ':' + i + ' ' + (o.who || 'nar') + ' +' + Math.round(d) + 'px');
    if (o.k === 'choice') { const box = $('choices'); box.innerHTML = ''; o.opts.forEach((q, j) => { const b = document.createElement('button'); b.innerHTML = `<i>${j + 1}</i><span></span>`; b.lastChild.textContent = q.text; b.style.animation = 'none'; box.append(b); }); const r = box.getBoundingClientRect(), dt = D.getBoundingClientRect().top, cb = $('chap').getBoundingClientRect().bottom; maxH = Math.max(maxH, r.height); if (r.top < cb || r.right > innerWidth + 1 || r.left < -1 || [...box.children].some(b => { const q = b.lastChild.getBoundingClientRect(), z = b.getBoundingClientRect(); return q.right > z.right + 1 || q.bottom > z.bottom + 1; })) ch.push(k + ' top ' + Math.round(r.top) + ' chap ' + Math.round(cb)); box.innerHTML = ''; }
  });
  const res = innerWidth + 'x' + innerHeight + ': lines ' + n + ', too long ' + over.length + (over.length ? ' -> ' + over.slice(0, 14).join('; ') : '') + ' | choices: tallest ' + Math.round(maxH) + 'px, problems ' + ch.length + (ch.length ? ' -> ' + ch.slice(0, 8).join('; ') : '') + ' | page wider than the screen: ' + (document.documentElement.scrollWidth > innerWidth); openMenu(); return res;
};
/* Несколько сцен рядом, чтобы проверить свет и кадр */
window.__grid = (keys, cols = 2, w = 0, h = 0) => { let g = $('tgrid'); if (g) g.remove(); g = document.createElement('div'); g.id = 'tgrid'; const rows = Math.ceil(keys.length / cols); g.style.cssText = `position:fixed;inset:0;z-index:99;background:#000;display:grid;grid-template-columns:repeat(${cols},1fr);grid-template-rows:repeat(${rows},1fr);gap:2px`; keys.forEach(k => { const c = document.createElement('div'); c.style.cssText = 'position:relative;overflow:hidden' + (w ? `;width:${w}px;height:${h}px` : ''); c.innerHTML = scene(k, true) + `<b style="position:absolute;left:0;top:0;background:#000b;font:12px Segoe UI;padding:1px 6px">${k}</b>`; g.append(c); }); document.body.append(g); fitPics(g); return keys.filter(k => !hasPic('s_' + k)); };
/* Самопроверка по частям, чтобы страница не замирала: результат в __st */
window.__many = async (parts, n) => { const all = []; for (let i = 0; i < parts; i++) { all.push(selfTest(n)); await wait_(5); } const o = { ends: {}, routes: {}, errors: [], badLinks: all[0].badLinks, twice: new Set(), closed: new Set(), onlyOne: new Set(), length: all[parts - 1].length, routed: all.reduce((a, r) => a.filter(k => r.routed.includes(k)), all[0].routed), noScene: all[0].noScene, noCg: all[0].noCg, noFace: all[0].noFace }; all.forEach(r => { for (const k of ['ends', 'routes']) for (const e in r[k]) o[k][e] = (o[k][e] || 0) + r[k][e]; o.errors.push(...r.errors); r.twice.forEach(x => o.twice.add(x)); r.closed.forEach(x => o.closed.add(x)); r.onlyOne.forEach(x => o.onlyOne.add(x)); }); ['twice', 'closed', 'onlyOne'].forEach(k => { o[k] = [...o[k]]; }); return window.__st = o; };
/* Заполнить карту дорог случайными прохождениями */
window.__roads = (n, only) => { for (let j = 0; j < n; j++) { const s = newState(); for (let g = 0; g < 3000; g++) { const o = advance(s); if (o.k === 'ch') mile(s); if (o.k === 'say') seen.add(s.n + ':' + s.i); if (o.k === 'end') break; if (o.k === 'choice') { let l = openOpts(s, o); if (only && s.n === 'w_night') l = l.filter(i => only.includes(i)); pick(s, o, l[Math.random() * l.length | 0]); } else s.i++; } } return Object.keys(store.get('road', {})).length; };
/* Адрес вида #go=view:5 | #tab=gal | #end=good | #see=cg_roof | #card=2; через & дополнительные условия */
(() => {
  const q = new URLSearchParams(location.hash.slice(1)); if (![...q].length) return; if (q.has('all')) { ART.concat(PLACE).forEach(a => gal.add(a[0])); store.set('ends', Object.keys(ENDS)); }
  if (q.has('roads')) { __roads(+q.get('roads'), q.has('only') ? q.get('only').split('').map(Number) : null); if (q.has('some')) store.set('ends', q.get('some').split(',')); }
  if (q.has('go')) { const [n, i] = q.get('go').split(':'); document.title = __go(n, +(i || 0)); }
  if (q.has('text')) hideText(false); if (q.has('tab')) openSys(q.get('tab') || undefined); if (q.has('nav')) { openSys(); showTab(''); }
  if (q.has('page')) { gTab = +q.get('g') || 0; gPage = +q.get('page'); showTab('gal'); }
  if (q.has('see')) { const L = [[q.get('see'), 'Проверка']]; gal.add(L[0][0]); openViewer(L, 0); }
  if (q.has('end')) { const s = __at('end_' + q.get('end'), 0); begin(s); clearTimeout(chT); $('card').classList.remove('open'); S.n = 'end_' + q.get('end'); finish(q.get('end')); }
  if (q.has('card')) { const id = q.get('card'), day = q.has('day'); begin(__at(id, 0)); if (day) { $('card').classList.remove('open'); chapter(op, true); } clearTimeout(chT); }
  if (q.has('bare')) showUI(false);
})();
