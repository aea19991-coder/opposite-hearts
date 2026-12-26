/* ===== КАРТИНКИ =====
   Фоны, сюжетные иллюстрации и персонажи нарисованы заранее и лежат выше в этом же файле в полном размере, без повторного сжатия (base64).
   Здесь они по мере надобности превращаются в ссылки, которые понимает браузер. Интернет не нужен.
   Меню стоит в файле первым и открывается сразу. Остальные рисунки идут ниже игры, в порядке сюжета, и дочитываются, пока открыто меню.
   Вывески и надписи лежат отдельным прозрачным слоем (t_…), поэтому сам рисунок остаётся нетронутым. */
const kind = a => a[0] === 0x89 ? 'image/png' : a[0] === 0xFF ? 'image/jpeg' : 'image/webp';
const PIC = {}, BLOB = {}, KEEP = [];
const portrait = () => innerHeight > innerWidth;
const FILES = window.PICFILES || {}; /* в сетевой версии картинки лежат рядом отдельными файлами */
const NET = !!window.PICFILES && !HOST; /* игра открыта по ссылке: рисунки докачиваются по ходу. В приложении для телефона они читаются из него самого, но тоже не мгновенно */
const SOON = new Set((window.PICSOON || '').split(' ').filter(Boolean)), MANY = SOON.size, LATE = {}; /* рисунки, до которых браузер ещё не дочитал */
const hasPic = n => !!(PIC[n] || FILES[n] || SOON.has(n) || document.getElementById('p_' + n));
const unpack = t => { if (Uint8Array.fromBase64) return Uint8Array.fromBase64(t); const b = atob(t), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };
function pic(n) {
  if (PIC[n]) return PIC[n]; if (FILES[n]) return PIC[n] = FILES[n];
  const el = SOON.has(n) ? null : document.getElementById('p_' + n); if (!el) return '';
  const a = unpack(el.textContent.trim()); el.remove(); return PIC[n] = URL.createObjectURL(BLOB[n] = new Blob([a], { type: kind(a) }));
}
/* Ссылка на рисунок или пометка, что он ещё читается. Когда рисунок прочитан, arrived ставит его туда, где его ждут */
const src = (n, at = 'src') => { const u = pic(n); return u || !SOON.has(n) ? `${at}="${u}"` : `data-w="${n}"`; };
function arrived(n) {
  SOON.delete(n); const u = pic(n), l = document.querySelectorAll(`[data-w="${n}"]`);
  l.forEach(i => { i.removeAttribute('data-w'); i.setAttribute(i.tagName.toLowerCase() === 'image' ? 'href' : 'src', u); }); if (l.length) fitPics();
  (LATE[n] || []).forEach(f => f()); delete LATE[n]; onpic(MANY - SOON.size, MANY);
}
/* То, что уже прочитано, но ещё не превращено в ссылки, готовится понемногу, пока открыто меню */
function warmUp() { const el = [...document.querySelectorAll('script[id^="p_"]')].find(e => !SOON.has(e.id.slice(2))); if (el) { pic(el.id.slice(2)); setTimeout(warmUp, 40); } }
/* Ближайшие сцены раскодируются заранее; в памяти держим только несколько последних. far: только скачать, до показа ещё далеко */
function ready(n, far) { const src = pic(n); if (!src || KEEP.some(i => i.src === src || NET && i.getAttribute('src') === src)) return; const im = new Image(); if (far) im.fetchPriority = 'low'; im.src = src; KEEP.push(im); if (KEEP.length > (!NET ? 6 : APP ? 10 : 24)) KEEP.shift(); if (!far && im.decode) im.decode().catch(() => { }); }
/* Докачан ли рисунок сцены вместе с надписями. Вопрос есть только по ссылке: в файле и в программе всё под рукой */
const partsOf = key => { const tall = portrait() && hasPic('s_' + key + '_tall'); return (tall ? ['s_' + key + '_tall'] : ['s_' + key, 't_' + key]).filter(hasPic); };
const here = key => !NET || partsOf(key).every(n => { ready(n); const i = KEEP.find(q => q.getAttribute('src') === pic(n)); return !i || i.complete; });
/* По ссылке кадр и персонаж появляются целиком, когда докачаны, а не полосами сверху вниз */
const CAST = {}; function castReady(id) { if (!id || CAST[id] || !hasPic(id)) return; CAST[id] = [id, ...Object.keys(CH[id].e || {}).map(e => id + '_' + e)].filter(hasPic).map(n => { const im = new Image(); im.fetchPriority = 'low'; im.src = pic(n); return im; }); }
if (NET) {
  const need = p => [...p.querySelectorAll(p.matches('.sp') ? 'img:not(.face),.face.on' : 'img')];
  const late = p => {
    const l = need(p); if (l.every(i => i.complete)) return; p.classList.add('wait');
    const show = () => p.classList.replace('wait', 'came'), got = () => { if (l.every(i => i.complete)) setTimeout(show, 900); }; /* если раскодирование затянется, ждать его не будем */
    l.forEach(i => { i.addEventListener('load', got); i.addEventListener('error', got); }); Promise.all(l.map(i => i.decode().catch(() => { }))).then(show);
  };
  new MutationObserver(m => m.forEach(r => r.addedNodes.forEach(n => { if (n.nodeType === 1) (n.matches('.pic,.sp') ? [n] : n.querySelectorAll('.pic,.sp')).forEach(late); }))).observe(document.documentElement, { childList: true, subtree: true });
}

/* Миниатюры для галереи, сохранений и концовок: рисунок один раз уменьшается в маленький холст, полный в памяти не остаётся.
   Рисуются по три за раз. В сетевой версии для них лежат готовые маленькие картинки (m_…), чтобы не качать полные */
const THUMB = {}, TW = 480, TH_ = 270, LINE = []; let drawing = 0;
const nextThumb = () => { while (drawing < 3 && LINE.length) { drawing++; LINE.shift()().finally(() => { drawing--; nextThumb(); }); } };
function thumb(key) {
  const c = document.createElement('canvas'), n = 's_' + key, top = 't_' + key, mini = FILES['m_' + key]; c.width = TW; c.height = TH_; c.className = 'th';
  const put = (i, m) => { const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; if (m) g.setTransform(-1, 0, 0, 1, TW, 0); g.drawImage(i, 0, 0, TW, TH_); g.setTransform(1, 0, 0, 1, 0, 0); if (i.close) i.close(); };
  if (THUMB[key]) { put(THUMB[key]); return c; } if (!mini && !SOON.has(n) && !pic(n)) return c;
  const load = (u, b) => new Promise((ok, no) => { const plain = () => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = u; }; if (b && window.createImageBitmap) createImageBitmap(b, { resizeWidth: TW, resizeHeight: TH_, resizeQuality: 'high' }).then(ok, plain); else plain(); });
  const draw = async () => {
    try { if (mini) put(await load(mini)); else { put(await load(pic(n), BLOB[n]), sceneInfo(key).mir); if (pic(top)) put(await load(pic(top), BLOB[top])); } } catch (e) { return; }
    const k = document.createElement('canvas'); k.width = TW; k.height = TH_; k.getContext('2d').drawImage(c, 0, 0); THUMB[key] = k;
  };
  const go = () => { LINE.push(draw); nextThumb(); };
  if (!mini && SOON.has(n)) (LATE[n] = LATE[n] || []).push(() => { if (c.isConnected) go(); }); else go(); return c;
}
/* ---------- Персонажи: основа (нейтральное лицо) и заплатки с эмоциями ----------
   head: высота головы на рисунке; size: её доля от высоты сцены; top: где начинается макушка; cx и fx: ось фигуры и ось лица */
