/* ===== МЕНЮ, ЭКРАНЫ И КОЛЛЕКЦИИ ===== */
const LOCK = '<svg class="lock" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10V7a5 5 0 0 1 10 0v3h1.5a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-13a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1zm2 0h6V7a3 3 0 0 0-6 0z"/></svg>';
/* Галерея: сюжетные иллюстрации по порядку истории и места. Картинка: подпись */
const ART = [['cg_roof', 'Договор с машиной'], ['cg_konbini', 'Лапша на троих'], ['cg_lamp', 'Красная лампа'], ['cg_wheel', 'Проверяю печку'], ['cg_meet', 'За рыбным рынком'], ['cg_drive', 'Серпантин'], ['cg_bench', 'Очень длинная секунда'], ['cg_cd', 'Диски из бардачка'], ['cg_record', '03:12'], ['cg_ryo', 'Под козырьком'],
  ['cg_vest', '«Спроси меня!»'], ['cg_flat', 'Чайник никто не снимает'], ['cg_barn', 'Курица уходит последней'], ['cg_coffee', 'Экраном вниз'], ['cg_well', 'Кружка одна'], ['cg_plow', 'Палки нет, значит, ори'],
  ['cg_cat', 'Кот на стекле'], ['cg_date', 'Свеча зажигания'], ['cg_umbrella', 'Ты инженер, чини'], ['cg_sleep', 'Сорок километров тишины'], ['cg_aoiwheel', 'Она что, уснула?'], ['cg_breakdown', 'Лампа не гаснет'], ['cg_pan', 'Серые крошки'], ['cg_onigiri', 'Половина, которая больше'], ['cg_kiss2', 'Воротнику уже всё равно'], ['cg_prints', 'Отпечатки'], ['cg_xmas', 'Одна клубника на двоих'], ['cg_torch', 'Механик'], ['cg_leone', 'На переднем, с мандарином'], ['cg_wash', 'Пар до крыши'], ['cg_frog', 'Ключ с лягушкой'], ['cg_follow', 'Красные фонари впереди'], ['cg_duel', 'Напротив'], ['cg_curb', 'Гирлянды гаснут'],
  ['cg_pipe', 'Рычаг короткий'], ['cg_kei', 'Метр сорок на двоих'], ['cg_start', 'С девятого раза'], ['cg_seen', 'Сорок. И одна под сиденьем'], ['cg_door', 'Заходи. Дует'], ['cg_push', 'Она не рулится'], ['cg_hood', 'Семьсот девяносто восемь'],
  ['cg_flare', 'Годен до марта'], ['cg_lesson', 'Нас обгоняет утка'], ['cg_karaoke', 'Горло! Берегу!'], ['cg_radio', 'Вторая дверь'], ['cg_cakes', 'Другое право'], ['cg_truckers', 'Кто храпит, ближе к двери'], ['cg_pier', 'Беру карту и еду'],
  ['cg_bubbles', 'Да нет, это моё левее'], ['cg_crib', 'Это не ножка'], ['cg_nozzles', 'Двести двенадцать'], ['cg_white', 'Весь белый'], ['cg_fountains', 'Ботинки мокрые будут'], ['cg_doors', 'Сорок дверей'], ['cg_convoy', 'Правее, инженер'], ['cg_hat', 'Мальчик. Я вижу'],
  ['cg_ditch', 'Она в кредит'], ['cg_diner', 'Омлет в три сорок'], ['cg_sea', 'Чайка идёт пешком'], ['cg_pumpkin', 'Тыква хорошая'], ['cg_fork', 'До полуночи час двадцать'], ['cg_mug', 'Фара у тебя кривая'], ['cg_step', 'Рассказываю двери'], ['cg_porch', 'Письмо с фамилией'],
  ['cg_bad', 'Идеальный звук'], ['cg_neutral', 'Места на одну ладонь'], ['kiss', 'Половина седьмого'], ['dawn_legacy_gc8', 'Белая и синяя'], ['cg_mirror', 'Раз и другой'], ['road_legacy_gc8_dawn', 'Дорога домой'], ['cg_aoiwheel_dawn', 'Чтобы она не отстала'], ['cg_sign', 'Где криво?!'], ['cg_client', 'До самого утра'], ['cg_dealer', 'Без вопросительного знака'], ['cg_deal', 'Ровными рядами'], ['cg_sunrise', 'Первый рассвет'], ['cg_air', 'Технические неполадки'], ['cg_fifth', 'Уже у моста'], ['cg_snow', 'Именинник'], ['cg_paper', 'Запасная шапка'], ['cg_exit', 'Светит чайкам'], ['cg_cold', 'Прогревается']].filter(a => hasPic('s_' + a[0]));
const PLACE = [['raincity_legacy', 'Город под дождём'], ['shop_gc8', 'Мастерская Такуми'], ['konbini_legacy_gc8', 'Круглосуточный магазин'], ['cabin_legacy', 'Салон Legacy'], ['parking_legacy_gc8', 'Парковка за рынком'], ['road_gc8', 'Горная дорога'], ['cabin_gc8', 'Салон GC8'], ['view_gc8', 'Смотровая площадка'], ['raincity', 'Пустая улица'], ['shop_legacy', 'Мастерская утром'], ['cafe', 'Кофейня «Четвёртая передача»'], ['raincity_gdb', 'Тёмно-синяя Impreza'],
  ['office', 'Отдел расчётов'], ['parts', 'Магазин запчастей'], ['home', 'Кухня Эрана'], ['ramen', 'Рамен у вокзала'], ['flat', 'Квартира в Маэбаси'], ['barn_leone', 'Сарай посреди поля'], ['village_legacy', 'Ниси-Юкава'], ['pump', 'Третья станция'],
  ['road_legacy_gc8', 'Перевал'], ['cafe_night', 'Кофейня после закрытия'], ['konbini_legacy', 'Магазин в ливень'], ['cabin_legacy_snow', 'Салон Legacy зимой'], ['road_legacy', 'Перевал, белая машина'], ['parking_silvia_legacy', 'Silvia и Legacy'], ['shop_legacy_snow', 'Мастерская вечером'], ['raincity_gc8', 'GC8 под дождём'], ['garage_gc8', 'Гараж дедушки'], ['house', 'Дом за гаражом'], ['shop_gc8_snow', 'После ремонта'], ['road_gc8_snow', 'GC8 в снегу'], ['event_gc8_gdb', 'Зимний слёт'], ['event_legacy_gc8', 'Слёт закончился'],
  ['shop_leone', 'Жаба на операции'], ['market_leone', 'Рыбный рынок'], ['yard', 'Разборка «Кавада»'], ['road', 'Перевал ночью'], ['event_leone_gc8', 'Вся толпа у Жабы'], ['lake_legacy', 'Стоянка у озера'], ['karaoke', 'Караоке'], ['studio', '88,4 FM'], ['tunnel_legacy', 'Три километра лампочек'], ['michi', 'Придорожная станция'], ['port', 'Порт Хамаиси'], ['village', 'Ниси-Юкава ночью'], ['gas_gdb_legacy', 'Ночная заправка'], ['diner', 'Закусочная за мостом'], ['hotel', 'Бизнес-отель у порта'], ['empty_legacy', 'Пустая дорога'], ['view_legacy_gc8', 'Смотровая под утро'],
  ['home_day', 'Кухня, суббота, утро'], ['shop_leone_snow', 'Жаба, снег у ворот'], ['road_kei', 'Бензонасос'], ['road_kei_plow', 'Пять утра на перевале'], ['pump_night', 'Насосная ночью'], ['raincity_legacy_snow', 'Сочельник, девятнадцать адресов'], ['hosp_legacy', 'Больница'], ['farm_legacy', 'Свет в гараже'], ['shop_legacy_empty', 'Мастерская до обеда'], ['dealer', 'Дилерский центр'], ['shop_legacy_new', 'Новый подъёмник'], ['lake_legacy_night', 'Озеро после заката'], ['road_legacy_snow', 'Перевал в снегу'], ['front', 'Вывеска горит'], ['shop', 'Пустой бокс'], ['port_leone_dawn', 'Пляж, первое января']].filter(a => hasPic('s_' + a[0]));

