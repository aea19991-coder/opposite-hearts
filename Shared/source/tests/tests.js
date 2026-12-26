/* Проверки логики v2.2. Каждая проверка отдельная, результат складывается в T.log */
window.T = { log: [], ok: 0, bad: 0, done: [] };
const A_ = (name, cond, info) => { if (cond) T.ok++; else { T.bad++; T.log.push('FAIL ' + name + (info !== undefined ? ' -> ' + (typeof info === 'string' ? info : JSON.stringify(info)).slice(0, 400) : '')); } };
const key_ = (k, o = {}) => document.dispatchEvent(new KeyboardEvent('keydown', Object.assign({ key: k, bubbles: true, cancelable: true }, o)));
const settle_ = async (ms = 5000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if ($('card').classList.contains('open')) $('card').click(); else if (trGo) trGo(); else if (typing) endType(); else if (op && !busy) return true; await wait_(5); } return false; };
const snap_ = s => JSON.stringify([s.n, s.i, s.v, s.f, s.picks, s.jr, s.strikes, s.view, s.met]);
const goTo_ = async (node, idx, test) => { begin(__at(node, idx, test)); await settle_(); };
const q_ = s => document.querySelector(s), qq_ = s => [...document.querySelectorAll(s)];
/* В приложении сохранения живут в его файлах (BOX), в браузере в localStorage */
const wipe_ = () => { if (BOX) Object.keys(BOX).filter(k => k !== 'oh22_ver').forEach(k => store.del(k.slice(5))); Object.keys(localStorage).filter(k => k.startsWith('oh22_') && k !== 'oh22_ver').forEach(k => localStorage.removeItem(k)); seen.clear(); gal.clear(); tried.clear(); };
/* Ответы, ведущие к концовке: у четырёх старых они записаны в игре, остальные ищем случайными прохождениями */
const WAY = {}, way_ = id => WAY[id] || (WAY[id] = PATH[id] ? replay([], atEpilogue, (k => () => +PATH[id][k++])(0)).picks : (__paths(id, 3000).best || __paths(id, 9000).best));
const run_ = async (name, f) => { const t = Date.now(), b = T.bad; try { await f(); } catch (e) { T.bad++; T.log.push('CRASH ' + name + ' ' + e.message + ' ' + (e.stack || '').split('\n')[1]); } T.done.push(name + (T.bad === b ? ' ok ' : ' BAD ') + ((Date.now() - t) / 1000).toFixed(1) + 's'); };

/* 1. Ячейки сохранения */
T.slots = () => run_('slots', async () => {
  wipe_(); openMenu(); A_('no save: continue hidden', $('mCont').hidden); A_('no save: load disabled', $('mLoad').disabled);
  await goTo_('garage', 8); const a = snap_(S), logLen = S.log.length;
  openSys('save'); A_('nine slots to save into', qq_('.sl').length === 9, qq_('.sl').length); q_('.sl[data-k=s1]').click(); A_('saved to slot 1', store.get('s1', null) && snap_(store.get('s1').s) === a); A_('slot says saved', q_('.sl[data-k=s1] small').textContent === 'Сохранено'); A_('slot has a picture', !!q_('.sl[data-k=s1] canvas'));
  closeSys(); for (let i = 0; i < 3; i++) { nextLine(); await settle_(); } const c = snap_(S); A_('story moved on', c !== a);
  openSys('save'); let b = q_('.sl[data-k=s1]'); b.click(); A_('overwrite asks first', b.querySelector('.ask').textContent === 'Перезаписать?'); A_('first click keeps the old save', snap_(store.get('s1').s) === a); b.click(); A_('second click overwrites', snap_(store.get('s1').s) === c);
  q_('.sl[data-k=s9]').click(); A_('slot 9 works', snap_(store.get('s9').s) === c); closeSys();
  for (let i = 0; i < 2; i++) { nextLine(); await settle_(); } openSys('load'); A_('auto slot is in the load list', !!q_('.sl[data-k=auto]') && !q_('.sl[data-k=auto]').disabled); A_('empty slot can not be loaded', q_('.sl[data-k=s2]').disabled);
  q_('.sl[data-k=s1]').click(); A_('loading closes the menu', !sysOpen()); await settle_(); A_('slot 1 restored exactly', snap_(S) === c, [snap_(S).slice(0, 200), c.slice(0, 200)]); A_('text on screen is the saved line', $('text').textContent === op.text); A_('autosave follows', snap_(store.get('auto').s) === snap_(S));
  openSys('load'); const d = q_('.del[data-d=s1]'); d.click(); A_('delete asks first', !!store.get('s1', null)); d.click(); A_('second click deletes', store.get('s1', null) === null); A_('slot 9 stays', !!store.get('s9', null));
  b = q_('.del[data-d=s9]'); b.click(); await wait_(3200); A_('question goes away after 3 s', !b.dataset.ok && b.textContent === '✕', b.textContent); b.click(); A_('and asks again', !!store.get('s9', null)); closeSys();
  const au = snap_(store.get('auto').s); openMenu(); A_('continue is offered', !$('mCont').hidden); $('mCont').click(); await settle_(); A_('continue restores the place', snap_(S) === au);
  openMenu(); $('mNew').click(); A_('new game asks when there is a save', S === null && $('mNew').textContent.includes('Начать с начала?'), $('mNew').textContent); $('mNew').click(); await settle_(); A_('new game starts', S && S.picks.length === 0 && S.jr.length === 1, S && S.jr.length);
  /* сохранение прямо на выборе */ await goTo_('shop', 26); while (op.k !== 'choice') { nextLine(); await settle_(); } const e = snap_(S); openSys('save'); q_('.sl[data-k=s3]').click(); closeSys(); $('choices').classList.remove('arm'); $('choices').children[1].click(); await settle_(); A_('choice counted once', S.picks.length === JSON.parse(e)[4].length + 1); load('s3'); await settle_(); A_('back before the choice', snap_(S) === e && $('choices').children.length >= 2);
  openMenu();
});