const CH = {
  aoi: { head: 662, size: .262, top: .146, cx: 570, fx: 554 },
  tak: { head: 624, size: .258, top: .085, cx: 710, fx: 700 },
  yui: { head: 774, size: .262, top: .172, cx: 616, fx: 604 },
  ryo: { head: 648, size: .262, top: .09, cx: 610, fx: 592 },
  mik: { head: 768, size: .262, top: .141, cx: 690, fx: 696 },
  era: { head: 682, size: .27, top: .1, cx: 540, fx: 528 },
  sak: { head: 697, size: .258, top: .1, cx: 645, fx: 638 },
  oda: { head: 769, size: .262, top: .2, cx: 685, fx: 669 },
  nao: { head: 791, size: .262, top: .14, cx: 691, fx: 671 }
};
`/*MANIFEST*/`.trim().split('\n').forEach(l => { const [c, e, x, y, w, h] = l.trim().split(' '), o = CH[c]; if (!o) return; o.e = o.e || {}; if (e === 'base') { o.w = +w; o.h = +h; } else o.e[e] = [+x, +y, +w, +h]; });
const pc = v => +v.toFixed(3) + '%';
function sprite(id, emo, face) {
  const c = CH[id], E = c.e || {}, H = c.head; emo = faceOf(id, emo);
  if (face) {
    const q = E[emo]; return `<svg viewBox="${c.fx - .45 * H} ${-.04 * H} ${.9 * H} ${1.25 * H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><image ${src(id, 'href')} width="${c.w}" height="${c.h}"/>${q ? `<image ${src(id + '_' + emo, 'href')} x="${q[0]}" y="${q[1]}" width="${q[2]}" height="${q[3]}"/>` : ''}</svg>`;
  }
  const k = c.size / H; /* рамка .ch вдвое выше своей ширины, поэтому по горизонтали множитель 2 */
  return `<div class="sp" style="width:${pc(c.w * k * 200)};left:${pc(50 - c.cx * k * 200)};top:${pc(c.top * 100)};aspect-ratio:${c.w}/${c.h};--hw:${+(c.h / c.w).toFixed(4)}"><img ${src(id)} alt="" decoding="sync">${Object.keys(E).map(n => { const q = E[n]; return `<img class="face${n === emo ? ' on' : ''}" data-e="${n}" ${src(id + '_' + n)} alt="" decoding="sync" style="left:${pc(q[0] / c.w * 100)};top:${pc(q[1] / c.h * 100)};width:${pc(q[2] / c.w * 100)};height:${pc(q[3] / c.h * 100)}">`; }).join('')}</div>`;
}
function setFace(box, emo) { box.querySelectorAll('.face').forEach(f => f.classList.toggle('on', f.dataset.e === emo)); }
/* Если такого выражения лица у персонажа нет, берётся самое близкое */
const NEAR = { sad: ['serious', 'tired'], angry: ['serious', 'puzzled', 'cold'], serious: ['neutral'], soft: ['smile'], laugh: ['smile'], smirk: ['smile'], tired: ['sad'], blush: ['soft', 'smile'], surprised: ['puzzled'], puzzled: ['surprised'], cold: ['serious'], jealous: ['angry'], closed: ['soft'] };
function faceOf(id, emo) { const E = CH[id] && CH[id].e || {}; if (!emo || emo === 'neutral' || E[emo]) return emo || 'neutral'; return (NEAR[emo] || []).find(e => E[e]) || 'neutral'; }

/* ---------- Сцены ----------
   f, y: главное место кадра (0..1), оно остаётся в поле зрения, когда экран уже или ниже картинки
   mir: рисунок показывается зеркально (сам файл не тронут); s: [левый, правый] край того, что нельзя обрезать на вертикальном экране (для сюжетных иллюстраций)
   x: места для одного, двух и трёх персонажей на широком экране, %; lit: яркость персонажей; seat: персонаж сидит в машине; z: увеличение
   fx: своя погода вместо заданной в сценарии (в салоне снег не идёт); air: листья или искрящаяся пыль на рассвете; amb: фон там, где в сценарии тишина
   L: живой свет поверх рисунка, координаты в точках кадра 1344x756 (виды света описаны ниже, в LIGHT) */
