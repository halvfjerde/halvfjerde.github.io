/*
 * 말을 보고 이어서 치는 연습 (イズミ30×3). 낱말이 아니라 한 자 한 자를 기억해, 서툰 자가 든 말을 더 자주 낸다.
 *
 * method: {
 *   id, chord: { か: { k: 키, l: 층 } },
 *   stages: [{ name, note, units: 새로 배우는 자, words: [[보이는 말, 치는 말]] }]   words 는 이 단계까지 배운 자로만 된 것
 * }
 * 층 0 은 그냥, 1·2 는 엄지를 누른 채. 층이 바뀌는 자리마다 걸린 때를 따로 센다.
 */
import { memory } from './memory.js';

export const FULL = 4;           // 이만큼 이어 맞히면 익힌 자로 친다
const SLOW = 2500;               // 이보다 오래 쉰 것은 셈에 넣지 않는다 (ms)
export const TURNS = ['base', 'press', 'hold', 'release', 'swap'];
const turn = (a, b) => (a === b ? (a ? 'hold' : 'base') : !a ? 'press' : !b ? 'release' : 'swap');

export function flow(method, { draw, wrong }) {
  const mem = memory(method.id, { turns: {}, slip: { key: 0, layer: 0, tap: 0 }, hint: 0 }), { m } = mem;
  const G = { method, m, line: [], at: 0, miss: false, pace: [] };
  let last = 0, before = null, recent = [];
  const stage = () => method.stages[Math.min(m.stage, method.stages.length - 1)];
  const power = (u) => m.items[u]?.[0] ?? 0;         // 자마다 [힘 0–6, 평균 ms, 맞힘, 틀림]

  function choose() {
    const s = stage(), pool = s.words.filter((w) => !recent.includes(w[1]));
    const list = pool.length ? pool : s.words;
    const weigh = ([, k]) => { let v = 0; for (const u of k) v += (s.units.includes(u) ? 1.6 : .5) * (7 - power(u)) ** 1.5; return v / k.length + .2; };
    const w = list.map(weigh);
    let r = Math.random() * w.reduce((a, b) => a + b, 0), i = 0;
    while (i < list.length - 1 && (r -= w[i]) > 0) i++;
    recent.push(list[i][1]);
    recent = recent.slice(-Math.min(12, (s.words.length / 2) | 0));
    return list[i];
  }
  const fill = () => { while (G.line.length < 3) G.line.push(choose()); };
  const unit = () => G.line[0][1][G.at];
  function restart() { G.line = []; G.at = 0; G.miss = false; last = 0; before = null; recent = []; fill(); draw(G); }

  return Object.assign(G, {
    restart, unit,
    want: () => method.chord[unit()],
    /** tapped: 바로 앞에 엄지 키를 짧게 눌렀다 떼었는가 */
    press(k, l, tapped) {
      const u = unit(), c = method.chord[u], t = performance.now();
      const it = m.items[u] ||= [0, 0, 0, 0];
      if (c.k !== k || c.l !== l) {
        if (!G.miss) {
          it[0] = Math.max(0, it[0] - 2);
          it[3]++;
          mem.tick(false);
          m.slip[c.k !== k ? 'key' : tapped && !l ? 'tap' : 'layer']++;
        }
        G.miss = true;
        last = 0;
        wrong(k, l);
        return draw(G);
      }
      const ms = t - last;
      if (last && ms < SLOW) {
        it[1] = it[1] ? it[1] * .8 + ms * .2 : ms;
        const a = m.turns[turn(before, l)] ||= [0, 0];
        a[0] += ms; a[1]++;
        G.pace.push(ms);
        if (G.pace.length > 60) G.pace.shift();
      }
      if (!G.miss) { it[0] = Math.min(6, it[0] + 1); it[2]++; mem.tick(true); }
      G.miss = false;
      last = t;
      before = l;
      if (++G.at >= G.line[0][1].length) { G.line.shift(); G.at = 0; fill(); }
      draw(G, true);
    },
    skip() { G.line.shift(); G.at = 0; G.miss = false; last = 0; fill(); draw(G); },
    speed: () => (G.pace.length < 8 ? 0 : Math.round(60000 / (G.pace.reduce((a, b) => a + b, 0) / G.pace.length))),
    progress: () => method.stages.map((s) => ({ name: s.name, note: s.note, all: s.units.length, done: s.units.filter((u) => power(u) >= FULL).length })),
    setStage(k) { m.stage = k; mem.save(); restart(); },
    save: mem.save,
  });
}