/* 2. Все концовки настоящими кнопками */
T.play = (ids = Object.keys(ENDS)) => run_('play ' + ids.length, async () => {
  for (const id of ids) {
    const p = way_(id); if (!p) { A_(id + ': there is a way', false); continue; } const r = await __play(p, 240000 * (T.k || 1)); A_(id + ': ending by real buttons', r.end === ENDS[id][1], r); A_(id + ': every answer was used', r.picks === p.length, [r.picks, p.length]); A_(id + ': faces and pictures', !r.badFace.length && !r.broken.length && !r.spritesOverArt.length, r); A_(id + ': nothing lies over the text and the answers', !r.covered.length, r.covered);
    const ps = S.jr.filter(e => e[0] === 'pick'), sum = { a: 35, h: 5, t: 85, y: 45, r: 20, w: 0 }; ps.forEach(e => { for (const k in e[4]) sum[k] += e[4][k]; }); A_(id + ': journal explains every change of trust', JSON.stringify(sum) === JSON.stringify(S.v), [sum, S.v]); A_(id + ': answers are in the journal once', ps.length === p.length && ps.every((e, i) => e[3] === optText(p[i])), ps.length); A_(id + ': journal has no repeats', new Set(S.jr.filter(e => e[0] !== 'pick').map(e => e[0] + e[1])).size === S.jr.filter(e => e[0] !== 'pick').length);
    A_(id + ': clean final screen', !/undefined|NaN|\|/.test($('end').textContent), $('end').textContent.slice(0, 200)); A_(id + ': ending is stored', store.get('ends', []).includes(id) && store.get('endst', {})[id].p.length === p.length); A_(id + ': autosave is cleared', store.get('auto', null) === null); const days = S.jr.filter(e => e[0] === 'ch').map(e => e[2].split('|')[2]); T.log.push('info: ' + id + ' ' + r.steps + ' steps, ' + r.sec + ' s, scenes ' + r.scenes + ', without a picture ' + r.empty.length + ', days ' + days.length);
  }
  openMenu();
});

/* 3. Галерея и просмотр */
T.gallery = () => run_('gallery', async () => {
  wipe_(); openMenu(); openSys('gal'); A_('everything is locked at first', qq_('.tile.shut').length === Math.min(12, ART.length) && !q_('button.tile'), qq_('.tile.shut').length); A_('locked tiles hide names', !/Договор/.test($('sbody').textContent)); closeSys();
  await __play(way_('good'), 90000 * (T.k || 1)); const g1 = gal.size, a1 = ART.filter(a => gal.has(a[0])).length; A_('good ending opened pictures', a1 >= 14, a1); A_('gallery is stored', store.get('gal', []).length === g1); openMenu(); openSys('gal');
  const n = qq_('button.tile').length, sh = qq_('.tile.shut').length; A_('page has 12 tiles', n + sh === 12, n + sh); q_('button.tile').click(); A_('viewer opens', $('viewer').classList.contains('open') && !!q_('#viewer .vpic img')); A_('viewer has only open pictures', vList.length === a1 && vList.every(a => gal.has(a[0])), vList.length);
  const f = $('vCap').textContent; $('vNext').click(); A_('next picture', $('vCap').textContent !== f && $('vNum').textContent.startsWith('2 /')); $('vPrev').click(); $('vPrev').click(); A_('goes round', $('vNum').textContent.startsWith(a1 + ' /'), $('vNum').textContent); A_('one picture in the viewer', qq_('#viewer .vpic').length === 1); key_('ArrowRight'); A_('arrow key turns', $('vNum').textContent.startsWith('1 /')); key_('Escape'); A_('escape closes only the viewer', !$('viewer').classList.contains('open') && sysOpen());
  const last = Math.ceil(ART.length / 12) - 1; q_(`[data-p="${last}"]`).click(); A_('last page has the rest', qq_('.tile').length === ART.length - 12 * last, qq_('.tile').length); q_('[data-g="1"]').click(); A_('places tab', qq_('.tile').length === 12 && $('sbody').textContent.includes('из ' + PLACE.length)); closeSys(); const names = ART.concat(PLACE).map(a => a[1]); A_('all picture names are distinct', new Set(names).size === names.length, names.filter((x, i) => names.indexOf(x) !== i));
  T.log.push('info: after the good ending pictures ' + a1 + '/' + ART.length + ', places ' + PLACE.filter(a => gal.has(a[0])).length + '/' + PLACE.length); openMenu();
});