/* Концовка: вид, название, подпись, по-японски, картинка */
const ENDS = {
  good: ['Хорошая концовка', 'На одном наддуве', 'Два города, между ними трасса. Термос один на двоих.', 'グッドエンド', 'dawn_legacy_gc8'],
  secret: ['Секретная концовка', 'Opposite Hearts', 'Навстречу друг другу, каждый со своей стороны. Мотор так и работает.', 'シークレットエンド', 'road_legacy_gc8_dawn'],
  neutral: ['Нейтральная концовка', 'Свободный ход', 'Лавочка та же. Между вами места на одну ладонь.', 'ノーマルエンド', 'cg_neutral'],
  bad: ['Плохая концовка', 'Красная зона', 'Дверью никто не хлопал. Просто она перестала тебе верить.', 'バッドエンド', 'cg_bad'],
  sign: ['Концовка Такуми', 'Вторая половина вывески', 'Криво. Градуса два. Зато горит вся.', 'タクミ・エンド', 'cg_sign'],
  sunrise: ['Секретная концовка', 'Первый рассвет', 'Шесть машин, сорок девять наклеек, одна тыква.', '初日の出', 'cg_sunrise'],
  client: ['Концовка Такуми', 'Последний клиент', 'Хомут нашёлся. А мастерской больше нет.', '最後のお客さん', 'cg_client'],
  deal: ['Плохая концовка', 'Выгодная сделка', 'Всё сошлось. Проверено дважды.', 'お得な取引', 'cg_deal'],
  air: ['Концовка Юи', 'Ночной эфир', 'Технические неполадки продолжались восемь секунд.', 'ユイ・エンド', 'cg_air'],
  fifth: ['Концовка Юи', 'Пятая передача', 'Триста километров на механике. Пятую она воткнула сама.', '五速', 'cg_fifth'],
  snow: ['Концовка Эрана', 'Снежная сторона', 'В феврале двухтысячного тоже кто-то не спал.', 'エラン・エンド', 'cg_snow'],
  paper: ['Концовка Эрана', 'Задним числом', 'Июль, восемнадцать метров, две подписи.', '日付', 'cg_paper'],
  exit: ['Концовка отъезда', 'Последний съезд', 'Сорок километров ни одного разворота.', '最後の出口', 'cg_exit'],
  cold: ['Концовка примирения', 'Холодный пуск', 'Не с первого раза. И не со второго.', 'コールドスタート', 'cg_cold']
};
const NEND = Object.keys(ENDS).length;
/* Если концовка открыта ещё в прежней версии, её можно пересмотреть по готовому прохождению: номера ответов по порядку */
const PATH = { good: '/*GOOD*/', neutral: '/*NEUTRAL*/', bad: '/*BAD*/', secret: '/*SECRET*/' };
const atEpilogue = (s, o) => o.k === 'ch' && o.arg[0] === 'E';
function endState(id) {
  const e = store.get('endst', {})[id], ok = s => s && s.n === 'end_' + id ? s : null, s = e && e.p && ok(replay(e.p, atEpilogue)); if (s) return s;
  let k = 0; return PATH[id] ? ok(replay([], atEpilogue, () => +PATH[id][k++])) : null;
}
function playEnding(id) { const s = endState(id); if (!s) return; s.re = 1; s.log = []; snd.init(); begin(s); }
const level = v => v < 30 ? 0 : v < 60 ? 1 : v < 80 ? 2 : 3, warm = v => v < 15 ? 0 : v < 35 ? 1 : v < 60 ? 2 : 3;
const LV = ['враждебность', 'настороженность', 'доверие', 'преданность'], HV = ['пока незаметен', 'любопытство', 'симпатия', 'влюблённость'];

/* ---------- Приборы: стрелка вместо чисел ---------- */
function dial(v, c, cap, word) {
  let t = ''; for (let i = 0; i <= 20; i++) { const g = (-225 + i * 13.5) * Math.PI / 180, r = i % 5 ? 69 : 63, p = q => (100 + q * Math.cos(g)).toFixed(1) + ' ' + (100 + q * Math.sin(g)).toFixed(1); t += `M${p(75)}L${p(r)}`; }
  const arc = 'd="M38.1 161.9A87.5 87.5 0 1 1 161.9 161.9"';
  return `<figure class="dial" style="--c:${c};--a:${(-135 + 2.7 * v).toFixed(1)}deg"><svg viewBox="4 4 192 166" aria-hidden="true"><path class="da" ${arc}/><path class="dv" ${arc} pathLength="100" stroke-dasharray="${v} 100"/><path class="dt" d="${t}"/><path class="dn" d="M95.5 108L100 40l4.5 68z"/><circle cx="100" cy="100" r="10"/></svg><figcaption><b>${cap}</b><span>${word}</span></figcaption></figure>`;
}
const dials = (s, c) => dial(s.v[c], COL[c], c === 'a' ? 'Доверие' : NAMES[c], LV[level(s.v[c])]);
const heartDial = s => dial(s.v.h, '#ff86a8', 'Интерес Аой', HV[warm(s.v.h)]);

