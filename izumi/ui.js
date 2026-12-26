/*
 * イズミ30×3 — 화면. 진행은 /typing/flow.js
 * 엄지 Shift 는 두 가지로 받는다: 이 배열을 심은 자판이 보내는 진짜 左·右Shift, 그리고 보통 자판에서 누르고 있는 Space·Backspace.
 */
import { $, $$, tabs, popover, stages, seg, typing, bars, glyphs } from '/typing/frame.js';
import { board } from '/typing/board.js';
import { flow, TURNS, FULL } from '/typing/flow.js';
import { izumi, words, lines, LAYERS, NAMES, CODES } from './method.js';

const rowsOf = (html) => [0, 1, 2].map((r) => Array.from({ length: 10 }, (_, c) => html(r * 10 + c)));
const place = (k) => `${(k > 9 && k < 14) || (k > 15 && k < 20) ? 'home' : ''}${k === 13 || k === 16 ? ' index' : ''}`;   // 손가락 여덟이 놓이는 자리, 그 가운데 검지 (F·J)
const at = (l, k) => (LAYERS[l][k] === '・' ? '' : LAYERS[l][k]);

/* ── 자판 ── */
const keys = board($('#keys'), {
  label: 'イズミ30×3のキー', onKey: (id) => press(+id), onThumb: thumb,
  rows: rowsOf((k) => ({ id: k, off: LAYERS[0][k] === '★', cls: place(k), html: [0, 1, 2].map((l) => `<span class="k${l}">${at(l, k)}</span>`).join('') })),
  thumbs: [{ id: 1, html: '<span>左Shift</span><small>Space</small>' }, { id: 2, html: '<span>右Shift</span><small>Backspace</small>' }],
});
const held = [];                 // 누르고 있는 엄지, 나중에 누른 것이 뒤에
let latch = 0, used = false, downAt = 0, tapAt = 0;
const layer = () => latch || held[held.length - 1] || 0;
function hold(l, on) {
  const i = held.indexOf(l);
  if (on && i < 0) { held.push(l); used = false; downAt = performance.now(); } else if (!on && i >= 0) held.splice(i, 1);
  look();
}
/** 화면의 엄지 키: 누르고 있어도 되고, 한 번 누르면 다음 한 자에만 듣는다 */
function thumb(id, down) {
  const l = +id;
  if (down) { if (latch === l) { latch = 0; used = true; held.push(l); return look(); } latch = 0; return hold(l, true); }
  if (!used) latch = l;
  hold(l, false);
}
function press(k) {
  const l = layer();
  used = true;
  latch = 0;
  keys.flash(k, izumi.chord[T.unit()].k === k && izumi.chord[T.unit()].l === l);
  T.press(k, l, performance.now() - tapAt < 350);
  look();
}
document.addEventListener('keydown', (e) => {
  if (!typing(e)) return;
  const l = { Space: 1, ShiftLeft: 1, Backspace: 2, ShiftRight: 2 }[e.code], k = CODES.indexOf(e.code);
  if (!l && k < 0) return;
  e.preventDefault();
  if (e.repeat) return;
  if (l) hold(l, true); else if (LAYERS[0][k] !== '★') press(k);
});
document.addEventListener('keyup', (e) => {
  const l = { Space: 1, ShiftLeft: 1, Backspace: 2, ShiftRight: 2 }[e.code];
  if (!l) return;
  if (!used && /Space|Backspace/.test(e.code) && performance.now() - downAt < 300) tapAt = performance.now();
  hold(l, false);
});
addEventListener('blur', () => { held.length = 0; latch = 0; look(); });

/** 불과 층: 누르고 있으면 그 층, 아니면 (손잡이가 켜져 있을 때) 다음 자의 층을 보인다 */
function look() {
  const c = T.want(), now = layer(), show = T.m.hint === 0 || (T.m.hint === 1 && T.miss);
  keys.layer(now || (show ? c.l : 0));
  keys.light(show ? [c.k] : [], show && c.l ? [c.l] : []);
  keys.held(1, now === 1);
  keys.held(2, now === 2);
}