/* 4. Коллекция концовок и повтор финала */
T.endings = ids => run_('endings', async () => {
  wipe_(); openMenu(); openSys('ends'); A_('no endings yet', qq_('.fin.shut').length === NEND && !q_('[data-e]')); A_('no spoilers', !Object.values(ENDS).some(E => $('sbody').textContent.includes(E[1]))); closeSys();
  await goTo_('view', 8); const keep = JSON.stringify(store.get('auto')), all = ids || Object.keys(ENDS), st = {}; all.forEach(k => { st[k] = PATH[k] ? { t: 1 } : { t: 1, p: way_(k) }; }); store.set('ends', all); store.set('endst', st); openMenu();
  for (const id of all) {
    openSys('ends'); q_(`[data-e=${id}]`).click(); A_(id + ': replay starts at the epilogue', S && S.re && S.n === 'end_' + id && $('card').classList.contains('open'), S && S.n); let g = 0;
    while (!$('end').classList.contains('open') && g++ < 400) { await settle_(); nextLine(); await wait_(2); }
    A_(id + ': right ending', q_('#end h2') && q_('#end h2').textContent === ENDS[id][1], q_('#end h2') && q_('#end h2').textContent); A_(id + ': says it is a replay', /Повтор финала/.test($('end').textContent)); A_(id + ': main save untouched', JSON.stringify(store.get('auto')) === keep); A_(id + ': list untouched', store.get('ends').length === all.length); $('eEnds').click(); A_(id + ': back to the list', sysOpen() && tab === 'ends' && S === null && !$('end').classList.contains('open')); closeSys();
  }
  playEnding(all[0]); await settle_(); openSys('save'); A_('saving is off in a replay', qq_('.sl').every(b => b.disabled)); closeSys(); openMenu(); $('mCont').click(); await settle_(); A_('main game goes on', S && !S.re && S.n === 'view'); openMenu();
});

/* 5. Карта дорог */
T.road = () => run_('road', async () => {
  wipe_(); openMenu(); openSys('road'); A_('empty map', !q_('button.stop') && !q_('button.plate') && qq_('.lane.shut').length === 5); A_('no names before they are known', !/Жаба|тоннел|88,4|GC8|Без связи/.test($('sbody').textContent), $('sbody').textContent.slice(0, 300)); closeSys();
  const p = way_('client'); await __play(p, 90000 * (T.k || 1)); const chs = S.jr.filter(e => e[0] === 'ch' && !/\|Эпилог$/.test(e[2])); openMenu(); openSys('road'); const st = qq_('button.stop'); A_('every day of the game is on the map', st.length === chs.length, [st.length, chs.length]); A_('one ending plate', qq_('button.plate').length === 1); A_('other roads stay hidden', qq_('.lane:not(.shut)').length === 1);
  for (const n of ['ch3', 't_yard', 't_eve']) {
    if (!sysOpen()) openSys('road'); const b = q_(`button.stop[data-r="${n}"]`); if (!b) { A_('stop ' + n, false); continue; } b.click(); const go = $('rGo'); A_(n + ': card with a button', !!go && /Перед этим ты решил/.test($('rcard').textContent)); go.click(); if (S === null) $('rGo').click(); await settle_(); A_(n + ': game starts there', S && S.n === n, S && S.n); const k = S.picks.length, e = replay(p, (q, o) => q.n === S.n && q.i === S.i); A_(n + ': same people and values as then', e && JSON.stringify([e.v, e.f, e.picks]) === JSON.stringify([S.v, S.f, S.picks]), [S.v, e && e.v]);
    let g = 0; while (op.k !== 'choice' && g++ < 200) { nextLine(); await settle_(); } const o = openOpts(S, op), was = p[k] && +p[k].split(':')[1], j = o.findIndex(x => x !== was); $('choices').classList.remove('arm'); $('choices').children[j].click(); await settle_(); A_(n + ': another answer goes on', S.picks.length === k + 1 && S.picks[k] !== p[k]); openMenu();
  }
  openSys('road'); q_('button.plate').click(); $('rEnd').click(); await settle_(); A_('ending from the map', S && S.re && S.n === 'end_client'); openMenu();
});

/* 6. Журнал, отношения, история */
T.journal = () => run_('journal', async () => {
  await goTo_('y_cakes', 9); const h = journal(S); A_('journal text is whole', !/undefined|NaN|\|/.test(h)); openSys('rel'); A_('relations: two dials for Aoi', qq_('.rel.main .dial').length === 2); A_('relations: second dial for Yui', qq_('.rel')[2].querySelectorAll('.dial').length === 2); A_('relations: no numbers', !/\d/.test($('sbody').textContent.replace(/GC8|88,4/g, '')), $('sbody').textContent); A_('relations: no hidden flags', !/honest|bounds|strike|концовк/i.test($('sbody').innerHTML)); showTab('log'); A_('history has lines', qq_('.log p').length === S.log.length); closeSys();
  /* описание человека меняется вместе с историей */ const seenT = {}; for (const n of ['ch3', 'w_sun', 't_offer', 'y_cakes', 'eve', 'g_free', 'd_hotel']) { const s = __at(n, 3); S = s; for (const c in ABOUT) (seenT[c] = seenT[c] || new Set()).add(about(c)); } S = null; A_('descriptions change', Object.values(seenT).every(x => x.size > 1), Object.values(seenT).map(x => x.size)); const words = [0, 29, 30, 59, 60, 79, 80, 100].map(x => LV[level(x)]).join(); A_('trust levels', words === 'враждебность,враждебность,настороженность,настороженность,доверие,доверие,преданность,преданность', words); openMenu();
});