/* ---------- Системное меню: слева разделы, справа содержимое. На вертикальном экране сначала список разделов, потом сам раздел ---------- */
const TABS = { save: ['Сохранить', 'セーブ'], load: ['Загрузить', 'ロード'], log: ['История', 'バックログ'], jour: ['Журнал событий', '日誌'], rel: ['Отношения', '関係'], road: ['Карта дорог', 'ロードマップ'], gal: ['Галерея', 'ギャラリー'], ends: ['Концовки', 'エンディング'], move: ['Перенос сохранений', 'データ移行'], set: ['Настройки', '設定'] };
const MORETABS = []; /* сюда страница для установки из браузера добавляет свой раздел */
let tab = '', lastFocus = null, viaList = false;
const sysOpen = () => $('sys').classList.contains('open');
function hold() { const h = sysOpen() || $('viewer').classList.contains('open'); fx.hold(h); $('stage').classList.toggle('held', h); }
function openSys(t) {
  if (S && (busy && !trGo || $('card').classList.contains('open'))) return; if (trGo) trGo(); if (S) { setSkip(false); if (!uiOn) showUI(true); } lastFocus = document.activeElement;
  const bg = $('sysbg'); bg.innerHTML = ''; bg.append(thumb(shown || 'menu_night')); $('sys').classList.add('open'); hold();
  const list = [...S ? ['save', 'load', 'log', 'jour', 'rel', 'road', 'gal', 'ends', 'move', 'set'] : ['load', 'road', 'gal', 'ends', 'move', 'set'], ...MORETABS], b = (id, a, k) => `<button data-t="${id}"><span>${a}</span><small aria-hidden="true">${k}</small></button>`;
  $('snav').innerHTML = b('back', S ? 'Вернуться в игру' : 'Назад', S ? 'もどる' : 'もどる') + list.map(k => b(k, TABS[k][0], TABS[k][1])).join('') + (S ? b('menu', 'Главное меню', 'タイトル') : '') + (S && canQuit ? b('quit', 'Выйти из игры', 'おわる') : '');
  $('snav').onclick = e => { const q = e.target.closest('button'); if (!q) return; const k = q.dataset.t; if (k === 'back') closeSys(); else if (k === 'menu') openMenu(); else if (k === 'quit') tell('quit'); else showTab(k); };
  mv = {}; viaList = !t; showTab(t || (portrait() ? '' : 'save'));
}
function closeSys() { if (!sysOpen()) return; $('sys').classList.remove('open'); $('sbox').innerHTML = ''; $('sysbg').innerHTML = ''; hold(); if (lastFocus && lastFocus.blur) lastFocus.blur(); const a = document.activeElement; if (a && a.blur) a.blur(); }
function showTab(k) {
  if (!S && ['save', 'log', 'jour', 'rel'].includes(k)) k = 'load'; tab = k; $('sys').dataset.view = k ? 'tab' : 'nav';
  $('snav').querySelectorAll('button').forEach(b => { const on = b.dataset.t === k; b.classList.toggle('on', on); if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  if (!k) { $('sbox').innerHTML = ''; return; }
  $('sbox').innerHTML = `<header><button class="sback" id="sBack" aria-label="К списку разделов">‹</button><h2>${TABS[k][0]}</h2><small aria-hidden="true">${TABS[k][1]}</small><button class="sx" id="sX" aria-label="Закрыть">✕</button></header><div class="sbody t-${k}" id="sbody"></div>`;
  $('sX').onclick = () => closeSys(); $('sBack').onclick = () => showTab(''); VIEW[k]($('sbody'));
}
const canQuit = APP === 'win' || APP === 'android'; /* приложения iOS сами не закрываются, так там принято */
const fillThumbs = root => root.querySelectorAll('[data-th]').forEach(e => { if (!e.firstChild) e.append(thumb(e.dataset.th)); });

/* ---------- Сохранения ---------- */
const SLOTS = ['auto', 's1', 's2', 's3', 's4', 's5', 's6', 's7', 's8', 's9'];
const goodSave = p => p && p.s && STORY[p.s.n] && STORY[p.s.n][p.s.i], anySave = () => SLOTS.some(k => goodSave(store.get(k, null)));
const when = t => new Date(t).toLocaleString('ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
/* Вторая попытка подтверждает: первый щелчок меняет надпись */
function twice(b, ask, go) { if (b.dataset.ok) return go(); const e = b.querySelector('.ask') || b, was = e.textContent; b.dataset.ok = 1; e.textContent = ask; b.classList.add('sure'); setTimeout(() => { if (!b.isConnected) return; delete b.dataset.ok; e.textContent = was; b.classList.remove('sure'); }, 3000); }
function slots(box, saving) {
  const off = saving && S && S.re, list = SLOTS.filter(k => !saving || k !== 'auto');
  box.innerHTML = (off ? '<p class="note">Пока идёт повтор финала, сохраняться нельзя. Основное прохождение не тронуто.</p>' : saving ? '<p class="note">Игра и сама запоминает место после каждой реплики. Здесь можно оставить закладку перед важным ответом.</p>' : '') + '<div class="slots">' + list.map(k => {
    const p = store.get(k, null), ok = goodSave(p), name = k === 'auto' ? 'Авто' : 'Ячейка ' + k[1], ch = ok && p.s.view.ch ? chapName(p.s.view.ch) : [], l = ok && p.s.log.length ? p.s.log[p.s.log.length - 1] : null;
    return `<div class="slot${ok ? '' : ' empty'}"><button class="sl" data-k="${k}" ${off || !ok && !saving ? 'disabled' : ''}><span class="pict" ${ok ? `data-th="${p.key}"` : ''}></span><span class="inf"><b class="ask">${ok ? (ch[0] || '') + (ch[1] ? '. ' + ch[1] : '') : 'Пусто'}</b><small>${name}${ok ? ', ' + when(p.t) : ''}</small><em>${l ? l[1] : ''}</em></span></button>${ok && k !== 'auto' ? `<button class="del" data-d="${k}" aria-label="Удалить сохранение"><span class="ask">✕</span></button>` : ''}</div>`;
  }).join('') + '</div><button class="ulink" data-go="move">Перенос сохранений между устройствами</button>'; fillThumbs(box);
  box.onclick = e => {
    if (e.target.closest('[data-go]')) return showTab('move');
    const d = e.target.closest('.del'), b = e.target.closest('.sl'); if (d) return twice(d, 'Удалить?', () => { store.del(d.dataset.d); slots(box, saving); }); if (!b || b.disabled) return; const k = b.dataset.k;
    if (!saving) return load(k); const put = () => { const ok = store.set(k, { t: Date.now(), key: shown, s: S }); slots(box, true); const q = box.querySelector(`[data-k="${k}"]`); q.parentElement.classList.add('fresh'); q.querySelector('small').textContent = ok ? 'Сохранено' : 'Браузер не дал сохранить'; snd.play('save'); };
    if (goodSave(store.get(k, null))) twice(b, 'Перезаписать?', put); else put();
  };
}

/* ---------- Журнал: события, решения и то, как они отозвались ---------- */
const WHAT = { a: ['Аой', 'доверие'], h: ['Аой', 'интерес'], t: ['Такуми', 'доверие'], y: ['Юи', 'доверие'], w: ['Юи', 'интерес'], r: ['Рё', 'доверие'] };
const arrows = d => (d > 0 ? '▲' : '▼').repeat(Math.abs(d) >= 10 ? 2 : 1);
const delta = d => { const l = Object.keys(WHAT).filter(k => d && d[k]); return l.length ? `<p class="d">${l.map(k => `<span class="${d[k] > 0 ? 'up' : 'dn'}">${WHAT[k][0]}, ${WHAT[k][1]} <i>${arrows(d[k])}</i></span>`).join('')}</p>` : ''; };
function journal(s) {
  let h = '', was = ''; s.jr.forEach(([k, , t, o, d]) => {
    if (k === 'ch') { const [a, b] = chapName(t), time = t.split('|')[2]; h += a + b === was ? `<h3 class="more">${time}</h3>` : `<h3><b>${a}</b> ${b}${time === 'Эпилог' ? '' : `<small>${time}</small>`}</h3>`; was = a + b; }
    else if (k === 'ev') h += `<p class="ev">${t}</p>`; else h += `<div class="dec">${t ? `<p class="q">${t}</p>` : ''}<p class="a">${o}</p>${delta(d)}</div>`;
  }); return `<div class="jour">${h}</div>`;
}

/* ---------- Галерея ---------- */
let gTab = 0, gPage = 0; const PER = 12;
function gallery(box) {
  const L = gTab ? PLACE : ART, open = l => l.filter(a => gal.has(a[0])).length, pages = Math.ceil(L.length / PER); gPage = Math.min(gPage, pages - 1);
  box.innerHTML = `<div class="gbar"><div class="seg" role="group"><button data-g="0" class="${gTab ? '' : 'on'}">Сюжет <small>${open(ART)} из ${ART.length}</small></button><button data-g="1" class="${gTab ? 'on' : ''}">Места <small>${open(PLACE)} из ${PLACE.length}</small></button></div><div class="seg pages" role="group" aria-label="Страницы">${Array.from({ length: pages }, (_, i) => `<button data-p="${i}" class="${i === gPage ? 'on' : ''}" aria-label="Страница ${i + 1}">${i + 1}</button>`).join('')}</div></div>
  <div class="grid">${L.slice(gPage * PER, gPage * PER + PER).map((a, i) => { const n = gPage * PER + i, ok = gal.has(a[0]); return ok ? `<button class="tile" data-i="${n}"><span class="pict" data-th="${a[0]}"></span><span class="cap">${a[1]}</span></button>` : `<div class="tile shut" aria-label="Не открыто"><span class="pict">${LOCK}</span><span class="cap">№ ${n + 1}</span></div>`; }).join('')}</div>
  <p class="note">${open(L) === L.length ? 'Собрано всё.' : 'Новые картинки открываются сами, когда история доходит до них. За одно прохождение всё не увидеть.'}</p>`; fillThumbs(box);
  box.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.g) { gTab = +b.dataset.g; gPage = 0; gallery(box); } else if (b.dataset.p) { gPage = +b.dataset.p; gallery(box); } else if (b.dataset.i) openViewer(L, +b.dataset.i); };
}
let vList = [], vI = 0, vX = null;
function openViewer(L, i) { vList = L.filter(a => gal.has(a[0])); vI = Math.max(0, vList.indexOf(L[i])); $('viewer').classList.add('open'); $('viewer').classList.remove('bare'); hold(); drawViewer(); }
function drawViewer() {
  Object.assign(zoom, { z: 1, x: 0, y: 0, base: null }); fingers.clear(); vWay = '';
  const [k, t] = vList[vI], v = $('viewer'), box = document.createElement('div'); box.className = 'vpic'; box.innerHTML = scene(k); const old = v.querySelector('.vpic'); v.prepend(box); fitPics(v); if (old) old.remove();
  $('vCap').textContent = t; $('vNum').textContent = `${vI + 1} / ${vList.length}`; $('vPrev').disabled = $('vNext').disabled = vList.length < 2;
}
function turnViewer(d) { vI = (vI + d + vList.length) % vList.length; drawViewer(); }
function closeViewer() { $('viewer').classList.remove('open'); const p = $('viewer').querySelector('.vpic'); if (p) p.remove(); hold(); }
function viewerKey(e) { if (e.key === 'Escape') { e.preventDefault(); closeViewer(); } else if (e.key === 'ArrowLeft') turnViewer(-1); else if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); turnViewer(1); } }
$('vPrev').onclick = () => turnViewer(-1); $('vNext').onclick = () => turnViewer(1); $('vX').onclick = closeViewer;
/* Просмотр: два пальца, колесо или двойное касание приближают рисунок, приближенный можно двигать. Пока пальцы на экране, рисунок только растягивается, потом перерисовывается в полном качестве */
const zoom = { z: 1, x: 0, y: 0, base: null }, fingers = new Map(); let vTap = 0, vWay = '';
function zoomTo(z, x, y, done) {
  const v = $('viewer'), box = v.querySelector('.vpic'), W = v.clientWidth, H = v.clientHeight; if (!box) return; z = Math.max(1, Math.min(6, z)); x = Math.min(0, Math.max(W - W * z, x)); y = Math.min(0, Math.max(H - H * z, y)); Object.assign(zoom, { z, x, y });
  const b = zoom.base || (zoom.base = { z: 1, x: 0, y: 0 }); if (!done) { box.style.transformOrigin = '0 0'; box.style.transform = `translate(${x - b.x}px,${y - b.y}px) scale(${z / b.z})`; return; }
  box.style.cssText = z === 1 ? '' : `inset:auto;left:${x}px;top:${y}px;width:${W * z}px;height:${H * z}px`; zoom.base = { z, x, y }; fitPics(v);
}
const zoomAt = (k, px, py, done) => { const z = Math.max(1, Math.min(6, zoom.z * k)), q = z / zoom.z; zoomTo(z, px - (px - zoom.x) * q, py - (py - zoom.y) * q, done); };
$('viewer').addEventListener('pointerdown', e => { if (e.target.closest('button')) { vX = null; return; } fingers.set(e.pointerId, [e.clientX, e.clientY]); if (fingers.size === 1) { vX = e.clientX; vWay = ''; } else { vX = null; vWay = 'pinch'; } try { $('viewer').setPointerCapture(e.pointerId); } catch (z) { } });
$('viewer').addEventListener('pointermove', e => {
  const p = fingers.get(e.pointerId); if (!p) return; const q = [e.clientX, e.clientY], other = [...fingers].find(f => f[0] !== e.pointerId);
  if (other) { const o = other[1], was = Math.hypot(p[0] - o[0], p[1] - o[1]), now = Math.hypot(q[0] - o[0], q[1] - o[1]); if (was > 8) { const mx = (p[0] + o[0]) / 2, my = (p[1] + o[1]) / 2, dx = (q[0] - p[0]) / 2, dy = (q[1] - p[1]) / 2; zoomAt(now / was, mx, my); zoomTo(zoom.z, zoom.x + dx, zoom.y + dy); } }
  else if (zoom.z > 1 && (vWay === 'pan' || vWay === '' && Math.hypot(q[0] - p[0], q[1] - p[1]) > 6)) { vWay = 'pan'; zoomTo(zoom.z, zoom.x + q[0] - p[0], zoom.y + q[1] - p[1]); } else return; fingers.set(e.pointerId, q);
});
$('viewer').addEventListener('pointerup', e => {
  if (!fingers.delete(e.pointerId)) return; if (fingers.size) return; if (vWay) { zoomTo(zoom.z, zoom.x, zoom.y, true); vWay = ''; vX = null; return; } if (vX === null) return; const d = e.clientX - vX, t = performance.now(); vX = null;
  if (Math.abs(d) > 50 && zoom.z === 1) return turnViewer(d < 0 ? 1 : -1); if (Math.abs(d) > 12) return; $('viewer').classList.toggle('bare'); if (t - vTap < 320) { vTap = 0; if (zoom.z > 1) zoomTo(1, 0, 0, true); else zoomAt(2.5, e.clientX, e.clientY, true); } else vTap = t;
});
$('viewer').addEventListener('pointercancel', e => { fingers.delete(e.pointerId); if (!fingers.size) { zoomTo(zoom.z, zoom.x, zoom.y, true); vWay = ''; vX = null; } });
$('viewer').addEventListener('wheel', e => { e.preventDefault(); zoomAt(Math.exp(-Math.max(-120, Math.min(120, e.deltaY)) * .003), e.clientX, e.clientY, true); }, { passive: false });
addEventListener('resize', () => { if ($('viewer').classList.contains('open')) zoomTo(1, 0, 0, true); });