const ONE = [[78], [60, 86], [30, 58, 86]], TWO = [[50], [33, 67], [22, 50, 78]], SEAT = [[34], [34, 66], [22, 50, 78]];
const SC = {
  menu: { f: .5, x: TWO, L: 'h 455 534 50 .7; h 605 516 40 .7; h 775 529 40 .7; h 936 539 52 .7; p menuL 13 0; p menuG 13 4' },
  menu_night: { f: .5, x: TWO, L: 'h 455 534 66; h 605 516 50; h 775 529 50; h 936 539 70; h 768 575 34 .7; h 913 586 34 .7; w 402 384 455 58 20; w 60 20 1220 230 14 #dfe9ff; r 464 684 70 110 #ffdca0; r 598 676 60 90 #ffdca0; r 768 684 60 100 #ffdca0; r 929 691 60 100 #ffdca0; p menuL 13 0; p menuG 13 4' },
  menu_night_tall: { L: 'h 165 885 52; h 339 873 42; h 427 880 42; h 601 892 54; h 420 931 30 .7; h 576 945 34 .7; w 330 640 380 110 18; w 30 30 700 420 16 #dfe9ff; r 178 1080 56 140 #ffdca0; r 421 1066 44 100 #ffdca0; r 590 1084 56 140 #ffdca0' },
  raincity: { f: .5, x: TWO, lit: .93, L: 'n 252 57 53 220 #ff4fb0 503 250; n 639 132 163 63 #35d6ff 610 143; n 1018 46 55 183 #ff9a34 575 178; l 418 107 78; l 921 91 78; l 32 186 50; r 418 640 56 210 #ffc27a; r 921 650 56 210 #ffc27a; r 779 560 40 150 #ffe9c4' },
  raincity_legacy: { f: .4, x: ONE, L: 'h 623 480 42; h 703 477 28; p rainL 11 2' },
  raincity_gc8: { f: .4, x: ONE, L: 'h 623 484 42; h 700 479 28; p rainG 11 2' },
  raincity_gdb: { f: .4, x: ONE, L: 'h 621 484 36; h 702 475 26; p rainR 11 2' },
  shop: { f: .42, x: ONE, L: 'n 505 75 336 70 #ff7a2a; l 339 23 120 #eaf4ff .3; l 675 21 120 #eaf4ff .3; k 1011 21 120 #eaf4ff .4' },
  shop_gc8: { L: 'l 559 334 60 #ffcf88; l 170 236 44; r 170 420 36 150 #ffb867' }, shop_gc8_snow: { L: 'l 471 277 62 #ffcf88; l 170 236 44; r 170 420 36 130 #ffb867; p shopG 14 3' },
  shop_legacy: { L: 'l 471 277 62 #ffcf88; p shopL 14 3' }, shop_legacy_snow: { L: 'l 471 277 62 #ffcf88; l 170 236 44; r 170 420 36 130 #ffb867; p shopL 14 3' },
  konbini: { f: .5, x: TWO, z: 1.06, L: 'k 1107 193 130 #f4fbff .5; r 673 650 560 170 #dfefff .35; r 420 660 200 150 #dfefff .3; r 960 660 200 150 #dfefff .3' },
  konbini_legacy: { f: .3, x: [[62], [52, 80], [40, 62, 84]] },
  parking: { f: .52, x: TWO, lit: .93, L: 'N 782 236 1025 221 1025 280 782 289 #2fd2e6; l 179 129 84; l 666 130 84; l 1152 96 84; l 123 232 34; l 504 248 34; w 640 300 150 60 5; r 900 660 170 80 #2fd2e6 .3' },
  parking_legacy_gc8: { L: 'h 602 489 56; h 750 493 56; t 80 471 28; t 1243 477 32; r 600 645 40 110 #ffe0a8; r 752 652 40 110 #ffe0a8; r 1243 682 34 70 #ff4a3c' },
  parking_silvia_legacy: { L: 'h 602 489 56; h 752 498 52; t 80 471 28; t 1248 473 28; r 600 645 40 110 #ffe0a8; r 752 652 40 110 #ffe0a8; r 1243 682 34 70 #ff4a3c' },
  road: { f: .4, x: ONE, lit: .92, cam: 'ride', L: 'w 1009 318 205 74 14' },
  road_gc8: { air: 'leaf', L: 'h 205 450 50; h 388 461 70; h 195 498 38; h 361 513 42; r 155 588 170 40 #ffe2ae .5; r 330 622 190 50 #ffe2ae .5; p roadG 5.5 1' },
  road_gc8_snow: { L: 'h 205 450 50; h 388 461 70; h 195 498 38; h 361 513 42; r 195 652 34 120 #ffe6b8; r 361 662 34 120 #ffe6b8; p roadG 5.5 1' },
  road_legacy: { L: 'h 200 446 42; h 395 455 58; h 193 505 28; h 386 523 28; r 195 652 34 110 #ffe6b8; r 361 662 34 110 #ffe6b8; p roadL 5.5 1' },
  road_legacy_snow: { L: 'h 200 446 42; h 395 455 58; h 193 505 28; h 386 523 28; r 195 642 34 110 #ffe6b8; r 361 652 34 110 #ffe6b8; p roadL 5.5 1' },
  road_legacy_gc8: { L: 'h 204 448 50; h 391 459 70; h 196 498 38; h 362 512 42; h 877 404 22; h 973 404 22; r 195 652 34 120 #ffe6b8; r 361 662 34 120 #ffe6b8; p roadG 5.5 1' },
  road_legacy_gc8_dawn: { air: 'dust', amb: 'birds', L: 'u 934 257 230; H 841 405 26; H 934 405 26; p roadG 7 1' },
  view: { f: .52, x: TWO, lit: .93, amb: 'wind', L: 'l 787 170 96; w 616 300 380 74 18' },
  view_gc8: { f: .42, x: ONE, lit: .92, air: 'leaf', L: 'w 700 340 440 66 14; w 60 20 1220 150 12 #dfe9ff' },
  view_legacy_gc8: { L: 'w 60 16 1220 90 8 #dfe9ff' },
  dawn: { f: .5, x: TWO, air: 'dust', amb: 'birds', L: 'u 748 241 250; w 600 300 360 70 8; p dawnG 12 2; p dawnL 12 5' },
  kiss: { f: .5, y: .38, s: [.27, .72], x: TWO, air: 'dust', amb: 'birds', L: 'u 673 409 230' },
  cafe: { f: .36, x: TWO, amb: 'cafe', L: 'l 627 195 64 #ffd594 .6; l 807 207 64 #ffd594 .6; l 855 230 48 #ffd594 .5; l 1021 195 64 #ffd594 .6; l 1177 212 48 #ffd594 .5; l 1216 182 64 #ffd594 .6; s 948 330 46 90; s 368 446 26 70' },
  cafe_night: { f: .26, x: TWO, lit: .97, amb: 'cafe', L: 'l 343 179 100 #ffc983; c 334 428 40; w 900 258 190 24 9 #ffd9a0; w 1090 252 190 26 9 #ffd9a0; w 512 262 110 44 5 #ffd9a0; w 8 90 420 330 10 #ffffff; s 286 446 24 60; s 382 446 24 60' },
  garage: { f: .42, x: ONE, lit: .97, L: 'l 787 154 120 #ffd08a; f 946 409 58 98; r 975 566 70 80 #ff8a3c' },
  event: { f: .5, x: TWO, lit: .95 },
  event_gc8_gdb: { L: 'v 440 300 -31 330 110 #59f0dc; v 546 220 -20 230 80 #c76bff; v 778 268 24 280 90 #c76bff; v 830 330 32 380 110 #59f0dc; g 68 116 120 116 177 111 232 102 271 93 311 82 354 71 393 57 434 45 477 27 868 27 911 45 950 57 995 71 1034 82 1075 91 1118 102 1161 111 1211 116 1264 118 1321 118; h 420 480 46; h 580 468 34; h 771 466 34; h 941 476 48; s 170 330 40 160; s 320 340 40 160; s 1210 330 40 170; r 415 650 44 120 #ffe0a8; r 770 640 40 110 #ffe0a8; r 955 680 50 100 #ffe0a8' },
  event_legacy_gc8: { L: 'g 189 109 352 73 395 61 993 71 1034 82 1114 100; r 415 660 40 90 #ffe0a8 .4; r 955 690 44 90 #ffe0a8 .4' },
  empty: { f: .4, x: ONE, lit: .95, L: 'k 800 209 40 #ffe0ae; r 800 436 26 230 #ffd9a0' },
  cabin: { seat: 1, x: SEAT },
  cabin_legacy: { f: .34, lit: .86, L: 'l 262 170 24 #ff8fd0; l 478 184 26 #ffd9a0; l 534 177 28 #8fe8ff; l 636 211 32 #ffb060; l 727 207 24 #ffd9a0; l 818 207 30 #ffb060; l 850 200 22 #8fe8ff; l 1234 61 30 #aef0ff; l 1200 530 60 #ffae5c .5; q 12 3' },
  cabin_legacy_snow: { f: .34, lit: .9, L: 'l 1234 61 48; l 1129 157 30; w 640 212 300 20 9; l 1203 530 60 #ffae5c .5; q 9 2' },
  cabin_gc8: { f: .6, x: [[66], [34, 66], [22, 50, 78]], lit: .84, cam: 'ride', L: 'r 190 268 330 60 #ffe9bd .5; l 326 315 40 #ffab5a .6; l 480 332 64 #ffab5a .7; l 373 434 44 #ffab5a .5; w 1082 255 205 68 12; q 5 1' },

  /* Новые места версии 2.1. Восклицательный знак в начале L: свет самого места не берётся, на этом рисунке он другой */
  office: { f: .5, x: TWO, L: 'l 405 286 40 #ffd9a0 .5; l 684 274 36 #ffd9a0 .5; l 769 311 44 #ffd9a0 .5; l 881 288 40 #ffd9a0 .5; l 1010 298 44 #ffd9a0 .5; s 1166 545 26 60; s 1270 400 30 70' },
  parts: { f: .5, x: TWO, L: 'l 1063 276 24 #8fffd0 .7; l 1155 276 30 #ffd9a0; l 1296 265 34 #ffd9a0; h 1174 367 18 .6; h 1203 368 18 .6; s 52 424 34 80; k 210 62 110 #eef8ff .3; r 900 640 260 60 #eaf4ff .35' },
  home: { f: .5, x: TWO, L: 'l 653 124 110 #ffd08a; l 371 289 18 #ffd9a0; l 599 336 22 #ffd08a .8; w 285 275 330 70 7; s 517 372 30 80; s 452 428 22 50' },
  ramen: { f: .5, x: TWO, amb: 'cafe', L: 'l 347 6 100 #ffd08a .7; l 655 75 90 #ffd08a .7; l 876 124 66 #ffd08a .7; l 777 262 46 #ffcf88 .8; s 221 345 80 140; s 335 370 80 130; s 440 355 60 110; h 1174 303 18; h 1194 303 18; l 1228 226 40 #dff0ff; l 905 252 30 #dff0ff; w 845 292 360 34 7 #ffe9c4' },
  flat: { f: .5, x: TWO, L: 'l 325 140 46 #fff2cc .6; s 1203 548 30 90' },
  house: { f: .5, x: TWO, amb: 'birds' },
  barn: { f: .4, x: ONE, amb: 'wind', air: 'dust' }, barn_leone: { L: 'l 250 158 80 #fff4d0 .55; l 168 218 50 #fff4d0 .4' },
  yard: { f: .5, x: TWO, amb: 'wind', L: 'k 597 107 120 #ffd28a' },
  village: { f: .45, x: TWO, amb: 'wind', L: 'l 413 107 110 #ffc983; l 825 194 60 #ffc983; l 762 276 40 #ffc983 .8; l 150 277 34 #ffd9a0; l 182 264 30 #ffd9a0; l 201 163 60 #ffc983 .4; l 1213 238 44 #ffd9a0; l 1239 259 34 #ffd9a0; l 1089 359 100 #ffc983 .45' },
  village_legacy: { x: ONE, L: '!l 150 277 34 #ffd9a0; l 182 264 28 #ffd9a0; l 1213 238 38 #ffd9a0; l 1239 259 28 #ffd9a0; p villL 13 3' },
  market: { f: .42, x: ONE, amb: 'birds', L: 'k 1157 370 70 #eef8ff .35; r 720 480 120 20 #ffffff .3' },
  pump: { f: .5, x: TWO, amb: 'hum', L: 'k 638 129 100 #ffd694; f 1016 512 68 78; s 1000 400 40 120; r 985 700 110 50 #ffb45a .5' },
  tunnel: { f: .4, x: ONE, cam: 'ride' }, tunnel_legacy: { L: 'l 473 114 66 #ffb84d; l 645 223 38 #ffb84d; l 737 279 26 #ffb84d; l 1060 100 66 #ffb84d; l 1028 219 36 #ffb84d; l 1014 277 24 #ffb84d; t 293 492 40; t 475 493 44; t 361 449 24; l 963 420 46 #e9fbff; r 255 690 90 70 #ff4a3c .5; r 459 690 90 70 #ff4a3c .5' },
  lake: { f: .4, x: ONE, amb: 'wind' }, lake_legacy: { L: 'w 800 323 480 120 12 #ffffff; p lakeL 13 3' }, lake_legacy_night: { L: 'h 446 497 62; h 638 481 46; l 206 107 110 #ffd28a; w 800 325 90 120 9 #dfe9ff; w 330 20 960 130 12 #dfe9ff; l 829 90 70 #dfe9ff .5' },
  karaoke: { f: .5, x: TWO, L: 'l 733 104 100 #d9c4ff .7; l 1092 268 180 #9fd0ff .45; w 90 20 1160 360 30 #ffd9ff; w 120 60 1000 330 20 #b9fff0; r 1060 690 170 60 #c98aff .4' },
  studio: { f: .5, x: TWO, L: 'l 323 94 100 #ff5a48 .8; l 716 224 110 #ffd08a .8; l 876 475 16 #8fff9a; l 983 247 16 #ffd9a0; w 905 45 250 110 7 #dfe9ff; s 1089 502 34 90' },
  michi: { f: .5, x: TWO, amb: 'wind', L: 'l 696 34 64 #ffe0a8 .6; l 456 148 46 #ffe0a8 .6; k 720 102 90 #eef6ff .4; l 728 221 36 #ffb867; l 1267 230 36 #ffb867; l 1016 264 30 #ffb867; l 332 357 120 #e9f6ff .35; h 1063 378 18 .5; h 1123 378 18 .5; s 163 383 26 60' },
  port: { f: .5, x: TWO, amb: 'sea', L: 'l 995 274 190 #fff0c8 .4; w 930 345 190 130 14 #fff4d8; l 963 330 14 #fff3c8' },
  port_leone_dawn: { x: ONE, air: 'dust', L: '!u 1038 199 210; w 985 290 90 330 18 #ffe2b0; s 520 285 40 90; s 905 270 36 80; p portLe 12 3' },
  hotel: { f: .5, x: TWO, amb: 'sea', L: 'l 687 10 120 #ffe6b8 .5; l 1079 155 80 #ffe6b8 .5; k 933 374 120 #8fd0ff .5; l 1006 386 46 #ffdca0 .6; w 640 318 200 60 8 #ffc97a' },
  diner: { f: .5, x: TWO, amb: 'cafe', L: 'l 173 172 84 #ffd08a .6; l 129 233 50 #ffd08a .6; l 553 243 46 #ffd08a .6; l 672 221 54 #ffd08a .6; l 859 187 70 #ffd08a .6; k 339 400 100 #ffb347 .5; s 866 398 46 120; l 732 216 24 #ffc98a; l 1250 226 24 #ffc98a; h 1160 386 20 .6; h 1220 380 18 .6' },
  gas: { f: .4, x: ONE }, gas_gdb_legacy: { L: 'k 410 184 76 #eef8ff .6; l 259 247 48 #eef8ff .5; l 606 225 60 #eef8ff .5; l 735 250 50 #eef8ff .5; l 859 274 46 #eef8ff .5; r 640 640 240 70 #dfefff .3; p gasR 13 2' },
  event_leone_gc8: { x: ONE, L: 'g 26 162 65 170 102 187 150 201 191 207 238 211 281 207 323 201 374 207 408 230 446 247 485 259 527 255 558 238 595 269 633 281 672 276 715 293 757 306 800 310 842 299 1072 303 1114 293 1157 276 1194 259 1228 272 1267 281 1307 272 1336 259; v 919 323 -35 270 70 #59d8e8; v 936 323 -16 290 60 #5aa0ff; v 970 323 10 270 60 #ff6ad0; v 990 323 28 320 70 #ffb070; p evG 12 2' },
  /* Сюжетные иллюстрации */
  cg_vest: { f: .5, y: .45, s: [.23, .78], L: 's 58 424 34 90; l 1191 211 24 #ffd9a0; l 1288 238 26 #ffd9a0; h 1221 303 12 .7; k 420 40 110 #eef8ff .3' },
  cg_flat: { f: .53, y: .42, s: [.16, .91], L: 's 1012 440 46 130; s 660 588 30 70; l 325 140 46 #fff2cc .6' },
  cg_barn: { f: .52, y: .5, s: [.29, .76], amb: 'wind', air: 'dust', L: 'l 250 158 80 #fff4d0 .55; l 168 218 50 #fff4d0 .4' },
  cg_roof: { f: .5, y: .5, s: [.28, .72], L: 'N 470 16 846 73 846 145 470 98 #ff7a2a; h 318 500 46; h 539 511 60; l 74 308 90 #ffd28a .6; r 560 690 260 110 #ffcf8c .5; r 74 690 60 110 #ffd28a; p cgRoof 9 2' },
  cg_konbini: { f: .52, y: .5, s: [.36, .68], L: 'h 250 530 54; h 536 520 48; h 870 518 46; h 1096 529 60; k 1213 134 90 #f4fbff .5; l 604 184 50 #fff0cc .6; l 786 198 50 #fff0cc .6; s 616 352 26 80; s 690 368 22 70; s 762 342 24 80; r 690 700 260 90 #e6f3ff .4' },
  cg_lamp: { f: .56, y: .45, s: [.33, .78], fx: 'none', L: 'm 950 421 110; m 1041 466 40; l 1118 118 50 #ffb867; l 1216 159 70 #ffb867 .6' },
  cg_wheel: { f: .5, y: .45, s: [.33, .67], L: 'l 486 59 84; l 1132 155 74 #ffc37a; l 723 248 66 #ffe0a8 .7; l 579 254 50 #ffe0a8 .5; r 1143 690 60 110 #ffb867; r 490 700 60 90 #ffc98a .5; p cgWheel 10 2' },
  cg_meet: { f: .5, y: .5, s: [.26, .74], L: 'l 395 39 90; l 1157 52 90; l 730 123 46; h 400 534 50; h 598 561 64; h 371 379 24; h 448 361 26; h 623 343 24; h 870 341 24; h 975 341 24; s 1006 520 44 130; s 955 300 40 130; p cgMeet 9 3' },
  cg_drive: { f: .46, y: .48, s: [.13, .72], cam: 'ride', air: 'leaf', L: 'h 255 443 64; h 646 475 78; h 245 534 42; h 611 566 46; r 190 710 230 60 #ffe2ae .6; r 560 735 220 50 #ffe2ae .6; w 1070 292 180 74 12; w 900 20 420 110 6 #dfe9ff; p cgDrive 4.5 1' },
  cg_bench: { f: .5, y: .45, s: [.25, .76], air: 'leaf', L: 'l 416 0 120; w 560 340 190 150 14; w 948 330 268 168 22; w 700 14 600 150 9 #dfe9ff' },
  cg_cd: { mir: 1, f: .42, y: .42, s: [.2, .62], L: 'l 1202 88 50; l 1238 91 50; l 602 159 26; l 857 159 26; l 625 200 24 #8fe8ff; l 1018 534 90 #ffbe70 .7; l 1179 579 60 #ffae5c .6; c 625 304 46; q 11 4' },
  cg_record: { f: .56, y: .55, s: [.34, .78], L: 'l 446 89 90; h 271 473 60; h 618 464 46; l 569 487 40 #a9e6ff; l 1023 370 90 #ffd28a .5; l 973 57 90 #ffd28a .5; l 1228 400 110 #dff2ff .4; s 500 420 60 150; r 286 726 70 60 #ffd9a0; r 1027 660 60 110 #ffd9a0 .5; p cgRecord 9 3' },
  cg_cat: { f: .45, y: .38, s: [.24, .66], L: 'l 93 120 30; l 812 168 34; l 629 195 34; l 868 248 30; l 1295 590 70 #ffae5c .6; s 768 556 30 110; q 12 3' },
  cg_ryo: { f: .6, y: .42, s: [.4, .79], L: 'k 696 196 120 #ff5a40; k 1120 75 90 #d9a4ff; l 93 148 50 #dfeeff; l 1100 262 150 #ffe0a0 .4; l 355 102 50 #ffd28a .5; l 502 102 50 #ffd28a .5; r 822 730 120 60 #ffb070 .5; p cgRyo 9 2' },
  cg_date: { f: .5, y: .42, s: [.16, .84], amb: 'cafe', L: 'l 1207 52 100 #ffd08a; l 1305 159 60 #ffc47a .5; c 673 545 60; s 493 590 34 100; s 893 578 34 100; w 900 30 430 380 14 #ffffff' },
  cg_umbrella: { f: .54, y: .42, s: [.27, .81], L: 'l 1068 75 60 #fff0cc; l 818 120 40 #fff0cc; l 339 200 40 #fff0cc; k 172 170 90 #f4fbff .5' },
  cg_sleep: { f: .4, y: .42, s: [.2, .62], L: 'l 752 212 160 #ffb09a .4; l 1290 585 70 #ffae5c .6; w 560 205 150 18 5; q 8 2' },
  cg_aoiwheel: { f: .55, y: .4, s: [.31, .77], fx: 'none', cam: 'ride', L: 'l 350 382 60 #ffab5a .7; q 5 1' },
  cg_breakdown: { f: .5, y: .45, s: [.28, .78], tick: 1, L: 'z 564 502 74; z 120 489 60; z 538 582 34; z 114 552 30; z 1146 405 26; h 1189 311 34; h 1245 311 34; r 1223 560 50 130 #ffe9c4; Z 560 700 90 60; Z 120 700 80 60' },
  cg_pan: { f: .5, y: .5, s: [.24, .75], L: 'l 730 61 140 #ffd694; f 155 409 97 107; r 207 590 90 60 #ff8a3c; l 725 427 60 #fff2cc; l 662 470 50 #fff2cc .6' },
  cg_onigiri: { f: .5, y: .45, s: [.24, .75], L: 'l 730 64 140 #ffd694; f 143 395 107 107; r 179 594 90 60 #ff8a3c; s 664 690 40 130; w 320 90 170 150 5 #dfe9ff' },
  cg_kiss2: { f: .5, y: .36, s: [.27, .73], L: 'f 973 646 202 108; l 1075 640 200 #ff8a3c .4; h 1143 470 34; h 1286 457 34' },
  cg_prints: { f: .6, y: .46, s: [.4, .85], L: 'l 712 79 60; l 811 443 80 #ffab5a .6; l 925 443 80 #ffab5a .6; l 716 170 200 #ffc79a .35; w 40 40 1150 270 16 #ffffff' },
  cg_wash: { f: .5, y: .44, s: [.29, .71], L: 's 286 210 90 210; s 1143 270 80 200; s 902 360 70 170; s 620 420 80 170; l 790 200 200 #ffe0a0 .35; r 714 690 60 110 #ffe0a0; l 1289 221 60 #ffd28a .5; p cgWash 8 3' },
  cg_frog: { f: .52, y: .44, s: [.32, .75], fx: 'snow', L: 'l 330 130 220 #ffe0a0 .35; l 1305 212 70 #ffd28a .5; c 760 440 30; s 330 640 90 160' },
  cg_follow: { f: .5, y: .42, s: [.22, .82], fx: 'none', cam: 'ride', L: 't 413 313 56; t 629 313 60; t 520 257 26; r 402 486 90 40 #ff4a3c .6; r 589 477 90 40 #ff4a3c .6; s 434 420 50 120; l 902 620 150 #ffa24d .5; w 60 60 1200 330 26 #ffffff; q 5 1' },
  cg_duel: { f: .51, y: .42, s: [.33, .69], L: 'g 18 79 64 89 107 102 150 111 193 118 239 118 282 116 327 114 373 107 420 98 925 98 973 107 1021 116 1068 118 1116 118 1161 112 1205 105 1250 96 1295 82 1327 79; h 1116 505 62; v 502 134 160 230 120 #ffd68a; v 612 131 185 230 110 #ffd68a; v 727 131 175 230 110 #ffd68a; v 837 131 200 230 120 #ffd68a; s 359 260 60 200; s 966 270 60 190' },
  cg_curb: { f: .5, y: .56, s: [.33, .67], L: 'g 32 95 205 59 370 52 337 93 316 170 346 170 430 146 446 146 902 143 920 143 991 52 1007 168 1141 59 1312 95; w 60 40 1220 560 18 #ffffff' },
  cg_bad: { f: .5, y: .5, s: [.24, .82], L: 'k 986 155 60 #ffe6b8; t 877 418 34; t 1021 416 34; r 877 590 40 90 #ff4a3c; r 1021 590 40 90 #ff4a3c; s 921 510 60 100' },
  cg_neutral: { f: .5, y: .44, s: [.25, .79], L: 'w 652 343 110 145 9; w 964 361 190 126 16' },
  cg_mirror: { f: .5, y: .35, s: [.19, .72], amb: 'birds', cam: 'ride', L: 'u 800 245 260; H 477 193 30; H 564 193 30; q 6 1' },
  cg_aoiwheel_dawn: { f: .5, y: .4, s: [.28, .75], amb: 'birds', cam: 'ride', L: 'u 473 155 240; l 350 382 50 #ffab5a .5; q 6 1' },
  cg_coffee: { f: .53, y: .42, s: [.26, .82], amb: 'cafe', L: 'l 365 28 80 #ffd08a .7; l 736 83 74 #ffd08a .7; l 939 117 60 #ffd08a .7; s 330 330 70 140; s 642 262 40 100' },
  cg_well: { f: .52, y: .42, s: [.3, .72], amb: 'hum', L: 'k 691 95 90 #ffd694; f 968 428 54 50; s 953 335 36 110; l 591 439 46 #ffe6b0 .8' },
  cg_torch: { f: .51, y: .42, s: [.28, .76], amb: 'hum', L: 'k 691 95 90 #ffd694; f 968 428 54 50; s 977 335 34 100; l 669 441 52 #ffe6b0 .8' },
  cg_xmas: { f: .56, y: .44, s: [.34, .82], L: 'k 472 74 90 #ffe2b0; f 1168 446 86 116; l 1212 505 190 #ff8a3c .3; r 1206 692 90 40 #ff8a3c .6' },
  cg_leone: { f: .58, y: .4, s: [.36, .78], L: 'l 798 122 60 #ffd694 .8; l 208 153 40 #ffb867; l 481 167 34 #ffb867; l 279 208 20 #ffb867; l 31 405 50 #ffe2ae .5' },
  cg_kei: { f: .5, y: .42, s: [.2, .8], L: 'l 667 114 44 #ffd694 .6; l 724 608 34 #ffb867 .8' },
  cg_start: { f: .5, y: .5, s: [.1, .93], L: 'n 501 74 343 72 #ff7a2a; l 335 23 120 #eaf4ff .3; l 672 22 120 #eaf4ff .3; k 1011 22 120 #eaf4ff .4; l 168 234 44; r 170 420 36 130 #ffb867; s 930 520 150 200' },
  cg_push: { f: .5, y: .5, s: [.14, .88], amb: 'birds' },
  cg_flare: { f: .53, y: .42, s: [.3, .8], L: 'k 1013 258 180 #ff6a8a .8; s 1070 200 150 200; r 860 640 420 100 #ff7a96 .4' },
  cg_lesson: { f: .5, y: .42, s: [.02, .73], amb: 'wind', L: 'w 60 203 250 46 12 #ffffff; w 1010 205 330 60 8 #ffffff' },
  cg_radio: { f: .58, y: .45, s: [.28, .95], amb: 'hum', L: 'l 715 47 100 #ff5a48 .8; l 760 357 84 #ffd08a .7; l 741 451 14 #8fff9a' },
  cg_cakes: { f: .5, y: .45, s: [.15, .86], cam: 'ride', L: 'w 0 40 260 220 12 #ffd48a; w 1100 40 240 220 12 #ffd48a' },
  cg_truckers: { f: .5, y: .45, s: [.15, .95], fx: 'none', L: 'l 207 107 44 #ffb867; l 648 158 40 #ffb867; h 160 312 16 .5; h 229 312 16 .5; h 489 307 16 .5; h 555 307 16 .5; k 870 290 90 #eef8ff .3; k 793 38 90 #f4fbff .3' },
  cg_pier: { f: .54, y: .4, s: [.33, .75], amb: 'sea', L: 'l 1051 380 170 #ffe9b0 .5' },
  cg_plow: { f: .5, y: .42, s: [.08, .96], fx: 'none', cam: 'ride', L: 'l 708 38 100 #ffd694 .7' },
  cg_fountains: { f: .5, y: .5, s: [.16, .87], amb: 'wind', L: 'l 794 226 40 #ffc983; l 740 324 30 #ffc983; l 846 328 26 #ffc983; l 345 329 24 #ffc983; l 253 331 20 #ffc983; l 1063 330 90 #ffd48a .6; w 470 500 160 190 9 #eaf4ff' },
  cg_doors: { f: .6, y: .42, s: [.38, .83], L: 'l 1008 150 130 #ffd694 .5; l 682 488 44 #ffe6b0 .8; l 1310 215 60 #ffd694 .5; l 34 221 24 #ffc983; l 121 327 24 #ffc983; l 172 284 22 #ffc983; l 252 328 18 #ffc983; l 310 283 18 #ffc983' },
  cg_convoy: { f: .53, y: .5, s: [.3, .78], L: 'k 782 253 80 #ffa23c; h 727 266 36; h 846 266 36; h 706 375 40; h 891 373 40; h 517 414 36; h 598 416 36; r 712 690 60 130 #ffd68a; r 530 500 50 90 #ffe9c4' },
  cg_ditch: { f: .52, y: .45, s: [.2, .83], amb: 'wind', L: 'h 125 380 46; h 294 380 50; r 130 500 60 80 #ffb45a; r 300 500 60 90 #ffb45a; h 1040 466 64; h 1250 452 38; s 480 232 44 56; s 785 248 44 56' },
  cg_diner: { f: .46, y: .42, s: [.22, .72], amb: 'cafe', fx: 'none', L: 'l 594 50 96 #ffd08a .7; l 1004 122 74 #ffd08a .7; k 901 300 80 #ffb347 .5; h 198 329 22 .5; h 270 326 22 .5; s 540 452 26 80; s 689 472 26 80' },
  cg_sea: { f: .4, y: .45, s: [.15, .87], amb: 'sea', L: 'l 950 225 220 #fff2cc .35; w 620 262 700 230 16 #f4f8ff' },
  cg_pipe: { f: .55, y: .48, s: [.2, .89], L: 'n 505 75 336 70 #ff7a2a; l 336 24 120 #eaf4ff .3; l 673 22 120 #eaf4ff .3; k 1009 22 120 #eaf4ff .4; l 908 125 84 #ffd694 .8; l 167 234 44; l 276 287 26; r 167 415 36 120 #ffb867' },
  cg_seen: { f: .57, y: .48, s: [.29, .94], L: 'n 505 75 336 70 #ff7a2a; l 336 24 120 #eaf4ff .3; l 673 22 120 #eaf4ff .3; k 1009 22 120 #eaf4ff .4; l 167 234 44; l 276 287 26; r 167 415 36 120 #ffb867' },
  cg_door: { f: .62, y: .42, s: [.38, .95], L: 'l 257 13 100 #ffe0a0 .6; l 445 130 110 #ffe0a0 .7; l 515 281 54 #ffe0a0 .8; h 1179 430 40; h 1180 469 22; h 1044 443 26; h 1043 463 16; r 1041 540 44 70 #ffe2ae; r 1181 536 44 70 #ffe2ae; s 715 225 44 50; s 905 222 44 50' },
  cg_hood: { f: .5, y: .5, s: [.23, .8], L: 'g 29 89 83 96 138 98 185 98 238 97 290 92 343 83 395 71 444 55 482 39 525 43 560 59 604 75 644 88 686 98 725 106 761 113 798 118 831 119 862 121 899 121 1001 121 1037 121 1074 122 1112 122 1150 119 1190 114 1231 109 1274 98 1316 88; k 1155 240 110 #ff9a5a .4; h 62 354 22 .6; h 277 345 16 .6; h 1262 344 18 .8; h 1306 345 18 .8; s 480 300 40 60; s 775 262 40 60; s 706 392 20 50' },
  cg_karaoke: { f: .48, y: .45, s: [.19, .77], L: 'k 352 168 170 #a8d8ff .35; l 774 26 140 #ffd9ff .7; w 40 20 1260 380 24 #ffd9ff; w 40 20 1260 380 16 #b9fff0; w 40 20 1260 380 10 #ffe2a0' },
  cg_bubbles: { f: .56, y: .48, s: [.3, .82], amb: 'wind', L: 'w 615 400 80 60 5 #ffffff; s 893 352 44 50' },
  cg_crib: { f: .58, y: .45, s: [.28, .91], L: 'l 742 5 130 #ffe0a0 .6; f 137 497 68 78; s 226 402 34 70; w 170 90 310 200 10 #ffffff' },
  cg_nozzles: { f: .5, y: .48, s: [.24, .81], amb: 'wind', L: 's 540 440 44 40; w 500 505 230 60 5 #ffffff' },
  cg_white: { f: .53, y: .42, s: [.16, .9], fx: 'none', L: 'l 465 325 130 #ffd694 .8; s 918 236 44 56; w 905 105 190 470 14 #ffffff; w 80 30 320 320 16 #ffffff' },
  cg_pumpkin: { f: .6, y: .5, s: [.26, .98], L: 'g 29 89 83 96 138 98 185 98 238 97 290 92 343 83 395 71 444 55 482 39 525 43 560 59 604 75 644 88 686 98 725 106 761 113 798 118 831 119 862 121 899 121 1001 121 1037 121 1074 122 1112 122 1150 119 1190 114 1231 109 1274 98 1316 88; k 1155 240 110 #ff9a5a .4' },
  cg_fork: { f: .6, y: .5, s: [.3, .89], L: 'z 950 500 48; z 1150 493 42; Z 950 660 80 30; Z 1150 655 60 26; w 860 330 370 110 22 #ffd08a; s 632 325 44 50' },
  cg_sign: { f: .5, y: .45, s: [.25, .82], amb: 'birds' },
  cg_client: { f: .42, y: .42, s: [.08, .74], L: 'N 363 99 687 159 687 227 363 177 #ff7a2a; l 965 372 42 #ffc983; l 880 407 18 #ffc983; r 560 650 330 90 #ff9a4c .5' },
  front: { f: .42, y: .42, s: [.08, .74], L: 'N 363 99 687 159 687 227 363 177 #ff7a2a; l 965 372 42 #ffc983; l 880 407 18 #ffc983; r 560 650 330 90 #ff9a4c .5' },
  cg_mug: { f: .48, y: .42, s: [.26, .67], amb: 'wind', L: 'l 470 300 130 #ffcf87 .5; h 982 473 34 .8; h 1107 478 40 .8; h 986 510 20 .6; h 1104 516 22 .6; r 520 690 330 70 #ffcf87 .35; s 545 412 44 60' },
  cg_step: { f: .56, y: .5, s: [.3, .86], amb: 'wind', L: 'u 965 300 120; s 742 484 54 46' },
  cg_porch: { f: .42, y: .55, s: [.2, .58], amb: 'wind', L: 'l 474 195 62 #ffd07a .7; h 283 625 46; h 384 608 24 .7' },
  cg_hat: { f: .5, y: .38, s: [.2, .73], L: 'l 336 171 70 #ffd89a; l 522 195 64 #ffd89a; l 370 390 150 #ffe2b0 .35' },
  hosp: { f: .45, y: .5, x: [[46], [27, 54], [18, 40, 62]], L: 'l 336 171 70 #ffd89a; l 522 195 64 #ffd89a; l 370 390 150 #ffe2b0 .35' },
  farm: { f: .5, x: [[46], [30, 56], [22, 42, 62]], amb: 'wind', L: 'l 383 420 90 #ffcf87 .4; h 982 473 34 .8; h 1107 478 40 .8; h 986 510 20 .6; h 1104 516 22 .6; r 430 690 90 60 #ffcf87 .4' },
  dealer: { f: .55, x: TWO, amb: 'hum', L: 'k 505 90 110 #eef8ff .3; k 660 148 70 #eef8ff .3; k 910 113 70 #eef8ff .3; l 1268 310 90 #dff3ff .4' },
  cg_dealer: { f: .52, y: .42, s: [.28, .78], amb: 'hum', L: 'k 505 90 110 #eef8ff .3; k 660 148 70 #eef8ff .3; k 910 113 70 #eef8ff .3; l 1268 310 90 #dff3ff .4' },
  home_day: { L: '!l 599 336 22 #ffd08a .6; s 517 372 30 80; s 452 428 22 50' },
  pump_night: { L: 'l 1050 551 120 #ff9a4c .45' },
  road_kei: { cam: '' }, road_kei_plow: { cam: '', L: 'h 798 357 44; h 948 357 44; k 858 255 40 #ffb43c; h 806 265 20 .8; h 915 265 20 .8; r 755 560 130 110 #ffcf87 .35; r 960 560 120 110 #ffcf87 .35' },
  shop_legacy_empty: { L: '!l 471 277 62 #ffcf88; p shopL 14 3' }, shop_legacy_new: { L: '!n 505 75 336 70 #ff7a2a; l 339 23 120 #f2f8ff .35; l 675 21 120 #f2f8ff .35; l 1011 21 120 #f2f8ff .35; p shopL 14 3' },
  raincity_legacy_snow: { f: .4, x: ONE, L: '!n 252 57 53 220 #ff4fb0; n 639 132 163 63 #35d6ff; n 1018 46 55 183 #ff9a34; l 418 107 78; l 921 91 78; l 32 186 50; h 623 480 42; h 703 477 28; p rainL 11 2' },
  cg_deal: { f: .55, y: .42, s: [.3, .93], fx: 'none', cam: 'ride', L: 'l 520 175 44 #6dffb8 .8; l 712 250 26 #6dffb8 .8; l 611 267 20 #6dffb8 .8; l 816 156 44 #ffd9a0; l 586 227 26 #ffd9a0; r 650 345 120 24 #6dffb8 .4; q 9 2' },
  cg_sunrise: { f: .55, y: .45, s: [.3, .84], amb: 'sea', L: 'u 978 237 240; r 978 330 60 170 #ff8a5a .6' },
  cg_air: { f: .57, y: .42, s: [.33, .82], amb: 'hum', L: 'l 327 334 80 #ffd08a .7; l 872 69 90 #ff5a48 .8; l 175 470 14 #8fff9a; s 784 532 26 80; w 410 95 200 95 6 #dfe9ff' },
  cg_fifth: { f: .5, y: .45, s: [.08, .95], amb: 'birds' },
  cg_snow: { f: .5, y: .5, s: [.15, .88], fx: 'none', amb: 'birds', L: 's 590 400 70 120' },
  cg_paper: { f: .55, y: .42, s: [.15, .78], amb: 'birds' },
  cg_exit: { f: .5, y: .55, s: [.1, .85], amb: 'sea', L: 't 160 465 26 .8; t 296 474 26 .8; h 698 452 44 .8; l 78 352 18 #ffc983; l 267 350 18 #ffc983; l 534 333 16 #ffc983' },
  cg_cold: { f: .58, y: .42, s: [.3, .93], amb: 'birds', L: 's 380 470 140 270; l 60 190 260 #fff0c8 .4' }
};
/* Контуры кузовов: по ним проходит блик от чужих фар и фонарей */
const BODY = {
  villL: '136 578 150 510 238 446 332 383 510 383 587 451 600 561 510 646 187 643',
  lakeL: '85 493 94 400 170 340 340 330 459 340 544 408 655 485 664 561 578 595 340 616 289 578 102 527',
  portLe: '51 476 77 408 213 349 281 281 425 269 578 281 646 366 646 442 595 510 340 561 102 527',
  gasR: '122 486 130 440 195 413 290 415 345 430 400 470 428 500 428 560 380 575 240 570 130 540',
  evG: '470 360 505 330 620 322 740 330 815 370 900 420 948 460 948 530 850 545 700 562 640 540 616 430',
  menuL: '61 477 68 446 111 436 170 402 268 389 366 393 429 418 479 468 571 489 616 507 627 548 621 584 536 607 393 625 366 638 107 593 64 548',
  menuG: '750 557 759 512 839 482 879 459 955 405 1054 391 1161 393 1232 436 1286 414 1279 459 1289 504 1282 557 1250 593 1107 611 1054 638 964 625 768 602',
  rainL: '316 477 320 436 355 420 404 402 502 395 573 402 627 436 698 454 716 477 713 518 627 532 555 548 511 536 386 536 320 513',
  rainG: '318 489 321 427 339 411 384 427 438 398 536 396 598 427 688 452 718 477 714 520 607 534 554 546 509 534 366 530 321 516',
  rainR: '316 488 317 460 321 442 321 412 326 409 388 408 411 399 440 396 478 395 520 396 553 400 585 420 615 439 644 443 675 452 698 463 708 480 715 490 714 520 680 528 623 534 582 531 578 498 557 482 534 490 522 514 516 522 390 516 384 498 365 474 346 486 340 506 320 500',
  shopL: '304 500 316 462 372 436 446 410 520 356 640 344 750 350 818 396 862 430 866 505 846 540 690 560 640 600 590 606 330 580 306 545',
  shopG: '308 500 316 468 400 436 470 406 540 350 640 340 740 350 806 392 850 370 862 440 858 520 820 560 690 566 640 604 590 606 330 580 310 545',
  roadG: '184 470 190 440 230 416 330 385 420 312 520 302 620 306 690 336 712 340 722 400 724 460 700 500 560 520 520 556 470 562 280 548 190 520',
  roadL: '180 480 186 440 240 408 330 380 420 314 520 304 620 308 690 350 722 390 726 450 700 500 560 530 520 566 470 574 300 560 184 540',
  dawnG: '58 470 66 440 130 410 210 385 300 312 400 304 500 306 580 330 604 330 612 380 624 450 600 500 440 520 400 556 340 566 100 540 62 510',
  dawnL: '792 500 806 470 880 430 960 380 1010 326 1100 318 1200 320 1268 350 1286 420 1290 500 1262 540 1170 560 1130 600 1080 606 820 580 796 550',
  cgRoof: '295 552 304 489 357 448 536 409 643 337 732 314 893 311 1036 329 1143 409 1214 427 1218 516 1179 588 1107 614 786 632 732 673 661 659 357 641 304 605',
  cgWheel: '110 460 118 330 210 300 330 232 520 220 700 226 800 270 960 340 1150 380 1260 420 1266 520 1230 580 1010 610 900 650 830 640 800 560 500 560 330 580 210 600 180 560',
  cgMeet: '370 560 380 520 430 490 560 450 640 370 780 354 900 370 950 366 960 440 968 500 940 560 790 610 720 670 660 680 420 650 380 610',
  cgDrive: '184 500 190 440 270 400 380 330 470 220 620 204 780 210 880 260 920 270 934 340 936 450 910 520 830 560 800 620 740 640 420 640 200 590',
  cgRecord: '0 271 107 263 304 268 429 352 589 405 643 459 652 539 625 593 446 632 161 629 107 679 54 646 0 557',
  cgRyo: '73 480 80 420 92 385 93 360 96 318 108 310 178 312 215 285 262 270 340 266 440 268 560 285 600 305 700 385 722 396 765 408 790 425 798 447 822 480 846 505 852 530 870 580 886 635 878 655 780 672 640 690 545 692 440 680 430 620 415 560 385 530 355 545 330 590 322 625 270 610 155 575 150 540 135 500 112 478 95 500 90 540 80 520',
  cgWash: '750 520 770 470 860 430 930 340 1010 290 1120 270 1344 280 1344 560 1260 600 1200 640 900 640 760 610'
};
/* Имя рисунка: место, машины и вариант (снег, рассвет, вечер). Старые сохранения хранят место и машины отдельно. */
function sceneKey(name, cars) { const full = name + (cars && cars.length ? '_' + cars.join('_') : ''); for (const q of [full, full.replace(/_(snow|dawn|night|day|empty|new|plow)$/, ''), name]) if (hasPic('s_' + q)) return q; const k = [...document.querySelectorAll('script[id^="p_s_"]')].map(e => e.id.slice(2)).concat([...SOON], Object.keys(FILES), Object.keys(PIC)).find(n => n.startsWith('s_' + name + '_')); return k ? k.slice(2) : full; }
/* Для рисунка без своего описания: середина кадра остаётся в поле зрения, живого света нет */
const PLAIN = { f: .5, y: .45, s: [.25, .75], x: TWO }, INFO = {};
const sceneInfo = key => INFO[key] || (INFO[key] = (() => { const b = /^(cg|menu)_/.test(key) ? null : SC[key.split('_')[0]], o = SC[key]; if (!o && !b) return PLAIN; if (!o || !b || o === b) return o || b; return Object.assign({}, b, o, { L: o.L && o.L[0] === '!' ? o.L.slice(1) : [b.L, o.L].filter(Boolean).join('; ') }); })());