/* ── 練習 ── */
let drawStage = () => {};
function draw(G) {
  const [[word, kana], ...rest] = G.line;
  $('#word').textContent = word;
  $('#kana').className = kana.length > 12 ? 'long' : '';
  $('#kana').innerHTML = [...kana].map((u, i) => `<span class="${i < G.at ? 'done' : i === G.at ? (G.miss ? 'now no' : 'now') : ''}">${u}</span>`).join('');
  $('#then').textContent = rest.map((w) => w[0]).filter((w) => w.length < 9).join('　');
  drawStage();
  const p = G.progress()[G.m.stage], n = G.m.right + G.m.wrong, v = G.speed();
  $('#n-day').textContent = G.m.count;
  $('#n-acc').textContent = n ? `${Math.round(G.m.right / n * 100)}%` : '–';
  $('#n-speed').textContent = v || '–';
  $('#track').style.setProperty('--p', `${p.done / p.all * 100}%`);
  if (T) look();
}
let T = null;
T = flow(izumi, { draw, wrong() {} });
window.izumi = T;

/* ── 配列 ── */
$('#maps').innerHTML = LAYERS.map((_, l) => `<section class="block"><div class="sect"><h2>${NAMES[l]}</h2><span class="side">${['そのまま', 'Spaceを押している間', 'Backspaceを押している間'][l]}</span></div><div data-map="${l}"></div></section>`).join('');
for (const el of $$('[data-map]')) {
  const l = +el.dataset.map;
  board(el, { label: NAMES[l], rows: rowsOf((k) => ({ id: `m${k}`, cls: place(k), html: `<span class="${l ? '' : 'k'}">${at(l, k)}</span>` })) });
}

/* ── 統計 ── */
const LABEL = { base: '基本層のまま', press: 'Shiftを押す', hold: '押したまま', release: 'Shiftを離す', swap: '左右を持ち替える' };
function stats() {
  const { m } = T, its = Object.entries(m.items), n = m.right + m.wrong;
  $('#s-all').textContent = m.right;
  $('#s-acc').textContent = n ? `${Math.round(m.right / n * 100)}%` : '–';
  $('#s-known').textContent = `${its.filter(([, i]) => i[0] >= FULL).length} / 84`;
  $('#s-turns').innerHTML = m.right > 20 ? bars(TURNS.map((t) => { const [ms, k] = m.turns[t] || [0, 0]; return [LABEL[t], k ? Math.round(ms / k) : 0, k ? `${Math.round(ms / k)}ms <small>${k}回</small>` : '–']; })) : '<p class="empty">もう少し打つと出ます</p>';
  $('#s-slip').innerHTML = bars([['別のキー', m.slip.key], ['層ちがい', m.slip.layer], ['短押しになった', m.slip.tap]]);
  const avg = its.reduce((a, [, i]) => a + i[1], 0) / Math.max(1, its.filter(([, i]) => i[1]).length);
  $('#s-bad').innerHTML = its.filter(([, i]) => i[2] + i[3] > 2).map(([u, i]) => [u, i, i[3] / (i[2] + i[3]) * 3 + i[1] / avg]).sort((a, b) => b[2] - a[2]).slice(0, 16)
    .map(([u, i]) => `<div class="cell"><span class="char">${u}</span><span class="sub">${i[1] ? `${Math.round(i[1])}ms` : '–'}</span>${i[3] ? `<span class="cnt">${i[3]}</span>` : ''}</div>`).join('') || '<p class="empty">まだ記録がありません</p>';
}

/* ── 시작 ── */
tabs((name) => { if (name === 'stats') stats(); held.length = 0; })('practice');
drawStage = stages({ list: () => T.progress(), now: () => T.m.stage, pick: (k) => T.setStage(k) });
popover($('#setBtn'), $('#set'));
seg($('#hint'), () => T.m.hint, (v) => { T.m.hint = +v; T.save(); look(); });
seg($('#face'), () => T.m.blind || 0, (v) => { T.m.blind = +v; T.save(); $('#keys').classList.toggle('blind', +v === 1); });
$('#keys').classList.toggle('blind', T.m.blind === 1);
T.restart();
glyphs([...words, ...lines].flat().join('') + LAYERS.join(''));
