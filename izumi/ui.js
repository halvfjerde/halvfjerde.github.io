/*
 * イズミ — 화면. 진행은 /typing/flow.js, 배열은 method.js
 * Shift 는 배열마다 다르게 받는다. 30×3: 누르고 있는 Space·Backspace, 그리고 그 자판이 보내는 진짜 左·右Shift. 84: 左·右Shift 만.
 */
import { $, $$, tabs, popover, stages, seg, typing, bars, glyphs } from '/typing/frame.js';
import { board } from '/typing/board.js';
import { flow, TURNS, FULL } from '/typing/flow.js';
import { read, write } from '/typing/memory.js';
import { METHODS, words, lines, NAMES, CODES } from './method.js';

let M = METHODS[read('typing.iz', 'izumi')] || METHODS.izumi, T = null, keys = null;
const made = {};                 // 배열마다 따로 기억한다

const rowsOf = (html) => [0, 1, 2].map((r) => Array.from({ length: 10 }, (_, c) => html(r * 10 + c)));
const place = (k) => (k === 13 || k === 16 ? 'index' : '');   // 검지 자리 (F·J)
const at = (l, k) => (M.layers[l][k] === '・' ? '' : M.layers[l][k]);

/* ── 자판 ── */
function build() {
  const by = M.space ? ['Space', 'Backspace'] : ['左手の小指', '右手の小指'];
  keys = board($('#keys'), {
    label: `${M.name}のキー`, onKey: (id) => press(+id), onThumb: thumb,
    rows: rowsOf((k) => ({ id: k, off: at(0, k) === '★', cls: place(k), html: [0, 1, 2].map((l) => `<span class="k${l}">${at(l, k)}</span>`).join('') })),
    thumbs: [1, 2].map((l) => ({ id: l, html: `<span>${l === 1 ? '左' : '右'}Shift</span><small>${by[l - 1]}</small>` })),
  });
  $('#keys').classList.toggle('blind', T.m.blind === 1);
  for (const el of $$('#keys, #maps')) el.classList.toggle('stagger', !M.space);
}
const SHIFT = { ShiftLeft: 1, ShiftRight: 2 }, THUMB = { Space: 1, Backspace: 2 };
const LAYER = { ...SHIFT, ...THUMB, touch1: 1, touch2: 2 };
let held = [];                   // 누르고 있는 Shift, 나중에 누른 것이 뒤에
let latch = 0, used = false, downAt = 0, tapAt = 0;
const layer = () => latch || LAYER[held[held.length - 1]] || 0;
const drop = () => { held = []; latch = 0; };
function hold(id, on) {
  if (on && !held.includes(id)) { held.push(id); used = false; downAt = performance.now(); } else if (!on) held = held.filter((x) => x !== id);
  look();
}
/** 화면의 Shift: 누르고 있어도 되고, 한 번 누르면 다음 한 자에만 듣는다 */
function thumb(id, down) {
  const l = +id, name = `touch${id}`;
  if (down) { const off = latch === l; latch = 0; hold(name, true); used = off; return; }
  if (!used) latch = l;
  hold(name, false);
}
function press(k) {
  const l = layer(), c = T.want();
  used = true;
  latch = 0;
  keys.flash(k, c.k === k && c.l === l);
  T.press(k, l, performance.now() - tapAt < 350);
  look();
}
document.addEventListener('keydown', (e) => {
  if (!typing(e)) return;
  const k = CODES.indexOf(e.code), shift = SHIFT[e.code] || (M.space && THUMB[e.code]);
  if (k < 0 && !SHIFT[e.code] && !THUMB[e.code]) return;
  e.preventDefault();
  if (e.repeat) return;
  if (shift) return hold(e.code, true);
  if (!e.shiftKey) held = held.filter((x) => !SHIFT[x]);   // Windows 는 두 Shift 를 겹쳐 누르면 하나를 떼었다고 알리지 않는다
  if (k >= 0 && at(0, k) !== '★') press(k);
});
document.addEventListener('keyup', (e) => {
  if (!held.includes(e.code)) return;
  if (!used && THUMB[e.code] && performance.now() - downAt < 300) tapAt = performance.now();
  hold(e.code, false);
});
addEventListener('blur', () => { drop(); look(); });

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
  look();
}