/* ---------- Живой свет ----------
   h фара; H фара мигает дважды; t стоп-сигнал; z поворотник; Z его отсвет на дороге; l фонарь; k лампа с неровным светом; m красная лампа давления масла; c огонёк
   n вывеска (x y ширина высота цвет, верх и высота отражения); N вывеска под углом (четыре угла, цвет); g гирлянда; w огни города или звёзды; r отражение на мокрой дороге
   f обогреватель; s пар; u солнце; v луч прожектора; q свет, который проходит по салону; p блик по кузову */
let FW = 13.44, FH = 7.56; const X = v => pc(v / FW), Y = v => pc(v / FH);
let lightSeed = 1; const lr = () => (lightSeed = lightSeed * 16807 % 2147483647) / 2147483647;
const dot = (cls, x, y, r, st = '') => `<i class="l ${cls}" style="left:${X(x - r)};top:${Y(y - r)};width:${X(2 * r)};--t:${(3.5 + lr() * 4).toFixed(1)}s;--d:-${(lr() * 9).toFixed(1)}s;${st}"></i>`;
const rect = (cls, x, y, w, h, st = '', inner = '') => `<i class="${cls}" style="left:${X(x)};top:${Y(y)};width:${X(w)};height:${Y(h)};${st}">${inner}</i>`;
const col = (c, o) => (c && c[0] === '#' ? `--c:${c};--c1:${c}b8;--c2:${c}54;--c3:${c}1c;` : '') + (o || c && c[0] !== '#' ? `--o:${o || c};` : '');
const LIGHT = {
  h: ([x, y, r, o]) => dot('h', x, y, r, col(o)), H: ([x, y, r]) => dot('h H', x, y, r), t: ([x, y, r, o]) => dot('t', x, y, r, col(o)), z: ([x, y, r]) => dot('z', x, y, r),
  Z: ([x, y, w, h]) => rect('r z', x - w, y - h, w * 2, h * 2, col('#ffa02e')), l: ([x, y, r, c, o]) => dot('g', x, y, r, col(c, o)), k: ([x, y, r, c, o]) => dot('g k', x, y, r, col(c, o)), m: ([x, y, r]) => dot('m', x, y, r), c: ([x, y, r]) => dot('c', x, y, r),
  n: ([x, y, w, h, c, ry, rh]) => { const s = col(c) + `--t:${(9 + lr() * 8).toFixed(1)}s;--d:-${(lr() * 12).toFixed(1)}s;`; return rect('n', x, y, w, h, s) + (ry ? rect('r nr', x - w * .15, ry, w * 1.3, rh, s) : ''); },
  N: a => { const p = a.slice(0, 8), xs = [0, 2, 4, 6].map(i => p[i]), ys = [1, 3, 5, 7].map(i => p[i]), x = Math.min(...xs), y = Math.min(...ys), w = Math.max(...xs) - x, h = Math.max(...ys) - y; return rect('n', x, y, w, h, col(a[8]) + `--t:${(9 + lr() * 8).toFixed(1)}s;--d:-${(lr() * 12).toFixed(1)}s;clip-path:polygon(${xs.map((v, i) => pc((v - x) / w * 100) + ' ' + pc((ys[i] - y) / h * 100)).join()});box-shadow:none;`); },
  g: a => { let s = ''; for (let i = 0; i < a.length; i += 2) s += dot('b', a[i], a[i + 1], 19); return s; },
  w: ([x, y, w, h, n, c]) => { let s = ''; for (let i = 0; i < n; i++) { const r = 1.6 + lr() * 2; s += dot('w', x + lr() * w, y + lr() * h, r * 1.7, col(c)); } return s; },
  r: ([x, y, w, h, c, o]) => rect('r', x - w / 2, y - h / 2, w, h, col(c, o) + `--t:${(4 + lr() * 3).toFixed(1)}s;--d:-${(lr() * 6).toFixed(1)}s;`),
  f: ([x, y, w, h]) => rect('f', x, y, w, h), s: ([x, y, w, h]) => rect('s', x - w / 2, y - h, w, h, '', [0, 1, 2].map(i => `<b style="--d:-${(i * 2.1 + lr()).toFixed(1)}s;--sx:${((lr() - .4) * 60).toFixed(0)}%;--sy:-${(h / (w * .76) * 100 - 50).toFixed(0)}%"></b>`).join('')),
  u: ([x, y, r]) => dot('u', x, y, r), v: ([x, y, a, len, w, c]) => rect('v', x - w / 2, y - len, w, len, col(c) + `--a:${a}deg;--t:${(7 + lr() * 5).toFixed(1)}s;--d:-${(lr() * 9).toFixed(1)}s;`),
  q: ([t, d]) => `<i class="q" style="--t:${t}s;--d:${d}s"><b></b></i>`,
  p: ([id, t, d]) => { const a = BODY[id].split(' ').map(Number), p = [], xs = a.filter((v, i) => i % 2 === 0), x = Math.min(...xs), w = Math.max(...xs) - x, b = w * .24; for (let i = 0; i < a.length; i += 2) p.push(X(a[i]) + ' ' + Y(a[i + 1])); return `<i class="p" style="clip-path:polygon(${p.join()});--t:${t}s;--d:${d}s;--x:${X(x - b - 70)};--w:${X(b)};--go:${pc((w + b * 2 + 140) / b * 100)}"><b></b></i>`; }
};
function lights(key, tall) {
  if (tall) { if (!SC[key + '_tall']) return ''; FW = 7.56; FH = 13.44; const h = lights(key + '_tall'); FW = 13.44; FH = 7.56; return h; }
  lightSeed = 7 + [...key].reduce((a, c) => a * 31 + c.charCodeAt(0) & 65535, 1);
  return (sceneInfo(key).L || '').split(';').map(t => t.trim()).filter(Boolean).map(t => { const [k, ...a] = t.split(/\s+/); return LIGHT[k](a.map(v => /^-?[\d.]+$/.test(v) ? +v : v)); }).join('');
}

