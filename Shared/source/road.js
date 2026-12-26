/* ---------- Карта дорог ----------
   Каждая заставка главы или дня становится остановкой, к которой можно вернуться. Дорога: название, цвет, высота на карте, остановки (узел сценария и место по горизонтали), концовки */
const ROAD = {
  o: ['Общая дорога', '#d5d9f5', 300, 'start 50 ch2 105 ch3 160 w_mon 215 w_sat 270 w_sun 325', ''],
  g: ['За тоннелем', COL.o, 62, 'g_start 432 g_ask 500 g_plow 550 g_phone 612 g_free 664 g_mom 702 g_eve 802 g_s2 870 g_storm 908 g_hosp 952', 'snow paper'],
  y: ['88,4', COL.y, 138, 'y_start 462 y_lesson 516 y_kara 552 y_missed 612 y_night 668 y_aoi 706 y_cakes 802 y_day 870 y_road 912 y_pier|y_pier_late 954', 'air fifth'],
  a: ['Синяя GC8', COL.a, 252, 'a_days 432 breakdown 612 a_cold 702 eve 802 ch5 870', 'good secret neutral bad'],
  t: ['Жаба', COL.t, 404, 't_start 432 t_bday 474 t_yard 520 t_fire 560 t_tow 612 t_brakes 664 t_offer 702 t_eve 802 t_meet 870', 'sign sunrise client deal'],
  d: ['Без связи', '#f0839b', 518, 'a_break 664 d_quiet 728 d_gas 762 d_diner 796 d_hotel 826 d_pier 860 d_photo 906 d_port 944 d_fork 988 d_back 1030', 'exit cold']
};
const DAYS = [[50, '27 ноября'], [215, '30 ноября'], [325, '6 декабря'], [462, '9'], [516, '12'], [612, '16'], [702, '20'], [802, '24'], [870, '26'], [988, '31'], [1030, '1 января', 1052]];
let rSel = '';
const mileKey = (m, n) => n.split('|').map(x => Object.keys(m).filter(k => k.slice(0, k.indexOf(':')) === x)).flat().sort((a, b) => m[b][0] - m[a][0])[0];
const optText = p => { const [n, k] = p.split(':'), c = (STORY[n] || []).find(o => o.k === 'choice'); return c && c.opts[k] ? c.opts[k].text : ''; };
function roadMap(box) {
  const m = store.get('road', {}), got = store.get('ends', []), was = n => [...seen].some(k => k.startsWith(n + ':')); let svg = '', html = '', all = 0, open = 0, row = 0;
  const at = (x, y) => `left:${pc(x / 13.4)};top:${pc(y / 5.6)}`, line = (d, c, on) => `<path class="rb" d="${d}"/>${on ? `<path class="rl" d="${d}" style="stroke:${c}"/>` : ''}`;
  DAYS.forEach(([x, t, z]) => { svg += `<path class="rd" d="M${x} 20V548"/>`; html += `<span class="day" style="${at(z || x, 0)}">${t}</span>`; });
  for (const id in ROAD) {
    const [name, c, y, list, ends] = ROAD[id], L = list.split(' '), st = []; for (let i = 0; i < L.length; i += 2) st.push([L[i], +L[i + 1], mileKey(m, L[i])]);
    const far = st.reduce((a, s, i) => s[2] ? i : a, -1), on = far >= 0, last = st[st.length - 1][1]; all += st.length; open += st.filter(s => s[2]).length;
    const way = x => id === 'o' ? `M-20 300H${x}` : id === 'd' ? `M${x > 700 && !st[0][2] ? 728 : 664} 518H${x}` : `M325 300C385 300 355 ${y} 415 ${y}H${x}`;
    if (id === 'd') svg += line('M612 252C655 252 620 518 664 518', c, !!st[0][2]) + line('M702 404C719 404 721 418 721 436V488C721 504 724 512 728 518', c, was('t_break')) + line('M706 138C731 138 735 152 735 178V478C735 500 732 510 728 518', c, was('y_mute'));
    svg += line(way(last), c, false);
    ends.split(' ').filter(Boolean).forEach(e => { const py = 43 + 38 * row++, ok = got.includes(e), E = ENDS[e], d = `M${last} ${y}C${last + 75} ${y} 1040 ${py} 1096 ${py}`; svg = `<path class="rb thin" d="${d}"/>` + svg + (ok ? `<path class="rl thin" d="${d}" style="stroke:${c}"/>` : ''); html += ok ? `<button class="plate" data-e="${e}" style="${at(1096, py)};--c:${c}">${E[1]}</button>` : `<span class="plate shut" style="${at(1096, py)}" aria-label="Концовка не открыта">${LOCK}</span>`; });
    if (on) svg += `<path class="rl" d="${way(st[far][1])}" style="stroke:${c}"/>`;
    html += id === 'o' ? '' : `<span class="lane${on ? '' : ' shut'}" style="${at(id === 'd' ? 545 : 424, id === 'd' ? 530 : y + 31)};--c:${c}">${on ? name : '?'}</span>`;
    html += st.map(([n, x, k]) => k ? `<button class="stop" data-r="${n}" style="${at(x, y)};--c:${c}" aria-label="${STORY[k.split(':')[0]][+k.split(':')[1]].arg.split('|').slice(1).join(', ')}"></button>` : `<span class="stop shut" style="${at(x, y)}"></span>`).join('');
  }
  box.innerHTML = `<p class="note">${open < 2 ? 'Здесь появятся места, до которых ты доедешь. Дорог несколько, и развилки не всегда там, где кажется.' : `Пройдено остановок: ${open} из ${all}. С любой можно поехать снова: прежние ответы останутся, дальше всё решать заново.`}</p><div class="rmap" tabindex="-1"><div class="rin"><svg viewBox="0 0 1340 560" preserveAspectRatio="none" aria-hidden="true">${svg}</svg>${html}</div></div><div class="rcard" id="rcard"></div>`;
  const show = b => { box.querySelectorAll('.sel').forEach(q => q.classList.remove('sel')); b.classList.add('sel'); rSel = b.dataset.r || b.dataset.e; roadCard(m, b.dataset.r, b.dataset.e); };
  box.onclick = e => { const b = e.target.closest('[data-r],button.plate'); if (b) return show(b); const g = e.target.closest('#rGo'); if (g) { const run = () => { const s = atMile(g.dataset.k); if (s) { snd.init(); begin(s); } }; if (goodSave(store.get('auto', null))) twice(g, 'Текущая игра сотрётся. Ехать?', run); else run(); } const p = e.target.closest('#rEnd'); if (p) playEnding(p.dataset.k); };
  const b = [...box.querySelectorAll('button.stop')], cur = box.querySelector(`[data-r="${rSel}"],[data-e="${rSel}"]`) || b.sort((p, q) => (m[mileKey(m, q.dataset.r)] || [0])[0] - (m[mileKey(m, p.dataset.r)] || [0])[0])[0];
  if (cur) { show(cur); const w = box.querySelector('.rmap'); w.scrollLeft = cur.offsetLeft - w.clientWidth / 2; }
}
function roadCard(m, n, e) {
  const c = $('rcard'); if (e) { const E = ENDS[e]; c.innerHTML = `<span class="pict" data-th="${E[4]}"></span><div><small>${E[0]}</small><h3>${E[1]}</h3><p>${E[2]}</p><button class="btn" id="rEnd" data-k="${e}">Посмотреть снова</button></div>`; return fillThumbs(c); }
  const k = mileKey(m, n), [node, i] = k.split(':'), ops = STORY[node].slice(+i), [num, title, time] = ops[0].arg.split('|'), bg = ops.find(o => o.k === 'bg'), [b, cars] = bg ? bg.arg.trim().split(/\s+/) : ['raincity'], way = m[k][1].slice(-3).map(optText).filter(Boolean);
  c.innerHTML = `<span class="pict" data-th="${sceneKey(b, cars ? cars.split(',') : [])}"></span><div><small>${chapName(num + '|')[0]}. ${title}</small><h3>${time}</h3>${way.length ? `<p>Перед этим ты решил:</p><ul>${way.map(t => `<li>${t}</li>`).join('')}</ul>` : ''}<button class="btn" id="rGo" data-k="${k}"><span class="ask">Поехать отсюда</span></button></div>`; fillThumbs(c);
}