/*ROAD*/
/*MOVE*/
/* ---------- Содержимое разделов ---------- */
const FACE = ['angry', 'neutral', 'smile', 'soft'], FACE2 = { t: ['sad', 'neutral', 'smile', 'laugh'], y: ['serious', 'neutral', 'smile', 'laugh'], r: ['cold', 'neutral', 'smile', 'smile'] };
const FOLK = { m: 'Стрижёт полгорода, ездит на серебристой Silvia.', k: 'Учит детей географии. С роторным мотором возит огнетушитель.', u: 'По четвергам уезжает на озеро. Почему тыква, не помнит.', b: 'Твой начальник. Всё неприятное начинает со слов «есть мнение».', o: 'Смотрит за насосами в Ниси-Юкаве. Погоду узнаёт по колену.', n: 'Водит снегоуборщик. Бросает курить, поэтому жуёт кальмара.', d: 'Ведёт ночной эфир на 88,4. Две ночи в неделю.', q: 'Ждёт к ужину каждое воскресенье. Двадцать лет подряд.', p: 'Звонит дочери каждую неделю.' };
/* Что Эран думает о человеке сейчас: берётся первая строка, условие которой уже случилось */
const ABOUT = {
  a: [[f => f.brk_a, 'Не отвечает. Последнее сообщение прочитано.'], [f => f.kissed, 'Целуется, потом ругает твою турбину. Иногда наоборот.'], [f => f.hid || f.letterhide, 'Кое-что ты ей не сказал. Она, похоже, ждёт.'], [f => f.rs, 'До неё сто десять километров и тоннель. Пишет коротко.'], [f => f.satA, 'Забрала из Маэбаси две коробки и ни разу не обернулась.'], [() => 1, 'Синюю GC8 чинит сама. Подколет и не заметит.']],
  t: [[f => f.brk_t, 'Молчит. С ним такого не бывает.'], [f => f.partner, 'Напарник. Половина счетов теперь тоже твоя.'], [f => f.contract, 'По вторникам чинит снегоуборщики за тоннелем. Говорит, что это временно.'], [f => f.debt, 'Должен за аренду. Шутит теперь в два раза чаще.'], [f => f.rt, 'Собирает Жабу. Спит, кажется, прямо под ней.'], [() => 1, 'Лучший друг и механик. Советы бесплатно, работа нет.']],
  y: [[f => f.brk_y, 'Вежливая. Раньше за ней такого не водилось.'], [f => f.station || f.air || f.airwait, 'Днём латте, ночью восемьдесят восемь и четыре.'], [f => f.papa, 'Отец живёт у моря. Она говорит «далеко» и меняет тему.'], [f => f.bday, 'Девятое декабря у тебя теперь тоже обведено в календаре.'], [() => 1, 'Подруга Аой. Всё про всех узнаёт первой.']],
  r: [[f => f.told2 || f.shrug || f.away, 'Ест омлет в четыре утра и слушает, не перебивая.'], [f => f.ryo_ok, 'Сказал вслух, что виноват. Собирался два с половиной года.'], [f => f.doortold || f.ryocall || f.quietdoor, 'Однажды ночью сорок минут простоял у двери мастерской.'], [f => f.satA, 'Ставит чай, когда не знает, что сказать.'], [() => 1, 'Бывший Аой. Что-то недоговаривает.']]
};
const about = c => ABOUT[c].find(x => x[0](S.f))[1];
const VIEW = {
  save: b => slots(b, true), load: b => slots(b, false), gal: gallery, road: roadMap, move: moveTab,
  log(b) { b.innerHTML = `<div class="log">${S.log.map(([w, t]) => w === '>' ? `<p class="pick">${t}</p>` : `<p${w ? '' : ' class="nar"'}>${w ? `<b style="color:${COL[Object.keys(NAMES).find(k => w.startsWith(NAMES[k]))] || ''}">${w}</b>` : ''}${t}</p>`).join('')}</div>`; b.scrollTop = 1e6; },
  jour(b) { b.innerHTML = journal(S); b.scrollTop = 1e6; },
  rel(b) {
    const list = ['a', 't', 'y', 'r'].filter(c => S.met.includes(c));
    b.innerHTML = list.length ? `<div class="rels">${list.map(c => { const l = level(S.v[c]); return `<section class="rel${c === 'a' ? ' main' : ''}" style="--c:${COL[c]}"><div class="face">${sprite(SPR[c], (FACE2[c] || FACE)[l], true)}</div><div class="who"><h3>${NAMES[c]}<small aria-hidden="true">${KANA[c]}</small></h3><p>${about(c)}</p></div><div class="ds">${dial(S.v[c], COL[c], 'Уровень доверия', LV[l])}${c === 'a' ? dial(S.v.h, '#ff86a8', 'Романтический интерес', HV[warm(S.v.h)]) : c === 'y' && S.f.ry ? dial(S.v.w, '#ff86a8', 'Романтический интерес', HV[warm(S.v.w)]) : ''}</div></section>`; }).join('')}</div>` : '<p class="note">Ты пока ни с кем не встретился.</p>';
    const folk = Object.keys(FOLK).filter(c => S.met.includes(c)); if (folk.length) b.innerHTML += `<h3 class="fh">Знакомые</h3><div class="folk">${folk.map(c => `<div style="--c:${COL[c]}">${hasSpr(c) ? `<i>${sprite(SPR[c], 'neutral', true)}</i>` : ''}<p><b>${NAMES[c]}</b>${FOLK[c]}</p></div>`).join('')}</div>`;
  },
  ends(b) {
    const got = store.get('ends', []), st = store.get('endst', {});
    b.innerHTML = `<p class="note">Открыто концовок: ${got.length} из ${NEND}.${got.length ? ' Открытый финал можно посмотреть ещё раз, основное прохождение при этом не изменится.' : ' До какой доедешь, зависит от твоих ответов. И от того, о чём ты промолчал.'}</p><div class="fins">${Object.keys(ENDS).map(k => { const E = ENDS[k], ok = got.includes(k), t = st[k] && st[k].t; return `<article class="fin${ok ? '' : ' shut'}"><span class="pict" ${ok ? `data-th="${E[4]}"` : ''}>${ok ? '' : LOCK}</span><div><small>${ok ? E[0] : 'Не открыта'}</small><h3>${ok ? E[1] : 'Неизвестный финал'}</h3><p>${ok ? E[2] : 'Сюда ты ещё не доезжал.'}</p>${ok ? `<button class="btn" data-e="${k}">Посмотреть снова</button>${t ? `<time>Открыта ${when(t)}</time>` : ''}` : ''}</div></article>`; }).join('')}</div>`; fillThumbs(b);
    b.onclick = e => { const q = e.target.closest('[data-e]'); if (q) playEnding(q.dataset.e); };
  },
  set(b) {
    const seg = (id, val, list) => `<div class="seg" id="${id}" role="group">${list.map(([v, t]) => `<button data-v="${v}" class="${v === val ? 'on' : ''}" aria-pressed="${v === val}">${t}</button>`).join('')}</div>`, sw = (id, on) => `<input type="checkbox" class="sw" id="${id}" ${on ? 'checked' : ''}>`;
    b.innerHTML = `<h3>Чтение</h3><div class="row"><span>Скорость текста</span>${seg('oS', cfg.speed, [[45, 'Медленно'], [24, 'Обычно'], [10, 'Быстро'], [0, 'Сразу']])}</div><div class="row"><span>Паузы в режиме «Авто»</span>${seg('oA', cfg.auto, [[1.6, 'Длинные'], [1, 'Обычные'], [.6, 'Короткие']])}</div>
    <h3>Звук</h3><label class="row"><span>Музыка</span><input type="range" id="oM" min="0" max="1" step=".05" value="${cfg.music}"></label><label class="row"><span>Звуковые эффекты</span><input type="range" id="oF" min="0" max="1" step=".05" value="${cfg.sfx}"></label><label class="row"><span>Выключить весь звук</span>${sw('oX', cfg.mute)}</label>
    <h3>Изображение</h3><label class="row"><span>Погода, свет и плавные переходы</span>${sw('oN', cfg.anim)}</label><label class="row"><span>Движение камеры</span>${sw('oC', cfg.cam)}</label>${canFull() ? `<label class="row"><span>Во весь экран</span>${sw('oW', isFull())}</label>` : ''}
    <h3>Управление</h3><dl class="keys">${TOUCH ? `<dt>Касание</dt><dd>дальше</dd><dt>Долгое нажатие или кнопка «Скрыть»</dt><dd>спрятать окно с текстом</dd>${IOS ? '' : '<dt>Кнопка или жест «Назад»</dt><dd>меню, ещё раз: обратно в игру</dd>'}<dt>Провести пальцем по картинке в галерее</dt><dd>следующая картинка</dd><dt>Два пальца или двойное касание в галерее</dt><dd>приблизить рисунок</dd></dl>` : `<dt>Щелчок, пробел, Enter</dt><dd>дальше</dd><dt>1, 2, 3, 4</dt><dd>выбрать ответ</dd><dt>A</dt><dd>авто</dd><dt>S</dt><dd>пропуск прочитанного</dd><dt>L или колесо вверх</dt><dd>история</dd><dt>J</dt><dd>журнал</dd><dt>R</dt><dd>отношения</dd><dt>M</dt><dd>карта дорог</dd><dt>H, правая кнопка, долгое нажатие</dt><dd>спрятать окно с текстом</dd><dt>Esc</dt><dd>меню</dd><dt>Колесо или двойной щелчок в галерее</dt><dd>приблизить рисунок</dd>${HOST ? '<dt>F11</dt><dd>полный экран</dd>' : ''}</dl>`}<p class="ver">Opposite Hearts, версия ${VERSION}</p>`;
    const up = () => { cfg.music = +$('oM').value; cfg.sfx = +$('oF').value; cfg.mute = $('oX').checked; cfg.anim = $('oN').checked; cfg.cam = $('oC').checked; $('oC').disabled = !cfg.anim; store.set('cfg', cfg); applyCfg(); };
    ['oM', 'oF', 'oX', 'oN', 'oC'].forEach(i => { $(i).oninput = up; }); $('oF').onchange = () => { up(); snd.play('click'); }; $('oC').disabled = !cfg.anim; if ($('oW')) $('oW').onchange = e => setFull(e.target.checked);
    [['oS', 'speed'], ['oA', 'auto']].forEach(([i, k]) => { $(i).onclick = e => { const q = e.target.closest('button'); if (!q) return; cfg[k] = +q.dataset.v; store.set('cfg', cfg); [...$(i).children].forEach(x => { x.classList.toggle('on', x === q); x.setAttribute('aria-pressed', x === q); }); }; });
  }
};

