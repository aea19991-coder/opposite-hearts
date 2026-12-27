/* Проверки на телефоне. Идут внутри самого приложения (отладочная сборка), снаружи ими управляет сценарий phone_android.sh или phone_ios.sh.
   Приложение загружает этот файл вместе с testkit.js, tests.js и tests_apps.js и запускает __phone(номер этапа). Строки с ## сценарий читает из журнала:
   SHOT имя (снять экран), TURN wide или tall (повернуть), TAP x y (коснуться точки экрана), DONE номер (этап закончен) */
window.__phone = async ph => {
  T.k = 4; /* эмулятор рисует медленно, времени на прохождение внутри проверок нужно больше */
  const say = m => console.log('## ' + m), wait = wait_, shot = async (n, ms = 3500) => { await wait(700); await until(() => !drawing && !LINE.length && [...document.images].every(i => i.complete), 25000); for (let i = 0; i < 14; i++) await Promise.race([new Promise(requestAnimationFrame), wait(1500)]); window.__shot = ''; say('SHOT ' + n); if (APP === 'ios') await until(() => window.__shot === 'shot_' + n, 200000); else await wait(ms); };
  const until = async (f, ms = 15000) => { const t = Date.now(); while (Date.now() - t < ms) { if (f()) return true; await wait(60); } return false; };
  const turn = async wide => { if (innerWidth > innerHeight === wide) return; say('TURN ' + (wide ? 'wide' : 'tall')); say((await until(() => innerWidth > innerHeight === wide)) ? `turned ${innerWidth}x${innerHeight}` : 'NOT TURNED'); const t = Date.now(), e = $('stage'); if (!(await until(() => Math.abs(e.clientWidth - innerWidth) < 2 && Math.abs(e.clientHeight - innerHeight) < 2, 25000))) say(`THE PAGE IS STILL ${e.clientWidth}x${e.clientHeight}, THE WINDOW ${innerWidth}x${innerHeight}`); else if (Date.now() - t > 200) say(`laid out ${Date.now() - t} ms later`); await wait(900); };
  const step = async n => { for (let i = 0; i < n; i++) { if ($('card').classList.contains('open')) $('card').click(); else if (trGo) trGo(); else if (op && op.k === 'choice' && !typing && $('choices').children.length) { $('choices').classList.remove('arm'); $('choices').children[0].click(); } else nextLine(); await wait(15); } };
  const toChoice = async () => { for (let i = 0; i < 900; i++) { if (op && op.k === 'choice' && !typing && $('choices').children.length) return true; if ($('card').classList.contains('open')) $('card').click(); else if (trGo) trGo(); else nextLine(); await wait(12); } return false; };
  const at = () => S ? `${S.n}:${S.i} picks ${S.picks.length}` : 'no game', css = n => getComputedStyle(ROOT).getPropertyValue(n).trim();
  const wide = () => { const w = document.documentElement.scrollWidth; return w > innerWidth ? `WIDER THAN THE SCREEN ${w}>${innerWidth}` : 'no sideways scroll'; };
  const fps = async (name, ms) => { const d = []; let p = performance.now(), end = p + ms; while (p < end) { const t = await new Promise(requestAnimationFrame); d.push(t - p); p = t; } d.shift(); const q = [...d].sort((a, b) => a - b); return `${name}: ${Math.round(1000 / (q.reduce((a, b) => a + b, 0) / q.length))} fps, longest frame ${Math.round(q[q.length - 1])} ms`; };
  const verdict = n => { say(`${n}: ok ${T.ok}, bad ${T.bad}`); T.log.slice(0, 12).forEach(l => say('  ' + l)); }, fresh = () => { T.ok = T.bad = 0; T.log = []; T.done = []; };
  /* Настоящее касание: сценарий снаружи нажимает на экран в этой точке */
  const tap = async id => { const e = typeof id === 'string' ? $(id) : id, q = e.getBoundingClientRect(); if (q.top < 0 || q.bottom > innerHeight + 1) { e.scrollIntoView({ block: 'center' }); await wait(400); } const r = e.getBoundingClientRect(); say(`TAP ${Math.round((r.left + r.width / 2) * devicePixelRatio)} ${Math.round((r.top + r.height / 2) * devicePixelRatio)}`); };
  const long = APP === 'ios' ? 900000 : 120000; /* системные окна симулятор iPhone рисует процессором, иногда по нескольку минут */
  const said = () => (q_('.msay') || q_('.mbox') || { innerText: '' }).innerText.replace(/\s+/g, ' ');
  try {
    await wait(1800); say(`PAGE ${ph} ${APP} ${VERSION} resume ${MORE.resume || 0} menu ${$('menu').classList.contains('open')} ${innerWidth}x${innerHeight}@${devicePixelRatio} safe ${['--st', '--sr', '--sb', '--sl'].map(css).join(' ')} sound ${JSON.stringify(snd.info())} files [${Object.keys(window.OHDATA || {}).sort().join(' ')}]`);
    if (ph === 1) {
      say(navigator.userAgent); await shot('menu'); const names = Object.keys(PICFILES), bad = [], t0 = Date.now(); let n = 0, q = 0; await Promise.all([1, 2, 3, 4].map(async () => { while (q < names.length) { const k = names[q++], i = new Image(); i.src = PICFILES[k]; try { await i.decode(); if (i.naturalWidth) n++; else bad.push(k); } catch (e) { bad.push(k); } } })); say(`pictures ${n} of ${names.length}, broken [${bad.join(' ')}], ${Math.round((Date.now() - t0) / 1000)} s`);
      startNew(); await shot('chapter'); await step(46); await settle_(); await shot('scene'); say(await fps('scene', 2000)); await toChoice(); await shot('choice'); await shot('choice_later'); say(wide());
      await turn(true); await shot('choice_wide'); say(wide()); openSys(); await shot('sys_wide'); showTab('save'); await shot('save_wide'); closeSys(); await turn(false);
      openSys(); await shot('sys'); for (const k of ['rel', 'gal', 'road', 'set', 'move']) { showTab(k); await shot(k, 2500); say(k + ': ' + wide()); } closeSys(); openMenu(); await wait(4000); await turn(true); await shot('menu_wide'); fresh(); await T.menu(); await T.edges(); await turn(false); await T.menu(); await T.edges(); say(T.done.join('; ')); verdict('edges'); openMenu(); await wait(2000); say('sound by now ' + JSON.stringify(snd.info()));
    } else if (ph === 2) {
      fresh(); await T.go(['layers', 'slots', 'gallery', 'endings', 'road', 'journal', 'settings', 'back', 'zoom', ['move', 6]]); say(T.done.join('; ')); verdict('parts');
    } else if (ph === 3) {
      fresh(); cfg.speed = 0; for (const id of Object.keys(ENDS)) { const b = T.bad; await T.play([id]); say(`ending ${id} ${T.bad === b ? 'ok' : 'BAD'}`); } verdict('endings'); T.done = []; await T.fuzz(20000); say(T.done.join('; ')); verdict('with random taps'); say('page errors: ' + (__err.join('; ') || 'none'));
    } else if (ph === 4) {
      wipe_(); openMenu(); startNew(); await step(130); await settle_(); openSys('save'); q_('.sl[data-k=s4]').click(); closeSys(); cfg.speed = 11; store.set('cfg', cfg); await step(7); await settle_(); await wait(900); say('LEFT at ' + at());
    } else if (ph === 5) {
      say(`KEPT settings ${cfg.speed === 11}, slot 4 ${!!goodSave(store.get('s4', null))}, continue ${!$('mCont').hidden}`); $('mCont').click(); await wait(900); say('CONTINUED at ' + at()); await shot('continued'); openSys('load'); await wait(1500); await shot('slots'); await turn(true); await shot('slots_wide'); await turn(false); closeSys();
    } else if (ph === 6) { /* сидит посреди истории и рассказывает, что с ней делают */
      if (MORE.resume) { await wait(500); say(`RESUMED at ${at()} menu ${$('menu').classList.contains('open')} sound ${snd.info() && snd.info().state}`); await shot('resumed'); say('DONE 6'); return; }
      $('mCont').click(); await wait(700); await step(9); await settle_(); await wait(900); say('WAITING at ' + at()); document.addEventListener('visibilitychange', () => setTimeout(() => say(`page ${document.visibilityState} sound ${snd.info() && snd.info().state} at ${at()}`), 900)); setInterval(() => say(`NOW sys ${sysOpen()} menu ${$('menu').classList.contains('open')} at ${at()} sound ${snd.info() && snd.info().state}`), 1000); return;
    } else if (ph === 7) { /* сидит в главном меню */
      say('WAITING in the menu'); document.addEventListener('visibilitychange', () => setTimeout(() => say(`page ${document.visibilityState} sound ${snd.info() && snd.info().state}`), 900)); setInterval(() => say(`NOW sys ${sysOpen()} menu ${$('menu').classList.contains('open')} at ${at()}`), 1000); return;
    } else if (ph === 8) { /* перенос сохранений настоящими нажатиями: сохранить файл, стереть всё, открыть файл */
      openSys('move'); await wait(600); say('before ' + inside(readMove(packMove()))); await tap($('vFile') ? 'vFile' : 'vShare'); say('ASKED to save'); await until(() => said(), long); say('SAVED ' + said()); await shot('move_saved', 2000);
      const was = at(); wipe_(); openMenu(); openSys('move'); await wait(500); say('erased, continue ' + !$('mCont').hidden); await tap('vOpen'); say('ASKED to open'); await until(() => $('vTake'), long); say('READ ' + said()); await shot('move_read', 2000); if ($('vTake')) { $('vTake').click(); await wait(600); say('TAKEN ' + said()); closeSys(); say('continue ' + !$('mCont').hidden); } say(was);
    } else if (ph === 9) { /* играет настоящими касаниями в середине истории, когда сцена сменилась уже много раз: окно с текстом, ответы, верхние кнопки */
      wipe_(); openMenu(); cfg.speed = 0; startNew(); await step(520); await settle_(); const all = 24, lost = []; let ok = 0, from = S.picks.length;
      for (let i = 0; i < all; i++) {
        await until(() => $('card').classList.contains('open') || op && !busy && !trGo, APP === 'ios' ? 60000 : 30000); /* касание во время перехода только завершает его, поэтому сначала сцена должна смениться, а медленный эмулятор открывает рисунок до десяти секунд */ await wait(500); const place = at(); let e, done;
        if (i % 8 === 7 && !$('card').classList.contains('open')) { e = $('tools').firstElementChild; done = sysOpen; }
        else if ($('card').classList.contains('open')) { e = $('card'); done = () => !$('card').classList.contains('open'); }
        else if (op.k === 'choice') { if (typing) endType(); await wait(900); const b = $('choices').children, p = S.picks.length; e = b[i % b.length]; done = () => S.picks.length > p; }
        else { if (typing) endType(); const w = S.n + ':' + S.i; e = $('dlg'); done = () => S.n + ':' + S.i !== w || $('card').classList.contains('open'); }
        const seen_ = __top(e); await tap(e); /* палец симулятора iPhone на перегруженном компьютере опаздывает на минуты */ if (await until(done, APP === 'ios' ? long / 3 : 12000)) ok++; else lost.push(`${place} ${shown} ${e.id || e.innerText.slice(0, 20)}${seen_ ? '' : ' COVERED'}`); if (sysOpen()) closeSys(); if (lost.length > 2) break;
      }
      await shot('tapped'); say(`answers by hand ${S.picks.length - from}, scenes by now ${zTop}`); say(`REAL TAPS ${ok} of ${all}, lost [${lost.join('; ')}]`);
      if (innerWidth > innerHeight) { say(wide()); openSys(); await shot('sys_lying'); showTab('save'); await shot('save_lying'); closeSys(); openMenu(); await wait(2500); await shot('menu_lying'); fresh(); await T.menu(); await T.edges(); say(T.done.join('; ')); verdict('edges'); }
    }
    say('DONE ' + ph);
  } catch (e) { say('FAILED ' + e.message + ' ' + (e.stack || '').slice(0, 300)); say('DONE ' + ph); }
};
