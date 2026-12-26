/* Проверка веб-версии на настоящем главном экране телефона. Сценарий phone_ios_pwa.sh вставляет этот файл в копию страницы.
   Какой сейчас этап, говорит местный сервер site_server.py, туда же уходит журнал. Строки с ## читает TouchTests.swift */
(() => {
  let q = Promise.resolve(); const say = m => (q = q.then(() => fetch('/__say?' + encodeURIComponent('## ' + m), { cache: 'no-store' }).catch(() => { }))), wait = ms => new Promise(r => setTimeout(r, ms)), err = [];
  addEventListener('error', e => { err.push(e.message || 'no file ' + (e.target.src || e.target.href)); }, true); addEventListener('unhandledrejection', e => err.push('promise ' + (e.reason && e.reason.message || e.reason)));
  const until = async (f, ms) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f()) return true; await wait(200); } return false; };
  const step = async n => { for (let i = 0; i < n; i++) { if ($('card').classList.contains('open')) $('card').click(); else if (trGo) trGo(); else if (op && op.k === 'choice' && !typing && $('choices').children.length) { $('choices').classList.remove('arm'); $('choices').children[0].click(); } else nextLine(); await wait(15); } };
  const at = () => S ? `${S.n}:${S.i} picks ${S.picks.length}` : 'no game', stored = async () => (await (await caches.open('oh-art')).keys()).length;
  /* Дальше сценарий ищет кнопки самого Safari. Живая страница с погодой и сотней кнопок на медленном компьютере мешает ему, поэтому она замирает и прячется */
  const hush = () => { window.requestAnimationFrame = () => 0; document.body.style.display = 'none'; for (let i = setTimeout(() => { }); i > 0; i--) { clearTimeout(i); clearInterval(i); } };
  addEventListener('load', async () => {
    let ph = ''; try { ph = await (await fetch('/__phase', { cache: 'no-store' })).text(); } catch (e) { } if (!ph) return;
    try {
      await wait(1500); const est = navigator.storage && navigator.storage.estimate ? await navigator.storage.estimate() : {};
      say(`PWA ${ph} ${VERSION} by icon ${PWA.own}, ${innerWidth}x${innerHeight}@${devicePixelRatio}, state ${PWA.state}, controlled ${!!navigator.serviceWorker.controller}, line «${$('found').textContent}», quota ${Math.round((est.quota || 0) / 1048576)} MB, ${navigator.userAgent}`); say('SHOT pwa_' + ph); await wait(2500);
      if (ph === 'tab') { say('worker ' + await until(async () => { const r = await navigator.serviceWorker.getRegistration(); return r && r.active; }, 30000)); openSys('inst'); await wait(700); say('SHOT pwa_how'); await wait(2500); closeSys(); }
      else if (ph === 'first') { const t = Date.now(); await until(() => PWA.have.size > 60, 60000); say('going: ' + $('found').textContent); say('SHOT pwa_load'); await until(() => ['done', 'room', 'off'].includes(PWA.state), 500000); say(`download ${PWA.state} after ${Math.round((Date.now() - t) / 1000)} s, stored ${await stored()} of ${Object.keys(PWA.SIZE).length}, line «${$('found').textContent}»`); say('SHOT pwa_done'); await wait(2000); startNew(); await step(70); await wait(1500); say('SHOT pwa_story'); await wait(1500); say('LEFT at ' + at()); }
      else if (ph === 'offline') {
        let dead = false; try { await fetch('manifest.webmanifest?' + Date.now(), { cache: 'no-store', headers: { 'x-oh': '1' } }); } catch (e) { dead = true; } say('no connection: ' + dead); let n = 0; const bad = []; for (const k in PICFILES) { const i = new Image(); i.src = PICFILES[k]; try { await i.decode(); if (i.naturalWidth) n++; else bad.push(k); } catch (e) { bad.push(k); } }
        say(`pictures ${n} of ${Object.keys(PICFILES).length}, broken [${bad.join(' ')}]`); $('mCont').click(); await wait(900); say('CONTINUED at ' + at()); await step(90); await wait(1500); say(`went on to ${at()}, sound ${JSON.stringify(snd.info())}`); say('SHOT pwa_offline_story'); await wait(2000);
      }
    } catch (e) { say('FAILED ' + e.message + ' ' + (e.stack || '').slice(0, 300)); }
    say('errors: ' + (err.join('; ') || 'none')); if (ph === 'tab') hush(); say('DONE ' + ph);
  });
})();
