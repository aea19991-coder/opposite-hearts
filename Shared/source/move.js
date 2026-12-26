/* ---------- Перенос сохранений между устройствами ----------
   Всё прохождение одним текстом: OHS1, данные и контрольная сумма. Он лежит в файле, его же можно скопировать кодом. Вместо целых сохранений туда попадают только сделанные ответы,
   а при загрузке игра сама проходит по ним историю. Поэтому файл маленький, подходит к любой платформе, и посторонний текст из него в игру не попадает */
const inStory = n => Object.prototype.hasOwnProperty.call(STORY, n);
const sum32 = t => { let c = -1; for (let i = 0; i < t.length; i++) { c ^= t.charCodeAt(i); for (let k = 0; k < 8; k++) c = c >>> 1 ^ (c & 1 ? 0xEDB88320 : 0); } return ((c ^ -1) >>> 0).toString(16).padStart(8, '0'); };
/* Прочитанные строки: узел и отрезки «0-14 16» */
const spans = l => { const o = {}; l.forEach(k => { const [n, i] = k.split(':'); (o[n] = o[n] || []).push(+i); }); for (const n in o) { const r = []; o[n].sort((a, b) => a - b).forEach(i => { const q = r[r.length - 1]; if (q && i <= q[1] + 1) q[1] = i; else r.push([i, i]); }); o[n] = r.map(q => q[0] === q[1] ? '' + q[0] : q.join('-')).join(' '); } return o; };
const unspan = o => Object.keys(o).filter(inStory).flatMap(n => String(o[n]).split(' ').flatMap(r => { const [a, b = a] = r.split('-').map(Number), l = []; for (let i = a; i <= b && i < STORY[n].length; i++) l.push(n + ':' + i); return l; }));
const picOf = s => { const cg = cgAt(s.n, s.i), v = s.view; return cg ? 'cg_' + cg : sceneKey(v.bg || 'raincity', v.cars || []); };
const anyProgress = () => anySave() || gal.size > 0 || store.get('ends', []).length > 0;
function packMove() {
  const slot = {}, endst = {}, road = {}, st = store.get('endst', {}), rd = store.get('road', {});
  SLOTS.forEach(k => { const p = store.get(k, null); if (goodSave(p)) slot[k] = [p.t, p.s.n, p.s.i, p.s.picks.join(' ')]; });
  for (const k in st) endst[k] = [st[k].t, (st[k].p || []).join(' ')]; for (const k in rd) road[k] = [rd[k][0], rd[k][1].join(' ')];
  const b = btoa(JSON.stringify({ ver: 22, app: VERSION, os: APP || 'web', t: Date.now(), cfg, slot, seen: spans([...seen]), gal: [...gal], tried: [...tried], ends: store.get('ends', []), endst, road }));
  return `OPPOSITE HEARTS. Перенос сохранений, ${new Date().toLocaleString('ru-RU')}\nЧтобы продолжить на другом устройстве, откройте там игру, в меню выберите «Перенос сохранений» и нажмите «Открыть файл». Текст ниже менять нельзя.\n\nOHS1:\n${b.replace(/.{1,96}/g, '$&\n')}:${sum32(b)}\n`;
}
/* Прочитать чужой файл: берётся только то, что есть в самой игре. err: чем файл не подошёл */
function readMove(text) {
  const m = String(text).replace(/\s+/g, '').match(/OHS1:([A-Za-z0-9+/=]+):([0-9a-f]{8})/); if (!m) return { err: 'Здесь нет сохранений Opposite Hearts. Нужен файл, который игра сделала сама, целиком.' };
  if (sum32(m[1]) !== m[2]) return { err: 'Файл повреждён: часть текста потерялась по дороге. Сохраните его на том устройстве ещё раз.' };
  try {
    const d = JSON.parse(atob(m[1])); if (d.ver > 22) return { err: 'Файл сделан в более новой версии игры. Сначала обновите игру на этом устройстве.' };
    const num = (v, a, b, z) => typeof v === 'number' && v >= a && v <= b ? v : z, time = v => num(v, 1e12, Date.now() + 864e5, Date.now()), way = t => String(t || '').split(' ').filter(p => inStory(p.split(':')[0]) && optText(p));
    const list = (a, ok) => [...new Set(Array.isArray(a) ? a.filter(k => typeof k === 'string' && /^[\w:]+$/.test(k) && ok(k)) : [])], c = d.cfg || {}, r = { t: time(d.t), os: d.os, slot: {}, road: {}, endst: {}, lost: 0 };
    r.cfg = { speed: [45, 24, 10, 0].includes(c.speed) ? c.speed : cfg.speed, auto: [1.6, 1, .6].includes(c.auto) ? c.auto : cfg.auto, music: num(c.music, 0, 1, cfg.music), sfx: num(c.sfx, 0, 1, cfg.sfx), mute: !!c.mute, anim: c.anim !== false, cam: c.cam !== false };
    SLOTS.forEach(k => { const p = (d.slot || {})[k]; if (!p) return; const l = way(p[3]), s = inStory(p[1]) && replay(l, q => q.n === p[1] && q.i === p[2] && q.picks.length === l.length); if (s) r.slot[k] = { t: time(p[0]), key: picOf(s), s }; else r.lost++; });
    r.gal = list(d.gal, k => hasPic('s_' + k)); r.tried = list(d.tried, k => inStory(k.split(':')[0]) && !!optText(k)); r.seen = unspan(d.seen || {}); r.ends = list(d.ends, k => Object.keys(ENDS).includes(k));
    r.ends.forEach(k => { const e = (d.endst || {})[k] || [], p = way(e[1]); r.endst[k] = p.length ? { t: time(e[0]), p } : { t: time(e[0]) }; });
    Object.keys(d.road || {}).forEach(k => { const [n, i] = k.split(':'); if (inStory(n) && STORY[n][i] && STORY[n][i].k === 'ch') r.road[k] = [time(d.road[k][0]), way(d.road[k][1])]; });
    return r;
  } catch (e) { return { err: 'Файл не читается. Сохраните его на том устройстве ещё раз.' }; }
}
/* Перенести: ячейки из файла встают на свои места, а открытые концовки, иллюстрации и дороги складываются со здешними. Прежнее состояние остаётся, его можно вернуть */
const KEPT = ['cfg', 'seen', 'gal', 'tried', 'ends', 'endst', 'road', ...SLOTS], fillSets = () => [['seen', seen], ['gal', gal], ['tried', tried]].forEach(([k, s]) => { s.clear(); store.get(k, []).forEach(x => s.add(x)); });
function takeMove(d) {
  if (S) openMenu(); const was = {}; KEPT.forEach(k => { const v = store.get(k, null); if (v !== null) was[k] = v; }); store.set('undo', { t: Date.now(), was });
  const add = (k, l) => store.set(k, [...new Set([...store.get(k, []), ...l])]), st = store.get('endst', {}), road = store.get('road', {}); ['seen', 'gal', 'tried', 'ends'].forEach(k => add(k, d[k])); fillSets();
  d.ends.forEach(k => { gal.add(ENDS[k][4]); if (!st[k] || !st[k].p && d.endst[k].p) st[k] = d.endst[k]; }); store.set('gal', [...gal]); store.set('endst', st);
  for (const k in d.road) if (!road[k] || road[k][0] < d.road[k][0]) road[k] = d.road[k]; store.set('road', road); for (const k in d.slot) store.set(k, d.slot[k]); Object.assign(cfg, d.cfg); store.set('cfg', cfg); applyCfg();
}
function undoMove() {
  const u = store.get('undo', null); if (!u) return; if (S) openMenu(); KEPT.forEach(k => { if (k in u.was) store.set(k, u.was[k]); else store.del(k); }); store.del('undo'); fillSets(); Object.assign(cfg, u.was.cfg); applyCfg();
}