/* ── 配列 ── */
function maps() {
  const when = ['そのまま', ...(M.space ? ['Spaceを押している間', 'Backspaceを押している間'] : ['左Shiftを押している間', '右Shiftを押している間'])];
  $('#maps').innerHTML = NAMES.map((name, l) => `<section class="block"><div class="sect"><h2>${name}</h2><span class="side">${when[l]}</span></div><div data-map="${l}"></div></section>`).join('');
  for (const el of $$('[data-map]')) {
    const l = +el.dataset.map;
    board(el, { label: NAMES[l], rows: rowsOf((k) => ({ id: `m${k}`, cls: place(k), html: `<span>${at(l, k)}</span>` })) });
  }
  for (const el of $$('[data-for]')) el.hidden = el.dataset.for !== M.id;
}

/* ── 統計 ── */
const LABEL = { base: '基本層のまま', press: 'Shiftを押す', hold: '押したまま', release: 'Shiftを離す', swap: '左右を持ち替える' };
function stats() {
  const { m } = T, its = Object.entries(m.items), n = m.right + m.wrong;
  $('#s-all').textContent = m.right;
  $('#s-acc').textContent = n ? `${Math.round(m.right / n * 100)}%` : '–';
  $('#s-known').textContent = `${its.filter(([, i]) => i[0] >= FULL).length} / 84`;
  $('#s-turns').innerHTML = m.right > 20 ? bars(TURNS.map((t) => { const [ms, k] = m.turns[t] || [0, 0]; return [LABEL[t], k ? Math.round(ms / k) : 0, k ? `${Math.round(ms / k)}ms <small>${k}回</small>` : '–']; })) : '<p class="empty">もう少し打つと出ます</p>';
  $('#s-slip').innerHTML = bars([['別のキー', m.slip.key], ['層ちがい', m.slip.layer], ...(M.space ? [['短押しになった', m.slip.tap]] : [])]);
  const avg = its.reduce((a, [, i]) => a + i[1], 0) / Math.max(1, its.filter(([, i]) => i[1]).length);
  $('#s-bad').innerHTML = its.filter(([, i]) => i[2] + i[3] > 2).map(([u, i]) => [u, i, i[3] / (i[2] + i[3]) * 3 + i[1] / avg]).sort((a, b) => b[2] - a[2]).slice(0, 16)
    .map(([u, i]) => `<div class="cell"><span class="char">${u}</span><span class="sub">${i[1] ? `${Math.round(i[1])}ms` : '–'}</span>${i[3] ? `<span class="cnt">${i[3]}</span>` : ''}</div>`).join('') || '<p class="empty">まだ記録がありません</p>';
}

/* ── 시작 ── */
/** 배열을 고른다. 보고 있던 쪽은 그대로 두고 새 배열로 다시 그린다 */
const marks = [];
function use(id) {
  M = METHODS[id];
  write('typing.iz', id);
  drop();
  T = window.izumi = made[id] ||= flow(M, { draw, wrong() {} });
  build();
  maps();
  T.restart();
  stats();
  marks.forEach((f) => f());
}
tabs((name) => { if (name === 'stats' && T) stats(); drop(); })('practice');
drawStage = stages({ list: () => T.progress(), now: () => T.m.stage, pick: (k) => T.setStage(k) });
use(M.id);
seg($('#which'), () => M.id, use);
popover($('#setBtn'), $('#set'));
marks.push(
  seg($('#hint'), () => T.m.hint, (v) => { T.m.hint = +v; T.save(); look(); }),
  seg($('#face'), () => T.m.blind || 0, (v) => { T.m.blind = +v; T.save(); $('#keys').classList.toggle('blind', +v === 1); }),
);
glyphs([...words, ...lines].flat().join('') + Object.values(METHODS).flatMap((x) => x.layers).join(''));