/* ---------- Финал ---------- */
/* Подсказка после концовки не называет условий, только намекает, что бывает иначе */
const HINT = {
  good: 'Есть ещё один финал с Аой, самый редкий. С враньём, даже мелким, туда не доехать.', bad: 'Неловкость Аой прощает легко. С враньём и чужими тайнами хуже.',
  neutral: 'Дружить получилось. А дальше кому-то надо было рискнуть.', secret: 'Самый редкий финал с Аой. Legacy тобой гордится.',
  sign: 'Мастерская работает. А можно ещё всей толпой встретить рассвет, если никого не забыть позвать.', sunrise: 'Шесть машин в одном месте. Собрать их было труднее, чем Жабу.',
  client: 'Такуми просил молчать, и ты молчал. Аой до сих пор обоим это припоминает.', deal: 'По цифрам ты прав. Спросить у Такуми было дешевле.',
  air: 'Весь город всё слышал. А другая дорога с Юи длиннее на триста километров.', fifth: 'До моря вы доехали. А про главное оба промолчали, каждый ждал другого.',
  snow: 'За тоннелем про тебя теперь рассказывают. Имя, правда, путают.', paper: 'Одну дату можно было не ставить. Хотя просили очень вежливо.',
  exit: 'Телефон всё это время был при тебе. Там до сих пор девять непрочитанных.', cold: 'Простили не всё и не сразу. Но дверь открыли.'
};
const MARKS = [[f => f.honest, 'Ты говорил прямо, когда проще было промолчать'], [f => f.bounds, 'Ты не лез туда, куда не звали'], [f => f.helped, 'Ты помог с GC8 и не полез вперёд Аой'], [f => f.kept, 'Ты сдержал слово про лампу'], [f => f.broke, 'Про лампу ты проболтался при всех'], [f => f.lied, 'Ты соврал про Мики'], [f => f.hid, 'Про герметик ты Аой не сказал'],
  [f => f.signed, 'Ты подписал расчёт, не дождавшись замера'], [f => f.stop26, 'Ты вовремя остановил отгрузку насоса'], [f => f.faked, 'Ты подписал расчёт задним числом'], [f => f.memo, 'Ты написал служебную записку, которую никто не хотел читать'], [f => f.turns, 'Сорок домов стали качать воду по очереди'], [f => f.contract, 'Такуми нашёл работу за тоннелем'], [f => f.selffix, 'Провал на четырёх тысячах ты вылечил сам'], [f => f.crib, 'Кроватка для Саэ собрана, один болт лишний'], [f => f.nozzles, 'Двести двенадцать форсунок прочищены вручную'],
  [f => f.kissed, 'В первый раз вы поцеловались в гараже'], [f => f.drove, 'Аой пустила тебя за руль GC8'], [f => f.leohome, 'Жаба вернулась к Аой'], [f => f.aoisold, 'Аой сама продала машину деда'], [f => f.callbuyer, 'Ты перезвонил покупателю за спиной у Такуми'], [f => f.tolddebt, 'Ты рассказал Аой про долг мастерской'], [f => f.keptdebt, 'Про долг ты промолчал, как и просил Такуми'], [f => f.borrowed, 'Вы взяли из конверта Аой «на неделю»'], [f => f.ryoline, 'Такуми продал немецкий ключ, но конверт не тронул'], [f => f.partner, 'Ты согласился на половину мастерской'], [f => f.ryo_ok, 'Рё сказал вслух, что виноват'],
  [f => f.bday, 'Ты не забыл про девятое декабря'], [f => f.truth, 'Юи написала Аой правду'], [f => f.cover, 'Ты помог Юи соврать'], [f => f.station, 'Ты нашёл студию по свету в окне'], [f => f.sea, 'Вы уехали к морю посреди дня'], [f => f.stayedline, 'Ты сорок минут слушал Аой по телефону'], [f => f.race2, 'Ты гонялся с Рё ночью по льду'], [f => f.told2, 'Рё узнал от тебя, как всё было'], [f => f.reply, 'Без десяти три ты ответил на сообщение']];
