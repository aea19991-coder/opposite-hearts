/* ===== УСТАНОВКА ИЗ БРАУЗЕРА (PWA) =====
   Этот кусок есть только в версии, которая лежит на сайте. Он ставит игру на экран телефона и скачивает её целиком, чтобы дальше она шла без интернета.
   Рисунки складываются в хранилище браузера oh-art. В адресе каждого есть отпечаток содержимого, поэтому после обновления докачивается только изменённое */
const PWA = (() => {
  const SIZE = /*FILES*/{}, ALL = Object.keys(SIZE), TOTAL = ALL.reduce((a, k) => a + SIZE[k], 0), ART_BOX = 'oh-art', root = new URL('./', location.href).href;
  const own = matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches || navigator.standalone === true; /* открыта значком, а не вкладкой */
  const mb = n => Math.round(n / 1048576), have = new Set(); let state = 'wait', offer = null, fresh = false, box = null, tries = 0, timer = 0, left = 0, checked = false;
  const got = () => ALL.reduce((a, k) => a + (have.has(k) ? SIZE[k] : 0), 0), full = () => have.size >= ALL.length;
  /* state: wait ещё не начинали, load качается, net нет связи, room нет места, done всё на месте, off хранилище недоступно */
  const note = () => { foundLine(); if (tab === 'inst' && sysOpen()) paint(); };

  async function look() { if (!window.caches) { state = 'off'; return; } const c = await caches.open(ART_BOX); have.clear(); (await c.keys()).forEach(r => { const k = r.url.replace(root, ''); if (k in SIZE) have.add(k); }); checked = true; if (full()) state = 'done'; }
  /* Пока игра качается, экран не гаснет: заблокированный телефон остановил бы загрузку */
  let lamp = null; const light = async on => { if (!on) { if (lamp) lamp.release().catch(() => { }); lamp = null; return; } if (!navigator.wakeLock || document.hidden) return; try { const l = await navigator.wakeLock.request('screen'); if (state === 'load') lamp = l; else l.release(); } catch (e) { } };
  async function load() {
    if (state === 'load' || state === 'off') return; await look(); if (state === 'done') return note(); state = 'load'; light(true); clearTimeout(timer); note(); if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { });
    const c = await caches.open(ART_BOX), todo = ALL.filter(k => !have.has(k)); let stop = '', last = 0; left = todo.length;
    const one = async () => {
      while (todo.length && !stop) {
        const k = todo.shift(); if (have.has(k) || await c.match(k)) { have.add(k); continue; }
        try { const r = await fetch(k, { priority: 'low', cache: 'no-store', headers: { 'x-oh': '1' } }); if (!r.ok) throw Error('HTTP ' + r.status); const b = await r.blob(); if (b.size !== SIZE[k]) throw Error('size'); await c.put(k, new Response(b, { headers: { 'Content-Type': b.type || r.headers.get('Content-Type') || '' } })); have.add(k); tries = 0; }
        catch (e) { stop = e.name === 'QuotaExceededError' ? 'room' : 'net'; }
        if (performance.now() - last > 400) { last = performance.now(); note(); }
      }
    };
    await Promise.all([one(), one(), one()]); state = stop || (full() ? 'done' : 'net'); light(false); if (state === 'done') store.set('whole', 1); note();
    if (state === 'net') timer = setTimeout(load, Math.min(60000, 3000 * 2 ** tries++)); /* связь пропала: пробуем снова, всё реже */
  }
  addEventListener('online', () => { if (state === 'net') { tries = 0; load(); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden) return; if (state === 'load') light(true); else if (state === 'net') { tries = 0; load(); } });

  /* Строка под главным меню */
  const usual = foundLine; let said = false;
  const line = () => {
    const g = mb(got()), t = mb(TOTAL); if (state === 'load') return `Игра скачивается: ${Math.floor(got() / TOTAL * 100)}% (${g} из ${t} МБ). Играть уже можно`;
    if (state === 'net') return `Нет связи. Осталось докачать ${t - g} МБ, продолжу сам`; if (state === 'room') return `Не хватает места: нужно ещё ${t - g} МБ`; if (state === 'done' && own && said) return 'Игра скачана целиком. Интернет больше не нужен'; return '';
  };
  foundLine = () => { usual(); const l = line(); if (l) $('found').textContent = l; };

  /* Раздел меню */
  const step = (n, t) => `<li><i>${n}</i><span>${t}</span></li>`, ios = IOS && /Safari/.test(navigator.userAgent), other = IOS && /CriOS|FxiOS|EdgiOS|OPiOS|YaBrowser/.test(navigator.userAgent), droid = /Android/.test(navigator.userAgent);
  const SHARE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M8 6.5 12 3l4 3.5M7 10H5v11h14V10h-2"/></svg>';
  function how() {
    if (IOS) return `<h3>На iPhone и iPad</h3><ol class="steps">${step(1, `Нажмите «Поделиться» ${SHARE} ${other ? 'в адресной строке' : 'внизу экрана'}. ${other ? 'Если пункта ниже нет, откройте эту страницу в Safari.' : 'В новых версиях Safari кнопка спрятана за тремя точками.'}`)}${step(2, 'Выберите «На экран „Домой“» и нажмите «Добавить».')}${step(3, `Откройте игру новым значком и подождите, пока она скачается: ${mb(TOTAL)} МБ, лучше по Wi-Fi. Играть можно сразу.`)}</ol><p class="note">После этого интернет не нужен. Сохранения из этой вкладки сами не переедут: перенесите их файлом через раздел «Перенос сохранений».</p>`;
    const b = offer ? '<div class="acts"><button class="btn main" id="iGo">Установить</button></div>' : '';
    if (droid) return `<h3>На Android</h3>${b || `<ol class="steps">${step(1, 'Откройте меню браузера: три точки в углу.')}${step(2, 'Выберите «Добавить на главный экран», потом «Установить».')}${step(3, `Откройте игру новым значком и подождите, пока она скачается: ${mb(TOTAL)} МБ, лучше по Wi-Fi.`)}</ol>`}<p class="note">Для Android есть и отдельное приложение, файл OppositeHearts.apk. Внутри него игра сразу целиком.</p>`;
    return `<h3>На компьютере</h3>${b || '<p class="note">В Chrome и Edge значок установки стоит в правом конце адресной строки.</p>'}<p class="note">Для Windows есть отдельная программа с установщиком, OppositeHearts_Setup.exe.</p>`;
  }
  function paint() {
    const b = box; if (!b || !b.isConnected) return; const g = mb(got()), t = mb(TOTAL), pct = got() / TOTAL * 100;
    const word = { wait: checked && have.size ? `Скачано ${g} из ${t} МБ.` : `Игра занимает ${t} МБ. Пока она не скачана, рисунки приходят по ходу истории.`, load: `Скачивается: ${g} из ${t} МБ. Не закрывайте игру, пока не дойдёт до конца. Если закроете, она продолжит с того же места.`, net: `Нет связи. Скачано ${g} из ${t} МБ, остальное докачается само, когда появится интернет.`, room: `На устройстве не хватает места: нужно ещё ${t - g} МБ. Освободите его и нажмите «Продолжить».`, done: 'Игра скачана целиком. Интернет ей больше не нужен.', off: 'Этот браузер не даёт сохранить игру на устройстве: так бывает в приватном окне.' }[state];
    const btn = state === 'wait' && !(IOS && !own) ? 'Скачать всё' : state === 'net' || state === 'room' ? 'Продолжить' : '';
    b.innerHTML = `${own ? '' : how()}${IOS && !own ? '' : `<h3>Игра без интернета</h3><p class="note" role="status">${word}</p><div class="gauge" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.floor(pct)}"><i style="width:${pct.toFixed(1)}%"></i></div>${btn ? `<div class="acts"><button class="btn main" id="iLoad">${btn}</button></div>` : ''}`}${fresh ? '<h3>Обновление</h3><p class="note">Скачана новая версия игры. Сохранения останутся на месте.</p><div class="acts"><button class="btn main" id="iNew">Перезапустить</button></div>' : ''}<p class="ver">Версия ${VERSION}</p>`;
    const on = (id, f) => { if ($(id)) $(id).onclick = f; }; on('iLoad', () => { tries = 0; state = 'wait'; load(); }); on('iNew', renew); on('iGo', async () => { const o = offer; offer = null; o.prompt(); await o.userChoice.catch(() => { }); paint(); });
  }
  TABS.inst = [own ? 'Файлы игры' : 'Установить', 'インストール']; MORETABS.push('inst'); VIEW.inst = b => { box = b; if (state !== 'load') look().then(paint); paint(); };
  if (!own) { const b = document.createElement('button'); b.id = 'mInst'; b.className = 'btn'; b.textContent = IOS || droid ? 'Установить на телефон' : 'Установить на компьютер'; b.onclick = () => openSys('inst'); $('mfoot').append(b); if (IOS || droid) $('mMove').style.display = 'none'; /* на телефоне прохождение переносят уже в поставленную игру: у вкладки сохранения свои */ }
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); offer = e; if (tab === 'inst') paint(); }); addEventListener('appinstalled', () => { offer = null; const b = $('mInst'); if (b) b.remove(); });

  /* Вторая копия сохранений. Браузер переносит обычное хранилище на диск с задержкой до минуты, и если телефон закроет его внезапно, последние ответы пропали бы.
     Поэтому каждая запись сразу идёт ещё и в базу oh-saves, а при запуске берётся то, что новее */
  const MARK = OWN + 'mark', mine = () => Object.keys(localStorage).filter(k => k.startsWith(OWN)), ask = q => new Promise((ok, no) => { q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });
  const base = new Promise((ok, no) => { const q = indexedDB.open('oh-saves', 1); q.onupgradeneeded = () => q.result.createObjectStore('s'); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); }); base.catch(() => { });
  const keep = list => { const m = Date.now(); try { localStorage.setItem(MARK, m); } catch (e) { } base.then(d => { const o = d.transaction('s', 'readwrite', { durability: 'strict' }).objectStore('s'); list.forEach(([k, t]) => { if (t === null) o.delete(k); else o.put(t, k); }); o.put(m, MARK); }).catch(() => { }); };
  const set0 = store.set, del0 = store.del; store.set = (k, v) => { const r = set0(k, v); keep([[OWN + k, JSON.stringify(v)]]); return r; }; store.del = k => { del0(k); keep([[OWN + k, null]]); };
  (async () => {
    const o = (await base).transaction('s').objectStore('s'), [k, v] = await Promise.all([ask(o.getAllKeys()), ask(o.getAll())]), far = Object.fromEntries(k.map((x, i) => [x, v[i]])), here = +localStorage.getItem(MARK) || 0;
    if (!(far[MARK] > here)) { if (!far[MARK]) keep(mine().filter(x => x !== MARK).map(x => [x, localStorage.getItem(x)])); return; } if (S || sysOpen()) return;
    mine().forEach(x => { if (!(x in far)) localStorage.removeItem(x); }); for (const x in far) localStorage.setItem(x, far[x]); fillSets(); Object.assign(cfg, store.get('cfg', {})); applyCfg(); openMenu();
  })().catch(() => { });
  /* Новая версия ставится в стороне и включается при следующем запуске или по кнопке. Посреди истории игра сама не перезапускается */
  let renewing = false; const renew = async () => { const r = await navigator.serviceWorker.getRegistration(); renewing = true; if (r && r.waiting) r.waiting.postMessage('go'); else location.reload(); };
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (renewing) location.reload(); });
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => {
      const wait = () => { if (r.waiting && navigator.serviceWorker.controller) { fresh = true; note(); } }; wait(); r.addEventListener('updatefound', () => { const w = r.installing; if (w) w.addEventListener('statechange', wait); });
      document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => { }); });
    }).catch(e => { console.warn('service worker', e); });
  }

  /* Кнопка «Назад» на Android: закрывает открытое окно, а из главного меню выходит со второго нажатия */
  if (own && droid) {
    let trap = false, asked = 0; const set = () => { if (!trap) { history.pushState({ oh: 1 }, ''); trap = true; } }; addEventListener('pointerup', set);
    addEventListener('popstate', () => { trap = false; if (goBack()) return set(); if (Date.now() - asked < 2500) return history.back(); asked = Date.now(); tip('Нажмите «Назад» ещё раз, чтобы выйти'); });
  }
  const tip = t => { let d = $('pwatip'); if (!d) { d = document.createElement('div'); d.id = 'pwatip'; d.setAttribute('role', 'status'); document.body.append(d); } d.textContent = t; d.classList.add('on'); clearTimeout(d.t); d.t = setTimeout(() => d.classList.remove('on'), 2300); };

  /* Установленная игра скачивается сама. Во вкладке это начинают кнопкой: 468 МБ без спроса качать нельзя */
  look().then(() => { said = state === 'done' && !store.get('whole', 0) ? (store.set('whole', 1), true) : state !== 'done'; note(); if (own && state !== 'done') setTimeout(load, 1500); }).catch(() => { state = 'off'; note(); });
  return { load, look, get state() { return state; }, have, SIZE, own, paint };
})();