/* ---------- Кадр: рисунок, свет поверх него и камера ---------- */
const CAM = ['camA', 'camB', 'camC'];
let camN = 0;
function scene(key, plain) {
  const tall = portrait() && hasPic('s_' + key + '_tall'), o = sceneInfo(key), top = !tall && hasPic('t_' + key);
  return `<div class="fill"></div><div class="pic${o.cam === 'ride' && !plain ? ' ride' : ''}" data-k="${key}"${tall ? ' data-tall="1"' : ''}><div class="cam ${plain ? '' : CAM[camN++ % 3]}" style="transform-origin:${pc((o.s ? (o.s[0] + o.s[1]) / 2 : o.f) * 100)} ${pc((o.y || .6) * 100)}"><img ${src('s_' + key + (tall ? '_tall' : ''))} alt="" decoding="sync"${o.mir ? ' style="transform:scaleX(-1)"' : ''}>${top ? `<img ${src('t_' + key)} alt="" decoding="sync">` : ''}${lights(key, tall)}</div></div>`;
}
/* Кадр закрывает экран целиком. Если экран уже картинки, в поле зрения остаётся главное место; если главное всё равно не влезает,
   рисунок ставится целиком по ширине, а сверху и снизу продолжается его размытая копия */
const OVER = 1.026; /* небольшой запас по краям для движения камеры */
function fitPics(root = document) {
  root.querySelectorAll('.pic').forEach(el => {
    const box = el.parentElement, W = box.clientWidth, H = box.clientHeight, o = sceneInfo(el.dataset.k), A = el.dataset.tall ? 9 / 16 : 16 / 9, fill = el.previousElementSibling; if (!W || !H) return;
    let w = Math.max(W, H * A) * OVER * (o.z || 1), boxed = false;
    if (o.s && !el.dataset.tall) { const need = Math.max(W * OVER, W / (o.s[1] - o.s[0])); if (need < w - 1) { w = need; boxed = w / A < H - 2; } }
    const h = w / A, f = el.dataset.tall ? .5 : o.s && W / w < .99 ? (o.s[0] + o.s[1]) / 2 : o.f, fy = o.y || .5;
    const x = w > W ? Math.max(W - w, Math.min(0, W / 2 - f * w)) : (W - w) / 2, y = boxed ? (H - h) * .42 : Math.max(H - h, Math.min(0, H * (o.y ? .44 : .5) - fy * h));
    el.style.cssText = `--u:${(w / (el.dataset.tall ? 756 : 1344)).toFixed(4)}px;left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;width:${w.toFixed(1)}px;height:${h.toFixed(1)}px`; el.classList.toggle('boxed', boxed);
    const u = boxed && !fill.style.backgroundImage && pic('s_' + el.dataset.k); if (u) fill.style.backgroundImage = `url(${u})`; fill.style.display = boxed ? 'block' : 'none';
  });
}
