/*
 * イズミ30×3 — 배열과 단계. 배열과 규칙은 쩌모위키의 문서 「イズミ30×3」을 따른다.
 * 키는 0–29 (왼쪽 위부터 열 개씩 세 줄). 층 0 基本層, 1 左Shift層 (Space), 2 右Shift層 (Backspace). ★ 은 カタカナ変換, ・ 은 빈 틀.
 */
import { WORDS, LINES } from './words.js';

export const LAYERS = [
  'なつれ。★ふゅょさせ' + 'のんしう、はかいてた' + 'ちるきくえまこすにと',
  'ぞづび・・ぶげそざぜ' + 'ひろじけべばがあでだ' + 'ぢゔぎぐ・ぼごずほど',
  'やっわぁ・ぷぅゆぉぺ' + 'ーらりもぃぱねおをよ' + 'ぬむみめぇ・ゃぽへぴ',
];
export const NAMES = ['基本層', '左Shift層', '右Shift層'];
/** 물리적인 자리 (e.code) */
export const CODES = ['KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyT', 'KeyY', 'KeyU', 'KeyI', 'KeyO', 'KeyP',
  'KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyH', 'KeyJ', 'KeyK', 'KeyL', 'Semicolon',
  'KeyZ', 'KeyX', 'KeyC', 'KeyV', 'KeyB', 'KeyN', 'KeyM', 'Comma', 'Period', 'Slash'];

export const chord = {};
LAYERS.forEach((s, l) => [...s].forEach((c, k) => { if (c !== '・' && c !== '★') chord[c] = { k, l }; }));

/* 단계: 자리 (줄과 층) 순서대로. 변형은 바탕 가나와 같은 키에 있는 것부터 */
const steps = [
  ['ホーム段', '基本層', 'のんしうはかいてた'],
  ['上段', '基本層', 'なつれふゅょさせ'],
  ['下段', '基本層', 'ちるきくえまこすにと'],
  ['同じキーの濁音', '左Shift', 'がぎぐござじずぜだぢづでどばぶ'],
  ['残りの左Shift', '左Shift', 'ぞびべぼゔげそひろけあほ'],
  ['っ・ぱ・ぷとや・ら・わ行', '右Shift', 'っぱぷぇやゆよわをーらり'],
  ['残りの右Shift', '右Shift', 'もねおぬむみめへゃぁぃぅぉぴぺぽ'],
];
const parse = (t, sep) => { const seen = new Set(); return t.trim().split(sep).map((w) => { const [a, b] = w.split('='); return [a, b || a]; }).filter(([, k]) => !seen.has(k) && seen.add(k)); };
export const words = parse(WORDS, /\s+/), lines = parse(LINES, '\n');

const known = new Set();
export const stages = steps.map(([name, note, units]) => {
  units = [...units];
  units.forEach((u) => known.add(u));
  return { name, note, units, words: words.filter(([, k]) => [...k].every((u) => known.has(u)) && [...k].some((u) => units.includes(u))) };
});
const every = Object.keys(chord).filter((u) => u !== '、' && u !== '。');
stages.push({ name: 'ことば', note: '全部', units: every, words }, { name: '文', note: '句読点も', units: ['、', '。'], words: lines });

export const izumi = { id: 'izumi', chord, stages };