/* Раздел меню. mv: что показать под кнопками (сообщение, поле для кода, содержимое файла) */
let mv = {}; const OSN = { win: 'на компьютере', android: 'на Android', ios: 'на iPhone или iPad', web: 'в браузере' };
const moveName = () => { const d = new Date(), z = n => String(n).padStart(2, '0'); return `OppositeHearts_${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}.txt`; };
const canShare = () => { if (APP) return APP !== 'win'; try { return matchMedia('(pointer:coarse)').matches && !!navigator.canShare && navigator.canShare({ files: [new File(['.'], 'a.txt', { type: 'text/plain' })] }); } catch (e) { return false; } };
const inside = d => `Ячеек: ${Object.keys(d.slot).filter(k => k !== 'auto').length}${d.slot.auto ? ' и автосохранение' : ''}. Концовки: ${d.ends.length} из ${NEND}. Иллюстрации: ${ART.filter(a => d.gal.includes(a[0])).length} из ${ART.length}.`;
function moveTab(b) {
  const any = anyProgress(), undo = store.get('undo', null), d = mv.d, share = canShare(), one = APP === 'ios' || !APP && IOS && share;
  b.innerHTML = `<h3>Отсюда на другое устройство</h3><p class="note">${any ? 'Прохождение целиком, одним файлом: ячейки, концовки, иллюстрации, карта дорог и настройки.' : 'Пока переносить нечего: игра на этом устройстве ещё не начата.'}</p>${any ? `<div class="acts">${one ? '' : '<button class="btn main" id="vFile">Сохранить файл</button>'}${share ? `<button class="btn${one ? ' main' : ''}" id="vShare">${one ? 'Сохранить или отправить файл' : 'Отправить файл'}</button>` : ''}<button class="btn" id="vCopy">Скопировать кодом</button></div>` : ''}
  <h3>С другого устройства сюда</h3><p class="note">Перешлите себе файл, который игра сохранила на другом устройстве: почтой, в мессенджере, через облако или по кабелю. Потом откройте его здесь.</p><div class="acts"><button class="btn main" id="vOpen">Открыть файл</button><button class="btn" id="vCode">Вставить код</button></div><input type="file" id="vPick"${IOS ? ' accept=".txt,text/plain"' : ''} hidden>
  ${mv.code ? '<textarea id="vText" rows="4" spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="Код переноса" placeholder="Вставьте сюда скопированный код"></textarea><div class="acts"><button class="btn main" id="vRead">Прочитать</button></div>' : ''}
  ${d ? `<div class="mbox"><b>Файл сделан ${when(d.t)} ${OSN[d.os] || ''}</b><p>${inside(d)}</p>${d.lost ? `<p>Не удалось восстановить ячеек: ${d.lost}.</p>` : ''}<p>Ячейки с теми же номерами заменятся. То, что уже открыто здесь, останется.</p><div class="acts"><button class="btn main" id="vTake">Перенести сюда</button><button class="btn" id="vNo">Не надо</button></div></div>` : ''}
  ${mv.say ? `<p class="msay${mv.bad ? ' bad' : ''}" role="status">${mv.say}</p>` : ''}${undo && !d ? `<div class="acts"><button class="btn" id="vUndo"><span class="ask">Вернуть как было до переноса</span></button><span class="note">Перенос ${when(undo.t)}</span></div>` : ''}`;
  const on = (id, f) => { if ($(id)) $(id).onclick = f; }, again = o => { mv = o || {}; if (tab === 'move' && sysOpen()) { showTab('move'); const e = document.querySelector('.mbox,.msay,#vText'); if (e) e.scrollIntoView({ block: 'nearest' }); } }, home = o => { openMenu(); openSys('move'); again(o); };
  const read = t => { const r = readMove(t); again(r.err ? { say: r.err, bad: 1 } : { d: r }); };
  on('vFile', () => { const n = moveName(), t = packMove(); if (APP) return tell('file', n, t); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], { type: 'text/plain' })); a.download = n; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); again({ say: `Файл ${n} лежит в папке загрузок.` }); });
  on('vShare', () => { const n = moveName(), t = packMove(); if (APP) return tell('share', n, t); navigator.share({ files: [new File([t], n, { type: 'text/plain' })] }).catch(() => { }); });
  on('vCopy', async () => { const t = packMove(); let ok = false; try { await navigator.clipboard.writeText(t); ok = true; } catch (e) { const a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;left:0;top:0;opacity:0'; $('sbody').append(a); a.select(); try { ok = document.execCommand('copy'); } catch (z) { } a.remove(); } again(ok ? { say: 'Код скопирован. На другом устройстве нажмите «Вставить код».' } : { say: 'Скопировать не вышло. Сохраните файл.', bad: 1 }); });
  on('vOpen', () => $('vPick').click()); $('vPick').onchange = async e => { const f = e.target.files[0]; if (!f) return; if (f.size > 4e6) return again({ say: 'Это не файл сохранений: он слишком большой.', bad: 1 }); read(await new Response(f).text()); };
  on('vCode', () => { again({ code: 1 }); $('vText').focus(); }); on('vRead', () => read($('vText').value)); on('vNo', () => again());
  on('vTake', () => { takeMove(d); snd.play('save'); home({ say: `Готово. ${inside(d)}${d.slot.auto ? ' В главном меню нажмите «Продолжить».' : ''}` }); });
  on('vUndo', () => twice($('vUndo'), 'Точно вернуть?', () => { undoMove(); home({ say: 'Всё как до переноса.' }); }));
}
/* Приложение сохранило файл или не смогло */
function moveSaid(ok, name) { if (!sysOpen() || tab !== 'move') return; mv = ok ? { say: `Файл ${name} сохранён.` } : { say: 'Файл не сохранился. Попробуйте другую папку или «Скопировать кодом».', bad: 1 }; showTab('move'); }
