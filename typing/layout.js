/*
 * 키에 찍힌 글자를 저절로 알아낸다. 부호는 자리(e.code)로 받으므로 배열이 무엇이든 틀리지 않고, 여기서 정하는 것은 보여 줄 글자뿐이다.
 * Chromium 은 처음부터 알려 주고(getLayoutMap), 다른 브라우저는 누르는 키를 보고 배운다. 알아낸 것은 다음에 올 때를 위해 남긴다.
 * 자리의 이름은 QWERTY 의 글자다: 'a' = KeyA 의 자리.
 */
import { read, write } from './memory.js';

const SEATS = [...'qwertyuiopasdfghjklzxcvbnm'];
const KNOWN = {
  qwerty: 'qwertyuiopasdfghjklzxcvbnm',
  colemak: 'qwfpgjluy;arstdhneizxcvbkm',
  dvorak: "',.pyfgcrlaoeuidhtn;qjkxbm",
  azerty: 'azertyuiopqsdfghjklwxcvbn,',
  qwertz: 'qwertzuiopasdfghjklyxcvbnm',
};
const of = (name, q) => KNOWN[name][SEATS.indexOf(q)];

export function layout(change) {
  const old = read('typing.kbd', 'qwerty');
  let { base = 'qwerty', seen = {} } = typeof old === 'string' ? { base: old } : old;
  if (!KNOWN[base]) base = 'qwerty';

  /** 본 것과 가장 많이 맞는 배열을 바탕으로 삼는다. 비기면 지금 것 */
  function settle() {
    const fit = (name) => Object.keys(seen).filter((q) => of(name, q) === seen[q]).length;
    for (const name in KNOWN) if (fit(name) > fit(base)) base = name;
    write('typing.kbd', { base, seen });
    change();
  }
  const latin = (c) => /^[a-z;',.]$/.test(c);
  navigator.keyboard?.getLayoutMap?.().then((map) => {
    const all = SEATS.map((q) => [q, map.get(`Key${q.toUpperCase()}`)]).filter(([, c]) => c && latin(c));
    if (all.length) { seen = Object.fromEntries(all); settle(); }
  }).catch(() => { /* 막힌 곳에서는 누르는 키로 배운다 */ });

  return {
    label: (q) => (seen[q] || of(base, q)).toUpperCase(),
    /** 누른 키의 자리. 겸해서 찍힌 글자를 배운다. 자리를 알려 주지 않는 자판(휴대전화)은 글자대로 */
    seat(e) {
      const c = e.key.length === 1 ? e.key.toLowerCase() : '';
      const q = /^Key[A-Z]$/.test(e.code) ? e.code[3].toLowerCase() : '';
      if (!q) return !e.code && /^[a-z]$/.test(c) ? c : undefined;
      if (latin(c) && !e.shiftKey && seen[q] !== c) {
        if (seen[q]) seen = {};      // 같은 키에서 다른 글자가 나왔으면 배열을 바꾼 것이다
        seen[q] = c;
        settle();
      }
      return q;
    },
  };
}
