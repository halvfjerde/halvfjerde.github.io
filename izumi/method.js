/*
 * イズミ — 배열과 단계. 배열마다 층 셋 (0 基本層, 1 左Shift層, 2 右Shift層), 층마다 키 0–29 (왼쪽 위부터 열 개씩 세 줄).
 * ★ 은 カタカナ変換, ・ 은 빈 자리. 배열을 고치거나 더할 때는 LAYOUTS 만 고친다.
 *   30×3: 엄지로 누르고 있는 Space·Backspace 가 Shift 다. 배열과 규칙은 쩌모위키의 문서 「イズミ30×3」을 따른다.
 *   84: 보통 자판의 左·右Shift 를 그대로 쓴다. Shift 를 누르는 새끼손가락의 키는 그쪽 층에서 비어 있다.
 */
import { WORDS, LINES } from './words.js';

const LAYOUTS = {
  izumi: { name: 'イズミ30×3', space: true, layers: [
    'なつれ。★ふゅょさせ' + 'のんしう、はかいてた' + 'ちるきくえまこすにと',
    'ぞづび・・ぶげそざぜ' + 'ひろじけべばがあでだ' + 'ぢゔぎぐ・ぼごずほど',
    'やっわぁ・ぷぅゆぉぺ' + 'ーらりもぃぱねおをよ' + 'ぬむみめぇ・ゃぽへぴ',
  ] },
  izumi84: { name: 'イズミ84', space: false, layers: [
    'なつれ。っふゅょさせ' + 'のんしう、はかいてた' + 'ちるきくえまこすにと',
    '・づびざずぶげそじぜ' + '・ろぞぼべばがあでだ' + '・ゔぎぐぢけごよほど',
    'やおわぁひぷぅゆぉ・' + 'をらりもーぱねぃぴ・' + 'ぬむみめぇぺゃぽへ・',
  ] },
};
export const NAMES = ['基本層', '左Shift層', '右Shift層'];
/** 물리적인 자리 (e.code) */
export const CODES = ['KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyT', 'KeyY', 'KeyU', 'KeyI', 'KeyO', 'KeyP',
  'KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyH', 'KeyJ', 'KeyK', 'KeyL', 'Semicolon',
  'KeyZ', 'KeyX', 'KeyC', 'KeyV', 'KeyB', 'KeyN', 'KeyM', 'Comma', 'Period', 'Slash'];

const parse = (t, sep) => { const seen = new Set(); return t.trim().split(sep).map((w) => { const [a, b] = w.split('='); return [a, b || a]; }).filter(([, k]) => !seen.has(k) && seen.add(k)); };
export const words = parse(WORDS, /\s+/), lines = parse(LINES, '\n');

/* 단계: 줄과 층의 차례. Shift 층은 둘로 나누어, 바탕 가나와 같은 키에 있는 濁音 과 자주 쓰는 것부터 */
const VOICED = Object.fromEntries([...'かがきぎくぐけげこごさざしじすずせぜそぞただちぢつづてでとどはばひびふぶへべほぼ'].reduce((a, c, i, all) => (i % 2 ? a : [...a, [all[i + 1], c]]), []));
const FIRST = 'っぱぷぇやゆよわをーらり';
function make(id, { name, space, layers }) {
  const chord = {};
  layers.forEach((s, l) => [...s].forEach((c, k) => { if (c !== '・' && c !== '★') chord[c] = { k, l }; }));
  const row = (r) => [...layers[0].slice(r * 10, r * 10 + 10)].filter((c) => chord[c] && !'、。'.includes(c));
  const left = Object.keys(chord).filter((c) => chord[c].l === 1), right = Object.keys(chord).filter((c) => chord[c].l === 2);
  const same = (c) => chord[VOICED[c]]?.l === 0 && chord[VOICED[c]].k === chord[c].k;
  const steps = [
    ['ホーム段', '基本層', row(1)], ['上段', '基本層', row(0)], ['下段', '基本層', row(2)],
    ['同じキーの濁音', '左Shift', left.filter(same)], ['残りの左Shift', '左Shift', left.filter((c) => !same(c))],
    [`${right.includes('っ') ? 'っ・' : ''}ぱ・ぷとや・ら・わ行`, '右Shift', right.filter((c) => FIRST.includes(c))], ['残りの右Shift', '右Shift', right.filter((c) => !FIRST.includes(c))],
  ];
  const known = new Set();
  const stages = steps.map(([title, note, units]) => {
    units.forEach((u) => known.add(u));
    return { name: title, note, units, words: words.filter(([, k]) => [...k].every((u) => known.has(u)) && [...k].some((u) => units.includes(u))) };
  });
  stages.push({ name: 'ことば', note: '全部', units: [...known], words }, { name: '文', note: '句読点も', units: ['、', '。'], words: lines });
  return { id, name, space, layers, chord, stages };
}
export const METHODS = Object.fromEntries(Object.entries(LAYOUTS).map(([id, l]) => [id, make(id, l)]));
