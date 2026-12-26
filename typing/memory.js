/*
 * 타자 연습의 기억: 브라우저에 남는다 (localStorage 의 typing.<방식>).
 * 글자마다 상자 하나 (라이트너): 맞히면 다음 상자로 가서 더 오래 뒤에, 틀리면 첫 상자로 돌아가 곧바로 다시 나온다.
 */
const MIN = 60e3, DAY = 1440;
export const GAPS = [0, 10, DAY, 3 * DAY, 8 * DAY, 20 * DAY, 50 * DAY];   // 상자마다 다시 나오기까지 (분)
export const KNOWN = 3;                                                  // 이 상자부터 익힌 것으로 친다 (하루를 넘겨 다시 맞힌 것)
export const now = () => Math.floor(Date.now() / MIN);
const today = () => new Date().toLocaleDateString('sv');

export const read = (k, or) => { try { return JSON.parse(localStorage.getItem(k)) ?? or; } catch { return or; } };
export const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* 저장하지 못해도 연습은 된다 */ } };

export function memory(id, extra = {}) {
  const key = `typing.${id}`;
  const m = { stage: 0, items: {}, right: 0, wrong: 0, streak: 0, day: '', count: 0, ...extra, ...read(key, {}) };
  let timer = 0;
  const flush = () => { clearTimeout(timer); timer = 0; write(key, m); };
  const save = () => { timer ||= setTimeout(flush, 400); };
  addEventListener('pagehide', () => timer && flush());
  document.addEventListener('visibilitychange', () => document.hidden && timer && flush());
  /** 오늘 한 수 */
  const roll = () => { if (m.day !== today()) { m.day = today(); m.count = 0; } };
  roll();
  return {
    m, save,
    tick(ok) { roll(); if (ok) { m.right++; m.count++; m.streak++; } else { m.wrong++; m.streak = 0; } save(); },
    /** 상자 옮기기. item: [상자, 다시 나올 때, 맞힘, 틀림]. helped: 답을 보고 친 것은 한 칸만 */
    box(k, ok, helped) {
      const it = m.items[k] || [0, 0, 0, 0], fresh = !it[2] && !it[3];
      if (ok) { it[2]++; it[0] = helped ? Math.max(1, it[0]) : Math.min(GAPS.length - 1, it[0] + (fresh ? 2 : 1)); } else { it[3]++; it[0] = 0; }
      it[1] = now() + GAPS[it[0]];
      m.items[k] = it;
      save();
    },
  };
}