/* 7. Настройки */
T.settings = () => run_('settings', async () => {
  const was = JSON.stringify(cfg); cfg.anim = cfg.cam = true; applyCfg(); await goTo_('garage', 8); openSys('set');
  qq_('#oS button')[3].click(); A_('speed at once', cfg.speed === 0 && store.get('cfg').speed === 0); qq_('#oS button')[0].click(); A_('speed slow', cfg.speed === 45); qq_('#oA button')[2].click(); A_('auto pauses', cfg.auto === .6);
  $('oM').value = .2; $('oM').oninput(); A_('music volume', cfg.music === .2 && store.get('cfg').music === .2); $('oF').value = 0; $('oF').oninput(); A_('effects volume', cfg.sfx === 0); $('oX').click(); A_('mute', cfg.mute === true && store.get('cfg').mute === true); $('oX').click(); A_('sound back', cfg.mute === false);
  $('oN').click(); A_('animations off', !cfg.anim && ROOT.classList.contains('still') && ROOT.classList.contains('nocam') && $('oC').disabled); closeSys(); await goTo_('konbini', 3); A_('weather stops', !fx.info().on, fx.info()); const run = document.getAnimations().filter(a => a.playState === 'running' && a.effect && a.effect.getComputedTiming().duration > 300 && a.effect.getComputedTiming().iterations === Infinity); A_('no endless animations when switched off', run.length === 0, run.map(a => a.animationName + ' ' + (a.effect.target.id || a.effect.target.className)).slice(0, 5));
  const t0 = performance.now(), k = shown; let g = 0; while (shown === k && g++ < 60) { nextLine(); if (typing) endType(); if (op.k === 'choice') { $('choices').classList.remove('arm'); $('choices').children[0].click(); } if ($('card').classList.contains('open')) $('card').click(); } A_('scenes change at once without animations', shown !== k && !busy, [shown, busy, performance.now() - t0 | 0]);
  openSys('set'); $('oN').click(); A_('animations on again', cfg.anim && !ROOT.classList.contains('still')); $('oC').click(); A_('camera off alone', !cfg.cam && ROOT.classList.contains('nocam') && !ROOT.classList.contains('still')); closeSys(); Object.assign(cfg, JSON.parse(was)); store.set('cfg', cfg); applyCfg(); openMenu();
});

/* 8. Клавиши, мышь, режимы */
T.keys = () => run_('keys', async () => {
  Object.defineProperty(document, 'hidden', { get: () => false, configurable: true }); const sp = cfg.speed; await goTo_('garage', 8); const at = () => S.n + ':' + S.i; let p = at();
  key_(' '); await settle_(); A_('space goes on', at() !== p); p = at(); key_('Enter'); await settle_(); A_('enter goes on', at() !== p); p = at(); key_(' ', { repeat: true }); await wait_(30); A_('held space does not run away', at() === p);
  cfg.speed = 45; nextLine(); await wait_(10); if (trGo) trGo(); if (typing) { p = at(); nextLine(); A_('first click finishes the line', !typing && at() === p); } cfg.speed = sp; await settle_();
  key_('h'); A_('H hides the text', !uiOn && $('stage').classList.contains('bare')); p = at(); key_(' '); A_('next key brings it back, no step', uiOn && at() === p); document.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true })); A_('right click hides', !uiOn); document.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true })); A_('right click shows', uiOn);
  key_('l'); A_('L history', sysOpen() && tab === 'log'); key_(' '); A_('space does nothing under the menu', at() === p); key_('Escape'); A_('escape closes', !sysOpen()); key_('д'); A_('Russian L', sysOpen() && tab === 'log'); key_('Escape'); key_('j'); A_('J journal', tab === 'jour' && sysOpen()); key_('Escape'); key_('r'); A_('R relations', tab === 'rel' && sysOpen()); key_('Escape'); key_('m'); A_('M map', tab === 'road' && sysOpen()); key_('Escape'); key_('Escape'); A_('escape opens the menu', sysOpen()); key_('Escape');
  $('stage').dispatchEvent(new WheelEvent('wheel', { deltaY: -100, bubbles: true })); A_('wheel up opens history', sysOpen() && tab === 'log'); closeSys();
  /* ответы цифрами, защита от случайного щелчка */ await goTo_('shop', 24); let g = 0; while (op.k !== 'choice' && g++ < 40) { nextLine(); await settle_(); } nextLine(); const n = S.picks.length; begin(JSON.parse(JSON.stringify(S))); g = 0; while (!$('choices').children.length && g++ < 400) { if (trGo) trGo(); if (typing) endType(); await wait_(4); } A_('choices are locked for a moment', $('choices').classList.contains('arm') && getComputedStyle($('choices')).pointerEvents === 'none', getComputedStyle($('choices')).pointerEvents); key_('1'); A_('early key is ignored', S.picks.length === n); await wait_(450); A_('choices unlock', !$('choices').classList.contains('arm')); key_('ArrowDown'); A_('arrow focuses the first answer', document.activeElement === $('choices').children[0]); key_('2'); await settle_(); A_('key 2 picks the second answer', S.picks.length === n + 1);
  /* пропуск только прочитанного */ seen.clear(); startNew(); await settle_(); for (let i = 0; i < 6; i++) { nextLine(); await settle_(); } const far = at(); startNew(); await settle_(); setSkip(true); A_('skip mode is on', skip); await wait_(1500); A_('skip stops at new text', !skip && seen.has(at()), [skip, at(), far]); T.log.push('info: skip went to ' + at() + ', read before up to ' + far);
  /* авто */ cfg.speed = 10; const au = cfg.auto; cfg.auto = .6; await goTo_('garage', 8); p = at(); setAuto(true); A_('auto button is lit', $('bAuto').classList.contains('on')); await wait_(9000); A_('auto reads on', at() !== p, [p, at()]); setAuto(false); cfg.auto = au; cfg.speed = sp; openMenu();
});

