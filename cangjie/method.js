/* 倉頡과 速成. 速成은 倉頡碼의 첫 부호와 끝 부호만 친다 */
import { CODES, COMMON } from './data.js';

export const RADICAL = { a: '日', b: '月', c: '金', d: '木', e: '水', f: '火', g: '土', h: '竹', i: '戈', j: '十', k: '大', l: '中', m: '一', n: '弓', o: '人', p: '心', q: '手', r: '口', s: '尸', t: '廿', u: '山', v: '女', w: '田', x: '難', y: '卜', z: '重' };
export const ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];

const roots = [...'abcdefghijklmnopqrstuvwy'].map((k) => RADICAL[k]);
const common = [...COMMON].filter((c) => !roots.includes(c)), all = Object.keys(CODES);
const len = (...n) => common.filter((c) => n.includes(CODES[c].length));

export const cangjie = {
  id: 'cangjie', name: '倉頡', code: (c) => CODES[c],
  stages: [
    { name: '字根', note: '二十四個', items: roots },
    { name: '兩碼字', note: '常用', items: len(1, 2) },
    { name: '三碼字', note: '常用', items: len(3) },
    { name: '四、五碼字', note: '常用', items: len(4, 5) },
    { name: '全部字元', note: '', items: all, mixed: true },
  ],
};
export const sucheng = {
  id: 'sucheng', name: '速成', code: (c) => { const k = CODES[c]; return k.length > 1 ? k[0] + k[k.length - 1] : k; },
  stages: [
    { name: '字根', note: '二十四個', items: roots },
    { name: '倉頡兩碼以內', note: '常用', items: len(1, 2) },
    { name: '常用字', note: '其餘', items: len(3, 4, 5) },
    { name: '全部字元', note: '', items: all, mixed: true },
  ],
};

/* 배열: 찍힌 글자 → QWERTY 자리. 倉頡碼는 자리로 정해져 있다 */
const lay = (s) => Object.fromEntries([...s].map((c, i) => [c, 'qwertyuiopasdfghjkl;zxcvbnm'[i]]));
export const LAYOUTS = {
  qwerty: null,
  colemak: lay('qwfpgjluy;arstdhneiozxcvbkm'),
  dvorak: lay("',.pyfgcrlaoeuidhtns;qjkxbm"),
};
export const toQwerty = (kbd, c) => (LAYOUTS[kbd] ? LAYOUTS[kbd][c] : /^[a-z]$/.test(c) ? c : undefined);
export const printed = (kbd, q) => (LAYOUTS[kbd] ? Object.keys(LAYOUTS[kbd]).find((c) => LAYOUTS[kbd][c] === q) : q).toUpperCase();
