/*
 * 낱글자를 보고 부호를 떠올려 치는 연습 (倉頡, 速成). 글자마다 기억한다.
 * 부호의 길이만큼 빈칸을 두고, 다 채우면 저절로 맞춰 본다. 틀리면 바른 부호를 보고 한 번 더 친다.
 *
 * method: { id, stages: [{ name, note, items }], code(글자) → 'abc' }
 */
import { memory, now, KNOWN } from './memory.js';

export function recall(method, { draw }) {
  const mem = memory(method.id), { m } = mem;
  const G = { method, m, char: '', code: '', typed: '', state: 'ask', hint: false };   // state: ask 묻는 중 · right 맞음 · fix 틀려서 다시 치는 중
  const again = [];              // 이번에 틀린 것: [몇 걸음 뒤, 글자]
  let step = 0, timer = 0;
  const stage = () => method.stages[Math.min(m.stage, method.stages.length - 1)];

  /** 다음 글자: 방금 틀린 것 → 때가 된 것 → 이 단계의 새 글자 → 가장 먼저 돌아올 것 */
  function choose() {
    step++;
    const k = again.findIndex(([at, c]) => at <= step && c !== G.char);
    if (k >= 0) return again.splice(k, 1)[0][1];
    const t = now(), due = [];
    for (const c in m.items) if (c !== G.char && m.items[c][1] <= t && !again.some((a) => a[1] === c)) due.push(c);
    const { items, mixed } = stage();
    const fresh = items.filter((c) => !m.items[c] && c !== G.char);
    if (due.length && (!fresh.length || Math.random() < .7)) return due.sort((a, b) => m.items[a][1] - m.items[b][1])[0];
    if (fresh.length) return mixed ? fresh[(Math.random() * fresh.length) | 0] : fresh[0];
    if (again.length) return again.shift()[1];
    return items.filter((c) => c !== G.char).sort((a, b) => m.items[a][1] - m.items[b][1])[0] || items[0];
  }
  function load(c) {
    clearTimeout(timer);
    Object.assign(G, { char: c, code: method.code(c), typed: '', state: 'ask', hint: false });
    draw(G);
  }
  const next = () => load(choose());

  return Object.assign(G, {
    next, load,
    /** 다른 방식으로 옮겨 갈 때 */
    pause() { clearTimeout(timer); mem.save(); },
    skip() { m.streak = 0; mem.save(); next(); },
    reveal() { if (G.state === 'ask') { G.hint = !G.hint; if (G.hint) G.helped = G.char; draw(G); } },
    type(k) {
      if (G.state === 'right') return next();   // 아직 보지 못한 글자에 치지 않게
      if (G.typed.length >= G.code.length) return;
      G.typed += k;
      if (G.typed.length < G.code.length) return draw(G);
      const ok = G.typed === G.code;
      if (G.state === 'ask') { mem.tick(ok); mem.box(G.char, ok, G.helped === G.char); if (!ok) again.push([step + 4, G.char]); }
      if (ok) { G.state = 'right'; draw(G); timer = setTimeout(next, 650); return; }
      G.state = 'fix';
      draw(G, true);
      timer = setTimeout(() => { G.typed = ''; draw(G); }, 700);
    },
    erase() { if (G.state !== 'right' && G.typed.length < G.code.length) { G.typed = G.typed.slice(0, -1); draw(G); } },
    /** 단계마다 한 번이라도 맞힌 글자의 수 */
    progress: () => method.stages.map((s) => ({ name: s.name, note: s.note, all: s.items.length, done: s.items.reduce((n, c) => n + (m.items[c]?.[2] ? 1 : 0), 0) })),
    setStage(k) { m.stage = k; mem.save(); next(); },
    known: (c) => (m.items[c]?.[0] ?? -1) >= KNOWN,
  });
}