function finish(id) {
  const E = ENDS[id], re = !!S.re, got = new Set(store.get('ends', [])), first = !got.has(id); setSkip(false); setAuto(false); clearTimeout(trT);
  if (!re) { got.add(id); store.set('ends', [...got]); const st = store.get('endst', {}); if (!st[id]) st[id] = { t: Date.now(), p: S.picks }; else st[id].p = S.picks; store.set('endst', st); store.del('auto'); }
  const f = S.f, hint = HINT[id], marks = MARKS.filter(x => x[0](f)).map(x => x[1]).slice(0, 12);  unlock(E[4]); const box = $('end');
  box.innerHTML = `<div class="ebg">${scene(E[4])}</div><div class="escr" tabindex="-1"><div class="etop"><div class="ettl"><small aria-hidden="true">${E[3]}</small><p>${re ? 'Повтор финала' : first ? 'Новая концовка' : E[0]}</p><h2>${E[1]}</h2><p class="sub">${E[2]}</p><div class="acts">${re ? '<button class="btn main" id="eEnds">К концовкам</button>' : '<button class="btn main" id="eNew">Сыграть заново</button><button class="btn" id="eEnds">Концовки</button>'}<button class="btn" id="eMenu">Главное меню</button></div><button class="more" id="eMore">Итоги истории<i></i></button></div></div>
  <div class="esum" id="esum"><p class="note">${re ? E[0] + '. ' : ''}${hint} Открыто концовок: ${got.size} из ${NEND}.</p><h3>Отношения</h3><div class="ds">${dial(S.v.a, COL.a, 'Доверие Аой', LV[level(S.v.a)])}${heartDial(S)}${S.f.ry ? dial(S.v.w, '#ff86a8', 'Интерес Юи', HV[warm(S.v.w)]) : ''}${['t', 'y', 'r'].map(c => dials(S, c)).join('')}</div>${marks.length ? `<h3>Что запомнилось</h3><ul>${marks.map(x => `<li>${x}</li>`).join('')}</ul>` : ''}<h3>Как это было</h3>${journal(S)}</div></div>`;
  hideText(true); $('veil').classList.remove('on'); box.classList.add('open'); fitPics(box); fx.set('none'); snd.tick(false); snd.ambient('none'); snd.music(/^(bad|deal|exit|paper|client)$/.test(id) ? 'finsad' : 'fin'); $('chars').innerHTML = '';
  if ($('eNew')) $('eNew').onclick = startNew; $('eMenu').onclick = openMenu; $('eEnds').onclick = () => { if (re) openMenu(); openSys('ends'); }; $('eMore').onclick = () => $('esum').scrollIntoView({ behavior: cfg.anim ? 'smooth' : 'auto' });
}