/* 9. Очень быстрые и случайные щелчки: состояние должно оставаться связным */
T.fuzz = (ms = 25000) => run_('fuzz', async () => {
  const t0 = Date.now(); let acts = 0, ends = 0, games = 1; const R = n => Math.random() * n | 0; startNew(); const kinds = {};
  while (Date.now() - t0 < ms) {
    const r = R(100); acts++; const l = (S ? 'g' : 'm'); let what = '';
    if ($('end').classList.contains('open') && !sysOpen()) { ends++; const re = S && S.re; if (R(3) || re) { $('eMenu').click(); $('mNew').click(); if (!S) $('mNew').click(); } else $('eNew').click(); games++; what = 'end'; }
    else if (!S) { if (sysOpen()) key_('Escape'); startNew(); games++; what = 'start'; }
    else if (r < 46) { [$('dlg'), $('scene'), $('chars')][R(3)].click(); what = 'click'; } else if (r < 60) { key_([' ', 'Enter'][R(2)]); what = 'key'; } else if (r < 72) { key_(String(1 + R(6))); what = 'digit'; }
    else if (r < 78) { const c = $('choices').children; if (c.length && !$('choices').classList.contains('arm')) { const b = c[R(c.length)]; b.click(); b.click(); } what = 'double pick'; } else if (r < 81) { $('bAuto').click(); what = 'auto'; } else if (r < 84) { $('bSkip').click(); what = 'skip'; } else if (r < 86) { $('bHide').click(); what = 'hide'; } else if (r < 88) { document.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true })); what = 'context'; }
    else if (r < 91) { openSys(['save', 'load', 'log', 'jour', 'rel', 'gal', 'ends', 'set', 'road', undefined][R(10)]); what = 'sys'; } else if (r < 95) { key_('Escape'); what = 'esc'; } else if (r < 96) { if ($('card').classList.contains('open')) { $('card').click(); $('card').click(); } what = 'card'; } else if (r < 97) { store.set('s5', { t: Date.now(), key: shown, s: S }); what = 'save'; } else if (r < 98) { if (goodSave(store.get('s5', null))) load('s5'); what = 'load'; } else { $('stage').dispatchEvent(new WheelEvent('wheel', { deltaY: -100, bubbles: true })); what = 'wheel'; }
    kinds[what] = (kinds[what] || 0) + 1;
    if (S && !$('end').classList.contains('open')) {
      const o = STORY[S.n] && STORY[S.n][S.i]; if (!o) { A_('place exists after ' + what, false, S.n + ':' + S.i); break; } if (op && !busy && op !== o && !$('card').classList.contains('open')) A_('step and state agree after ' + what, false, S.n + ':' + S.i);
      if (op && !busy && !typing && o === op && $('text').textContent && !$('card').classList.contains('open') && $('text').textContent !== op.text) A_('text matches the place after ' + what, false, [S.n + ':' + S.i, $('text').textContent.slice(0, 60), op.text.slice(0, 60)]);
      if (S.picks.length !== S.jr.filter(e => e[0] === 'pick').length) { A_('journal agrees with answers after ' + what, false); break; }
      if (qq_('#scene .bg').length !== 2 || $('chars').children.length > 8) A_('layers in order after ' + what, false, $('chars').children.length);
      if (acts % 40 === 0) { const e = replay(S.picks, q => q.n === S.n && q.i === S.i && q.picks.length === S.picks.length); A_('values equal an honest replay', e && JSON.stringify(e.v) === JSON.stringify(S.v) && JSON.stringify(e.f) === JSON.stringify(S.f), [S.n + ':' + S.i, S.v, e && e.v]); }
    }
    if (T.bad > 8) break; if (R(3)) await wait_(R(14));
  }
  T.log.push('info: fuzz ' + acts + ' actions, games ' + games + ', endings ' + ends + ', kinds ' + JSON.stringify(kinds)); store.del('s5'); openMenu();
});

