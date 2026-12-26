/*
 * 타자 연습의 틀: 쪽 셋(練習·字庫·統計 같은 것), 단계 고르기, 맨 아래 줄의 설정.
 * 방식마다 다른 말은 화면(index.html)과 부르는 쪽에서 준다.
 */
export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];

/** 쪽: <nav> 의 단추 data-tab 과 <section data-page>. open(이름) 은 그 쪽을 열 때마다 */
export function tabs(open) {
  const go = (name) => {
    for (const s of $$('[data-page]')) s.hidden = s.dataset.page !== name;
    for (const b of $$('[data-tab]')) { b.classList.toggle('active', b.dataset.tab === name); b.setAttribute('aria-current', b.dataset.tab === name); }
    document.body.dataset.at = name;
    open(name);
  };
  for (const b of $$('[data-tab]')) b.onclick = () => { b.blur(); go(b.dataset.tab); };
  return go;
}

/** 눌러서 여닫는 것. 바깥을 누르거나 Esc 면 닫힌다 */
export function popover(btn, panel) {
  const set = (on) => { panel.hidden = !on; btn.setAttribute('aria-expanded', on); };
  btn.addEventListener('click', () => { set(panel.hidden); btn.blur(); });
  document.addEventListener('pointerdown', (e) => { if (!panel.hidden && !panel.contains(e.target) && !btn.contains(e.target)) set(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') set(false); });
  return set;
}

/** 단계: 한 줄 (이름 …… 익힌 수 / 모두) 과, 누르면 펼쳐지는 모든 단계. 다 익히면 #onward 가 나타난다. list() → [{ name, note, done, all }] */
export function stages({ list, now, pick }) {
  const btn = $('#stage'), panel = $('#stages'), onward = $('#onward');
  const set = popover(btn, panel);
  const row = (s) => `<span class="nm">${s.name}${s.note ? ` <small>${s.note}</small>` : ''}</span><i></i><span class="ct">${s.done} / ${s.all}</span>`;
  const draw = () => {
    const all = list(), at = now();
    onward.hidden = all[at].done < all[at].all || at === all.length - 1;
    btn.innerHTML = `${row(all[at])}<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2 3.5 5 6.5 8 3.5"/></svg>`;
    panel.innerHTML = all.map((s, k) => `<button type="button" value="${k}"${k === at ? ' class="selected" aria-current="true"' : ''}>${row(s)}</button>`).join('');
  };
  onward.onclick = () => { onward.blur(); pick(now() + 1); draw(); };
  panel.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { set(false); pick(+b.value); draw(); } });
  return draw;
}

/** 이어 붙인 칸 (house.css 의 .seg): value 로 고른다 */
export function seg(el, get, set) {
  const mark = () => $$('button', el).forEach((b) => { b.classList.toggle('active', b.value === String(get())); b.setAttribute('aria-pressed', b.value === String(get())); });
  el.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { b.blur(); set(b.value); mark(); } });
  mark();
  return mark;
}

/** 그 화면에서 글자판을 받을 때인가 */
export const typing = (e) => document.body.dataset.at === 'practice' && !e.metaKey && !e.ctrlKey && !e.altKey && !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);

/** 가로 막대 표: [[이름, 값, 글]] */
export function bars(rows) {
  const top = Math.max(1, ...rows.map((r) => r[1]));
  return rows.map(([t, v, s]) => `<div class="bar" style="--v:${v / top}"><span>${t}</span><i></i><b>${s ?? v}</b></div>`).join('');
}

/** 나중에 그릴 漢字를 TypeSquare 가 미리 받게 한다 (처음에 문서에 있던 글자만 받아 온다) */
export function glyphs(text) {
  const d = document.createElement('div');
  d.className = 'ts-glyphs';
  d.setAttribute('aria-hidden', 'true');
  d.innerHTML = [...'gbm'].map((k) => `<span class="${k}">${[...new Set(text)].join('')}</span>`).join('');
  document.body.append(d);
  window.Ts?.loadFont?.();
}
