/* ===== ПРИЛОЖЕНИЯ =====
   Игра одна и та же в браузере, на Windows, Android и iOS. Приложение только показывает эту страницу и даёт ей то, чего нет у обычной страницы.
   Страница говорит с приложением строками: в первой строке команда, в следующих данные.
     put ключ текст     записать сохранение в файл          del ключ         убрать его
     file имя текст     сохранить файл с переносом          share имя текст  отправить этот файл
     ready              меню нарисовано, заставку убрать    play 1 или 0     идёт история или открыто меню
     awake 1 или 0      не гасить экран                     sound 1 или 0    включён ли звук
     full, window       во весь экран и обратно (Windows)   quit             выйти из игры
   Обратно приложение зовёт OHBACK, OHPAUSE, OHSAFE и OHFILE, они описаны в конце ui.js.
   Перед запуском страницы оно кладёт в OHDATA свои сохранения (ключ и текст), а в OHMORE версию и пометку «продолжить с того же места» */
const HOST = window.chrome && window.chrome.webview || null, DROID = window.OHNative || null, APPLE = window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.oh || null;
const APP = HOST ? 'win' : DROID ? 'android' : APPLE ? 'ios' : '', VERSION = '/*VERSION*/';
if (DROID) try { window.OHDATA = JSON.parse(DROID.load()); window.OHMORE = JSON.parse(DROID.more()); } catch (e) { }
const MORE = window.OHMORE || {}, tell = (...m) => { const t = m.join('\n'); if (HOST) HOST.postMessage(t); else if (DROID) DROID.send(t); else if (APPLE) APPLE.postMessage(t); };
/* Телефон или планшет Apple: долгое нажатие там приходится замечать самим, а кнопка «Поделиться» заменяет сохранение файла */
const IOS = APP === 'ios' || /iPhone|iPad|iPod/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
/* Играют пальцем: подсказки говорят о касаниях. Некоторые телефоны уверяют, что у них есть мышь, поэтому в приложении для Android не спрашиваем */
const TOUCH = APP === 'android' || IOS || matchMedia('(hover:none),(pointer:coarse)').matches;