/* ---------- Главное меню ---------- */
function menuPic() { const b = $('menubg'), h = new Date().getHours(); b.innerHTML = `<div class="ml">${scene('menu')}</div><div class="ml night" style="--d:${h >= 19 || h < 6 ? -22 : 0}s">${scene('menu_night')}</div>`; b.classList.toggle('late', h >= 19 || h < 6); fitPics(b); }
function openMenu() {
  stopAll(); S = null; shown = ''; place = ''; closeSys(true); ['end', 'card'].forEach(i => $(i).classList.remove('open')); if ($('viewer').classList.contains('open')) closeViewer();
  document.querySelectorAll('#scene .bg').forEach(b => { b.classList.remove('on'); b.innerHTML = ''; }); $('chars').innerHTML = ''; $('end').innerHTML = ''; fx.set('none'); snd.tick(false); chapLabel();
  $('menu').classList.add('open'); menuPic(); const p = store.get('auto', null), ok = goodSave(p), ch = ok && p.s.view.ch ? chapName(p.s.view.ch) : []; $('mCont').hidden = !ok; $('mCont').querySelector('small').textContent = ok ? ch[0] || 'つづきから' : ''; $('mLoad').disabled = !anySave(); $('mMove').hidden = anyProgress(); $('mExit').hidden = !canQuit; if (APP) tell('play', 0);
  $('mbtn').classList.toggle('fresh', !ok); $('mbtn').classList.toggle('odd', !ok !== canQuit); /* последняя кнопка без пары занимает весь ряд */ delete $('mNew').dataset.ok; $('mNew').classList.remove('sure'); $('mNew').querySelector('span').textContent = 'Новая игра';
  foundLine(); snd.music('menu'); snd.ambient('none'); if (NET) setTimeout(() => { if (!S && $('menu').classList.contains('open')) lookAhead(ok ? p.s : newState()); }, 1200);
}
/* Строка под меню: сколько рисунков уже прочитано, потом сколько найдено */
function foundLine() { const n = store.get('ends', []).length, g = ART.filter(a => gal.has(a[0])).length; $('found').textContent = SOON.size ? `Рисунки загружаются: ${Math.floor((MANY - SOON.size) / MANY * 100)}%. Играть уже можно` : moved ? 'Прогресс из прежней версии перенесён' : n || g ? `Концовки: ${n} из ${NEND}. Иллюстрации: ${g} из ${ART.length}` : 'Одно прохождение занимает 30⁠–⁠45 минут, дорог несколько'; }
function onpic() { if ($('menu').classList.contains('open')) foundLine(); }
$('mNew').onclick = () => { if (goodSave(store.get('auto', null))) twice($('mNew'), 'Начать с начала?', startNew); else startNew(); };
$('mNew').querySelector('span').classList.add('ask');
$('mCont').onclick = () => { snd.init(); load('auto'); }; $('mLoad').onclick = () => openSys('load'); $('mRoad').onclick = () => openSys('road'); $('mGal').onclick = () => openSys('gal'); $('mEnds').onclick = () => openSys('ends'); $('mSet').onclick = () => openSys('set'); $('mMove').onclick = () => openSys('move'); $('mExit').onclick = () => tell('quit');
$('bLog').onclick = () => openSys('log'); $('bJour').onclick = () => openSys('jour'); $('bRel').onclick = () => openSys('rel'); $('bSave').onclick = () => openSys('save'); $('bLoad').onclick = () => openSys('load'); $('bSet').onclick = () => openSys();
document.addEventListener('click', e => { const b = e.target.closest('button,input[type=checkbox]'); if (b && !b.disabled && !b.closest('#choices')) snd.play('click'); }, true);