/* 10. Память */
T.memory = (n = 3) => run_('memory', async () => {
  const at = []; for (let i = 0; i < n; i++) { await __play(way_(['good', 'secret', 'neutral', 'bad'][i % 4]), 90000 * (T.k || 1)); for (const t of ['jour', 'gal', 'rel', 'log', 'ends', 'road']) { openSys(t); await wait_(5); closeSys(); } openMenu(); await wait_(1300); at.push([document.getElementsByTagName('*').length, document.getAnimations().length, Math.round((performance.memory || { usedJSHeapSize: 0 }).usedJSHeapSize / 1048576)]); }
  T.log.push('info: elements, animations, heap MB after each game ' + JSON.stringify(at)); A_('elements do not pile up', Math.abs(at[at.length - 1][0] - at[0][0]) < 40, at); A_('animations do not pile up', at[at.length - 1][1] <= at[0][1] + 4, at);
});

/* 11. Сохранения прежних версий: настоящая игра 1.0 или 2.0 в соседнем окне, снимки её данных в случайных местах, затем запуск 2.2 на этих данных */
T.dumps = [];
T.oldmake = (ver, path, n = 6, from = 8, span = 420) => run_('saves of ' + ver, async () => {
  const pre = ver === 1 ? 'oh_' : ver === 21 ? 'oh21_' : 'oh2_', own = {}; Object.keys(localStorage).filter(x => /^oh/.test(x)).forEach(x => { own[x] = localStorage.getItem(x); localStorage.removeItem(x); });
  const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;left:0;top:0;width:1000px;height:600px;z-index:999'; f.src = 'v' + ver + '.html'; document.body.append(f); await new Promise(r => { f.onload = r; }); await wait_(800); const w = f.contentWindow, ev = c => w.eval(c), d$ = i => w.document.getElementById(i);
  const take = new Set(); while (take.size < n) take.add(from + (Math.random() * span | 0)); ev('startNew()'); let steps = 0, k = 0; const t0 = Date.now(), dump = () => { const d = {}; Object.keys(localStorage).filter(x => x.startsWith(pre)).forEach(x => { d[x] = localStorage.getItem(x); }); return d; }, p = path && /^\d/.test(path) ? path : String(ev('PATH.' + (path || 'good')));
  while (Date.now() - t0 < 60000 && !d$('end').classList.contains('open')) { const c = d$('choices'), card = d$('card'); if (card && card.classList.contains('open')) { card.click(); await wait_(4); continue; } if (c.children.length && !ev('typing')) { c.classList.remove('arm'); c.children[+p[k++] % c.children.length].click(); } else ev('nextLine()'); steps++; if (take.has(steps)) { await wait_(400); const d = dump(); if (d[pre + (ver === 1 ? 'save' : 'auto')]) T.dumps.push([ver, d]); } await wait_(3); }
  await wait_(300); T.dumps.push([ver, dump()]); T.log.push('info: version ' + ver + ' played ' + steps + ' steps, ' + k + ' answers, dumps ' + T.dumps.length + ', keys ' + Object.keys(dump()).join()); f.remove(); Object.keys(localStorage).filter(x => /^oh/.test(x)).forEach(x => localStorage.removeItem(x)); Object.keys(own).forEach(x => localStorage.setItem(x, own[x]));
});
T.oldload = (from = 0, to = 99) => run_('old saves into 2.2', async () => {
  const own = {}; Object.keys(localStorage).filter(x => /^oh/.test(x)).forEach(x => { own[x] = localStorage.getItem(x); });
  for (const [ver, d] of T.dumps.filter(x => x[0] !== 21).slice(from, to)) {
    Object.keys(localStorage).filter(x => /^oh/.test(x)).forEach(x => localStorage.removeItem(x)); Object.keys(d).forEach(x => localStorage.setItem(x, d[x])); const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;left:0;top:0;width:1000px;height:600px;z-index:999'; f.src = 'game.html?' + Math.random(); document.body.append(f); await new Promise(r => { f.onload = r; }); await wait_(300);
    const w = f.contentWindow, ev = c => w.eval(c), raw = d[ver === 1 ? 'oh_save' : 'oh2_auto'], s = raw && (ver === 1 ? JSON.parse(raw) : JSON.parse(raw).s), id = ver + ' ' + (s ? s.n + ':' + s.i : 'after the end'); A_(id + ': progress is recognised', ev('moved') === true && /прежней версии/.test(w.document.getElementById('found').textContent), w.document.getElementById('found').textContent); A_(id + ': no errors', ev('__err').length === 0, ev('__err'));
    if (s) {
      A_(id + ': continue is offered', !w.document.getElementById('mCont').hidden); w.document.getElementById('mCont').click(); await ev('(async()=>{const t0=Date.now();while(Date.now()-t0<5000){if($("card").classList.contains("open"))$("card").click();else if(trGo)trGo();else if(typing)endType();else if(op&&!busy)return true;await wait_(5);}})()'); const q = JSON.parse(ev('JSON.stringify(S)')), was = s.picks.map(t => WAS[t]); T.log.push('info: ' + id + ' -> ' + q.n + ':' + q.i + ', answers ' + s.picks.length + ' -> ' + q.picks.length);
      const lost = was.filter(x => !q.picks.includes(x)), other = /пошла иначе/.test(w.document.getElementById('toast').textContent); if (lost.length) T.log.push('info: ' + id + ' answers that no longer fit: ' + lost.join()); A_(id + ': old answers are kept or the change is explained', !lost.length || other, lost); const e = replay(q.picks, z => z.n === q.n && z.i === q.i && z.picks.length === q.picks.length); A_(id + ': values are honest', e && JSON.stringify([e.v, e.f]) === JSON.stringify([q.v, q.f]), [q.v, e && e.v]); A_(id + ': text shown', ev('$("text").textContent') === ev('op.text')); A_(id + ': old data is explained', /прежней версии/.test(w.document.getElementById('toast').textContent), w.document.getElementById('toast').textContent);
      const go = ev('(()=>{let n=0;const s=JSON.parse(JSON.stringify(S));for(let g=0;g<4000;g++){const o=advance(s);if(o.k==="end")return o.arg;if(o.k==="choice"){const l=openOpts(s,o);if(!l.length)return"";pick(s,o,l[Math.random()*l.length|0]);}else s.i++;}})()'); A_(id + ': the story can be finished', !!go && !!ENDS[go.trim()], go);
    } else A_(id + ': ending is open', ev('store.get("ends",[]).length') > 0 && ev('store.get("ends",[]).every(k=>gal.has(ENDS[k][4]))') && ev('store.get("ends",[]).every(k=>!!endState(k))'));
    A_(id + ': old data is not changed', Object.keys(d).every(x => localStorage.getItem(x) === d[x])); f.remove(); await wait_(50);
  }
  Object.keys(localStorage).filter(x => /^oh/.test(x)).forEach(x => localStorage.removeItem(x)); Object.keys(own).forEach(x => localStorage.setItem(x, own[x]));
});
/* 12. Сохранения 2.1: то же место, те же люди и числа, а слова уже новые */
T.load21 = (from = 0, to = 99) => run_('2.1 into 2.2', async () => {
  const own = {}; Object.keys(localStorage).filter(x => /^oh/.test(x)).forEach(x => { own[x] = localStorage.getItem(x); }); const words = new Set(Object.values(STORY).flat().flatMap(o => [o.text, ...(o.opts || []).map(q => q.text)]).filter(Boolean)), evs = new Set(Object.values(STORY).flat().flatMap(o => (o.pre || []).filter(p => p.k === 'ev').map(p => p.arg)));
  for (const [ver, d] of T.dumps.filter(x => x[0] === 21).slice(from, to)) {
    Object.keys(localStorage).filter(x => /^oh/.test(x)).forEach(x => localStorage.removeItem(x)); Object.keys(d).forEach(x => localStorage.setItem(x, d[x])); const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;left:0;top:0;width:1000px;height:600px;z-index:999'; f.src = 'game.html?' + Math.random(); document.body.append(f); await new Promise(r => { f.onload = r; }); await wait_(300);
    const w = f.contentWindow, ev = c => w.eval(c), raw = k => d['oh21_' + k] ? JSON.parse(d['oh21_' + k]) : null, now = k => ev(`JSON.stringify(store.get('${k}', null))`), a = raw('auto'), s = a && a.s, id = '2.1 ' + (s ? s.n + ':' + s.i : 'after the end');
    A_(id + ': progress is recognised', ev('moved') === true); A_(id + ': no errors', ev('__err').length === 0, ev('__err')); A_(id + ': settings', now('cfg') === JSON.stringify(raw('cfg')), [now('cfg'), raw('cfg')]);
    for (const k of ['ends', 'endst', 'road', 'tried', 'gal']) A_(id + ': ' + k + ' is the same', JSON.stringify([].concat(JSON.parse(now(k)) || []).sort()) === JSON.stringify([].concat(raw(k) || []).sort()), [now(k), raw(k)]);
    const sn = JSON.parse(now('seen') || '[]'); A_(id + ': read lines are counted', sn.length === (raw('seen') || []).length && sn.every(x => { const [n, i] = x.split(':'); return STORY[n] && STORY[n][i] && (STORY[n][i].k === 'say' || STORY[n][i].k === 'choice'); }), sn.length); A_(id + ': every ending can be replayed', ev('store.get("ends",[]).every(k=>!!endState(k))'));
    if (s) {
      const b = JSON.parse(now('auto')), q = b.s, i = shiftTo(s.n, s.i); A_(id + ': same place', q.n === s.n && q.i === i, [q.n, q.i, i]); A_(id + ': same people, values and answers', JSON.stringify([q.v, q.f, q.picks, q.strikes, q.met]) === JSON.stringify([s.v, s.f, s.picks, s.strikes, s.met]), [q.v, s.v]); { const z = x => JSON.stringify(Object.assign({}, x, { emo: s.n in SHIFT ? 0 : x.emo })); A_(id + ': same scene', z(q.view) === z(s.view), [q.view, s.view]); } A_(id + ': same time and picture', b.t === a.t && b.key === a.key && !b.old, [b.key, a.key]);
      A_(id + ': journal keeps its size', q.jr.length === s.jr.length && q.jr.every((e, j) => e[0] === s.jr[j][0]), [q.jr.length, s.jr.length]); A_(id + ': journal has new words only', q.jr.every(e => e[0] === 'ch' || (e[0] === 'ev' ? evs.has(e[2]) : words.has(e[2]) && words.has(e[3]))), q.jr.find(e => e[0] === 'ev' && !evs.has(e[2]))); A_(id + ': history has new words only', q.log.every(l => words.has(l[1])), q.log.find(l => !words.has(l[1]))); A_(id + ': history is not shorter', q.log.length >= Math.min(220, s.log.length), [q.log.length, s.log.length]);
      w.document.getElementById('mCont').click(); await ev('(async()=>{const t0=Date.now();while(Date.now()-t0<5000){if($("card").classList.contains("open"))$("card").click();else if(trGo)trGo();else if(typing)endType();else if(op&&!busy)return true;await wait_(5);}})()'); A_(id + ': text shown', ev('$("text").textContent') === ev('op.text')); A_(id + ': no odd message', !/прежней версии/.test(w.document.getElementById('toast').textContent));
      const go = ev('(()=>{const s=JSON.parse(JSON.stringify(S));for(let g=0;g<4000;g++){const o=advance(s);if(o.k==="end")return o.arg;if(o.k==="choice"){const l=openOpts(s,o);if(!l.length)return"";pick(s,o,l[Math.random()*l.length|0]);}else s.i++;}})()'); A_(id + ': the story can be finished', !!go && !!ENDS[go.trim()], go); T.log.push('info: ' + id + ' -> ' + q.n + ':' + q.i + ', answers ' + q.picks.length + ', journal ' + q.jr.length + ', read ' + sn.length);
    }
    A_(id + ': old data is not changed', Object.keys(d).every(x => localStorage.getItem(x) === d[x])); f.remove(); await wait_(50);
  }
  Object.keys(localStorage).filter(x => /^oh/.test(x)).forEach(x => localStorage.removeItem(x)); Object.keys(own).forEach(x => localStorage.setItem(x, own[x]));
});
/* 13. Каждая строка узлов, где добавлены реплики: девять ячеек 2.1 за раз. Устройство обоих сценариев сравнивается целиком */
T.shift = () => run_('shifted lines', async () => {
  const own = {}; Object.keys(localStorage).filter(x => /^oh/.test(x)).forEach(x => { own[x] = localStorage.getItem(x); localStorage.removeItem(x); }); const box = async src => { const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;left:0;top:0;width:1000px;height:600px;z-index:999'; f.src = src; document.body.append(f); await new Promise(r => { f.onload = r; }); await wait_(300); return f; };
  let f = await box('v21.html'); const A = f.contentWindow.eval('JSON.parse(JSON.stringify(STORY))'); let same = 0; for (const n in A) { const B = STORY[n]; A_(n + ': node exists', !!B); if (!B) continue; A_(n + ': size', B.length - A[n].length === (SHIFT[n] || []).reduce((a, x) => a + x[1], 0), [A[n].length, B.length]); A[n].forEach((o, i) => { const q = B[shiftTo(n, i)], text = /^(ch|toast)$/.test(o.k); if (!q || q.k !== o.k || q.who !== o.who || q.to !== o.to || !text && q.arg !== o.arg || (q.opts || []).length !== (o.opts || []).length || !!q.cond !== ('cond' in (STORY[n][shiftTo(n, i)] || {}) && !!q.cond) || (o.opts || []).some((z, j) => z.fx !== q.opts[j].fx || z.to !== q.opts[j].to)) A_(n + ':' + i + ' same step', false, [o, q]); else same++; }); } A_('no new nodes', Object.keys(STORY).length === Object.keys(A).length); T.log.push('info: the same steps ' + same);
  const list = []; for (const n in SHIFT) A[n].forEach((o, i) => { if (/^(say|choice|ch)$/.test(o.k)) list.push([n, i]); }); let done = 0;
  while (list.length) {
    const part = [], l = list.splice(0, 9); for (const [n, i] of l) { const s = f.contentWindow.eval(`JSON.stringify(__at('${n}', ${i}))`); const z = s && s !== 'null' ? JSON.parse(s) : null; if (z && z.i === i) part.push(z); } localStorage.setItem('oh21_ver', '21'); part.forEach((z, j) => localStorage.setItem('oh21_s' + (j + 1), JSON.stringify({ t: 5, key: 'konbini', s: z }))); f.remove();
    f = await box('game.html?' + Math.random()); part.forEach((z, j) => { const p = JSON.parse(localStorage.getItem('oh22_s' + (j + 1)) || 'null'), q = p && p.s; A_(z.n + ':' + z.i + ' slot is there', !!q); if (!q) return; const o = STORY[q.n][q.i], was = A[z.n][z.i]; A_(z.n + ':' + z.i + ' same line', q.n === z.n && q.i === shiftTo(z.n, z.i) && o.k === was.k && o.who === was.who && JSON.stringify([q.v, q.f, q.picks]) === JSON.stringify([z.v, z.f, z.picks]) && q.jr.length === z.jr.length, [q.n, q.i]); done++; }); A_('no errors', f.contentWindow.eval('__err').length === 0);
    f.remove(); Object.keys(localStorage).filter(x => /^oh/.test(x)).forEach(x => localStorage.removeItem(x)); if (list.length) f = await box('v21.html');
  }
  T.log.push('info: saves checked line by line ' + done); Object.keys(own).forEach(x => localStorage.setItem(x, own[x]));
});
/* Запуск в фоне: T.go(['slots', 'keys']), результат смотреть в T.done и T.log */
T.go = async list => { T.busy = 1; for (const x of list) { const [n, ...a] = [].concat(x); await T[n](...a); } T.busy = 0; };
'tests ready'