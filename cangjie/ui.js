/* 倉頡練習 — 화면. 진행은 /typing/recall.js */
import { $, $$, tabs, popover, stages, seg, typing, bars } from '/typing/frame.js';
import { board } from '/typing/board.js';
import { recall } from '/typing/recall.js';
import { read, write } from '/typing/memory.js';
import { cangjie, sucheng, RADICAL, ROWS, toQwerty, printed } from './method.js';

const GOAL = 50, METHODS = { cangjie, sucheng };
let kbd = read('typing.kbd', 'qwerty'), which = read('typing.cj', 'cangjie'), filter = 'all', T, keys, drawStage;

const shown = (code) => [...code].map((k) => printed(kbd, k)).join('');
const chip = (k, cls = '') => `<div class="chip ${cls}">${k ? `<span>${RADICAL[k]}</span><small>${printed(kbd, k)}</small>` : ''}</div>`;

/* ── 練習 ── */
function draw(G, judged) {
  const { code, typed, state, hint } = G;
  if ($('#char').textContent !== G.char) { $('#char').textContent = G.char; $('#char').classList.remove('pop'); void $('#char').offsetWidth; $('#char').classList.add('pop'); }
  $('#uni').textContent = `U+${G.char.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')}`;
  $('#chips').innerHTML = [...code].map((k, i) => {
    if (state === 'right') return chip(k, 'ok');
    if (typed[i]) return chip(typed[i], judged ? (typed[i] === k ? 'ok' : 'no') : '');
    return hint || state === 'fix' ? chip(k, 'faint') : chip('', 'blank');
  }).join('');
  $('#say').className = state === 'right' ? 'ok' : state === 'fix' ? 'no' : '';
  $('#say').textContent = state === 'right' ? '正確！' : state === 'fix' ? `正確碼為 ${shown(code)}，請再打一次` : '';
  $('#hint').textContent = hint ? '隱藏提示' : '顯示提示';
  $('#hint').disabled = state !== 'ask';
  keys.light(hint || state === 'fix' ? [code[typed.length] || code[0]] : []);
  drawStage();
  const { m } = G, pct = Math.min(100, Math.round(m.count / GOAL * 100));
  $('#n-day').textContent = m.count;
  $('#n-streak').textContent = m.streak;
  $('#pct').textContent = `${pct}%`;
  $('#track').style.setProperty('--p', `${pct}%`);
}
function type(q) { keys.flash(q); T.type(q); }
function build() {
  keys = board($('#keys'), {
    label: '倉頡鍵盤', onKey: type,
    rows: ROWS.map((r) => [...r].map((q) => ({ id: q, cls: /[fj]/.test(q) ? 'index' : '', html: `<span>${RADICAL[q]}</span><small>${printed(kbd, q)}</small>` }))),
  });
  $('#kbd').textContent = { qwerty: 'QWERTY', colemak: 'Colemak', dvorak: 'Dvorak' }[kbd];
  for (const b of $$('#kbds button')) b.classList.toggle('selected', b.value === kbd);
}
const made = {};
function start() { T?.pause(); T = made[which] ||= recall(METHODS[which], { draw }); window.cangjie = T; T.next(); }

document.addEventListener('keydown', (e) => {
  if (!typing(e)) return;
  if (e.key === 'Backspace') { e.preventDefault(); return T.erase(); }
  if (e.key === 'Enter') { e.preventDefault(); return T.state === 'right' ? T.next() : undefined; }
  // 中文輸入法이 켜져 있으면 e.key 대신 자리로 읽는다
  const q = e.key.length === 1 ? toQwerty(kbd, e.key.toLowerCase()) : /^Key[A-Z]$/.test(e.code) ? e.code[3].toLowerCase() : undefined;
  if (q && q !== ';' && !e.repeat) { e.preventDefault(); type(q); }
});
$('#hint').onclick = (e) => { e.currentTarget.blur(); T.reveal(); };
$('#skip').onclick = (e) => { e.currentTarget.blur(); T.skip(); };

/* ── 字庫 ── */
const cell = (c, n) => `<button type="button" class="cell${T.known(c) ? ' known' : ''}" data-c="${c}"><span class="char">${c}</span><span class="sub">${shown(T.method.code(c))}</span>${n ? `<span class="cnt">${n}</span>` : ''}</button>`;
function review() {
  const list = Object.keys(T.m.items).filter((c) => filter === 'all' || T.known(c) === (filter === 'known'));
  $('#many').textContent = `${list.length} 字`;
  $('#lib').innerHTML = list.map((c) => cell(c)).join('') || '<p class="empty">還沒有練習記錄</p>';
}
/* ── 統計 ── */
function stats() {
  const { m } = T, its = Object.entries(m.items), n = m.right + m.wrong, size = {};
  $('#s-all').textContent = n;
  $('#s-acc').textContent = n ? `${Math.round(m.right / n * 100)}%` : '–';
  $('#s-known').textContent = its.filter(([c]) => T.known(c)).length;
  for (const [c] of its) { const l = T.method.code(c).length; size[l] = (size[l] || 0) + 1; }
  $('#s-len').innerHTML = bars((which === 'cangjie' ? [1, 2, 3, 4, 5] : [1, 2]).map((l) => [`${l} 碼字`, size[l] || 0]));
  $('#s-bad').innerHTML = its.filter(([, i]) => i[3]).sort((a, b) => b[1][3] - a[1][3]).slice(0, 20).map(([c, i]) => cell(c, i[3])).join('') || '<p class="empty">沒有錯誤記錄</p>';
}
for (const el of [$('#lib'), $('#s-bad')]) el.onclick = (e) => { const b = e.target.closest('[data-c]'); if (b) { go('practice'); T.load(b.dataset.c); } };
seg($('#filter'), () => filter, (v) => { filter = v; review(); });

/* ── 시작 ── */
const go = tabs((name) => { if (name === 'review') review(); if (name === 'stats') stats(); });
drawStage = stages({ list: () => T.progress(), now: () => T.m.stage, pick: (k) => T.setStage(k) });
const pop = popover($('#kbdBtn'), $('#kbds'));
$('#kbds').onclick = (e) => { const b = e.target.closest('button'); if (b) { kbd = b.value; write('typing.kbd', kbd); build(); draw(T); pop(false); } };
seg($('#which'), () => which, (v) => { which = v; write('typing.cj', v); start(); });
build();
start();
go('practice');