/* ---------- Первый запуск: перенос из 2.1 (ключи oh21_), 2.0 (oh2_) или 1.0 (oh_). Прежние данные только читаются ---------- */
let moved = false;
/* В 2.2 сцены и ответы те же, что в 2.1: переписаны слова и добавлено двадцать реплик. Здесь записано, с какой строки узла и на сколько всё сдвинулось */
const SHIFT = { start: [[9, 1]], shop2: [[4, 2]], w_thu: [[13, 3]], sat_a_wait: [[2, 1]], breakdown: [[13, 1]], t_yard: [[7, 1], [14, 1]], t_meet: [[11, 1]], y_lesson: [[7, 2]], y_road: [[7, 1]], g_box: [[12, 1]], g_plow: [[16, 3]], g_convoy: [[18, 2]] };
const shiftTo = (n, i) => (SHIFT[n] || []).reduce((a, [k, d]) => i >= k ? a + d : a, i);
/* Сохранение 2.1 открывается на том же месте. История и журнал собираются заново по сделанным ответам, поэтому читаются уже новыми словами */
function from21() {
  const get = k => store.raw('oh21_' + k);
  (get('gal') || []).forEach(k => { if (hasPic('s_' + k)) gal.add(k); }); (get('tried') || []).forEach(k => tried.add(k));
  (get('seen') || []).forEach(k => { const [n, i] = k.split(':'); if (STORY[n]) seen.add(n + ':' + shiftTo(n, +i)); });
  ['ends', 'endst', 'road'].forEach(k => { const v = get(k); if (v) { store.set(k, v); moved = true; } });
  SLOTS.forEach(k => {
    const p = get(k); if (!p || !p.s || !STORY[p.s.n] || !Array.isArray(p.s.picks)) return; const s = p.s, i = shiftTo(s.n, s.i);
    p.s = replay(s.picks, q => q.n === s.n && q.i === i && q.picks.length === s.picks.length) || Object.assign(s, { i }); store.set(k, p); moved = true;
  });
  if (gal.size) moved = true; store.set('gal', [...gal]); store.set('tried', [...tried]); store.set('seen', [...seen]);
}
/* Реплики в 2.0 и 1.0 были другими, там место ищется по сделанным ответам, а не по номеру строки */
const WAS = {}; `/*OLD*/`.split('\n').forEach(l => { const i = l.indexOf('|'); WAS[l.slice(i + 1)] = l.slice(0, i); });
/* Рабочей недели и части вечеров раньше не было. Там подставляются спокойные варианты, которые не уводят с прежней дороги */
const QUIET = { w_mon: 1, w_tue: 2, w_wed: 3, w_thu: 1, sat_a: 2, a_cold: 1 }, quiet = (s, o, open) => open.includes(QUIET[s.n]) ? QUIET[s.n] : open[0];
function oldState(s) {
  if (!s || !Array.isArray(s.picks) || !s.n) return null; const p = s.picks.map(t => WAS[t]); if (p.includes(undefined)) return null;
  const all = q => p.every(x => q.picks.includes(x)), want = s.n === 'ch4' ? 'a_days' : s.n, exact = replay(p, q => q.n === want && all(q), quiet);
  if (exact) return [exact, 'Сохранение из прежней версии. Новые дни между знакомыми сценами прошли спокойно'];
  /* Точного места больше нет: берётся развилка, до которой дошло больше всего прежних ответов */
  let near = null, most = -1; replay(p, (q, o) => { const n = o.k === 'choice' ? p.filter(x => q.picks.includes(x)).length : -1; if (n > most) { most = n; near = JSON.parse(JSON.stringify(q)); } return false; }, quiet); return near ? [near, 'Сохранение из прежней версии. История здесь пошла иначе, поэтому игра продолжится с ближайшей развилки'] : null;
}
/* Начало истории почти не изменилось, поэтому пройденные раньше главы сразу появляются на карте дорог */
function oldRoad(p, m, t) { replay(p, (q, o) => { if (o.k === 'ch' && ['start', 'ch2', 'ch3', 'w_mon'].includes(q.n)) m[q.n + ':' + q.i] = [t, q.picks.slice()]; return q.n === 'w_mon'; }, quiet); }
function importOld() {
  if (store.get('ver', 0)) return; store.set('ver', 22); store.set('cfg', cfg); if (store.raw('oh21_ver')) return from21(); const two =!!store.raw('oh2_ver'), pre = two ? 'oh2_' : 'oh_', road = {}, now = Date.now();
  const ends = (store.raw(pre + 'ends') || []).filter(k => ENDS[k]), was = two && store.raw('oh2_endst') || {}, st = {};
  (two && store.raw('oh2_gal') || []).forEach(k => { if (hasPic('s_' + k)) gal.add(k); }); ends.forEach(k => gal.add(ENDS[k][4]));
  ends.forEach(k => { const e = was[k] || {}, p = (e.p || []).map(t => WAS[t]), r = p.length && !p.includes(undefined) ? replay(p, atEpilogue, quiet) : null; st[k] = { t: e.t || now }; if (r) { p.forEach(x => tried.add(x)); if (r.n === 'end_' + k) st[k].p = r.picks; oldRoad(p, road, e.t || now); } });
  if (ends.length) { store.set('ends', ends); store.set('endst', st); moved = true; }
  (two ? SLOTS : ['auto']).forEach(k => {
    const p = two ? store.raw('oh2_' + k) : { s: store.raw('oh_save'), t: now }, r = p && oldState(p.s); if (!r) return; const s = r[0], cg = cgAt(s.n, s.i), v = s.view;
    p.s.picks.forEach(t => tried.add(WAS[t])); if (s.picks.length > 6) oldRoad(s.picks, road, p.t || now); store.set(k, { t: p.t || now, key: cg ? 'cg_' + cg : sceneKey(v.bg || 'raincity', v.cars || []), s, old: r[1] }); moved = true;
  });
  if (gal.size) moved = true; store.set('gal', [...gal]); store.set('tried', [...tried]); if (Object.keys(road).length) store.set('road', road);
}
try { importOld(); } catch (e) { console.error(e); }
/* ---------- Кнопка «Назад» телефона ----------
   Закрывает то, что открыто сверху. Во время истории открывает меню, а не выходит из игры. false: закрывать нечего, на экране главное меню */
function goBack() {
  const open = i => $(i).classList.contains('open'); if (open('viewer')) { closeViewer(); return true; }
  if (sysOpen()) { if (tab && viaList && portrait()) showTab(''); else closeSys(); return true; }
  if (open('menu')) return false; if (open('end')) { const e = document.querySelector('.escr'); if (e && e.scrollTop > 60) e.scrollTo({ top: 0, behavior: 'smooth' }); else openMenu(); return true; }
  if (!uiOn) showUI(true); else openSys(); return true;
}
/* То, что зовёт само приложение: «Назад»; уход в фон и звонок; вырезы и закругления экрана; файл сохранён */
window.OHBACK = () => goBack() ? 1 : 0;
window.OHPAUSE = v => { asleep = !!v; snd.sleep(); };
window.OHSAFE = (t, r, b, l) => { [['--st', t], ['--sr', r], ['--sb', b], ['--sl', l]].forEach(([k, v]) => ROOT.style.setProperty(k, v + 'px')); };
window.OHFILE = (ok, name) => moveSaid(ok, name);
applyCfg(); openMenu(); setTimeout(warmUp, 300); if (APP) ROOT.classList.add('app', APP);
/* Телефон закрыл игру, пока она была свёрнута: продолжаем с той же реплики, без меню */
if (MORE.resume && goodSave(store.get('auto', null))) load('auto');
/* В приложениях: звук сразу, без первого касания, и сигнал, что заставку можно убрать */
if (APP) {
  let shownOnce = 0; const show = () => { if (shownOnce) return; shownOnce = 1; tell('ready'); setTimeout(snd.init, 30); }, im = document.querySelector('#menubg img,#scene img'), go = () => { requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(show, 60))); setTimeout(show, 1500); };
  if (im) im.decode().catch(() => { }).then(go); else go(); ['dragstart', 'dragover', 'drop'].forEach(n => addEventListener(n, e => e.preventDefault()));
}
/* Только Windows: клавиши браузера отключены, неподвижный курсор прячется */
if (HOST) {
  addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('keydown', e => { if (e.target.tagName === 'TEXTAREA' && /^(F4|F11|Enter)$/.test(e.key) === false) return; if (e.altKey && e.key === 'F4') tell('quit'); else if (e.key === 'F11' || e.altKey && e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); if (!e.repeat) setFull(!isFull()); } else if (/^F\d+$/.test(e.key) || (e.ctrlKey || e.metaKey) && /^[a-zа-я+=0-]$/i.test(e.key) || e.altKey && e.key.startsWith('Arrow')) e.preventDefault(); }, true);
  addEventListener('wheel', e => { if (e.ctrlKey) e.preventDefault(); }, { passive: false });
}
let ct = 0; addEventListener('mousemove', () => { ROOT.classList.remove('idle'); clearTimeout(ct); ct = setTimeout(() => { if (HOST || document.fullscreenElement) ROOT.classList.add('idle'); }, 3000); });
