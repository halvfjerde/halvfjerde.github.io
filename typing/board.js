/*
 * 타자 연습의 자판: 그리기, 불 켜기, 손가락으로 누르기.
 *   rows: [[{ id, html }]]   thumbs: [{ id, html }] (엄지로 누르고 있는 키)
 *   onKey(id), onThumb(id, down)
 */
export function board(el, { rows, thumbs = [], label = '', onKey = null, onThumb = null }) {
  const key = (k) => (k ? `<button type="button" tabindex="-1" class="key ${k.cls || ''}" data-key="${k.id}"${k.off ? ' disabled' : ''}>${k.html}</button>` : '<span class="key none"></span>');
  el.classList.add('keys');
  if (label) el.setAttribute('aria-label', label);
  el.innerHTML = rows.map((r) => `<div class="krow">${r.map(key).join('')}</div>`).join('')
    + (thumbs.length ? `<div class="krow thumbs">${thumbs.map((t) => `<button type="button" tabindex="-1" class="key thumb" data-thumb="${t.id}">${t.html}</button>`).join('')}</div>` : '');
  const find = (id) => el.querySelector(`[data-key="${id}"]`), thumb = (id) => el.querySelector(`[data-thumb="${id}"]`);

  // 같은 자리에 다시 그릴 수 있으므로 (배열을 바꿀 때) 듣는 이는 하나만 둔다
  el.onpointerdown = !onKey ? null : (e) => {
    const k = e.target.closest('[data-key]'), t = e.target.closest('[data-thumb]');
    if (!k && !t) return;
    e.preventDefault();
    if (k) return k.disabled || onKey(k.dataset.key);
    onThumb(t.dataset.thumb, true);
    const up = (u) => { if (u.pointerId !== e.pointerId) return; onThumb(t.dataset.thumb, false); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); };
    addEventListener('pointerup', up);
    addEventListener('pointercancel', up);
  };
  el.oncontextmenu = (e) => e.preventDefault();

  return {
    /** 누를 키에 불을 켠다 */
    light(keys = [], hold = []) {
      for (const x of el.querySelectorAll('.lit')) x.classList.remove('lit');
      for (const k of keys) find(k)?.classList.add('lit');
      for (const t of hold) thumb(t)?.classList.add('lit');
    },
    /** 방금 누른 키: ok 면 옅게, 아니면 붉게 잠깐 */
    flash(id, ok = true) {
      const k = find(id);
      if (!k) return;
      k.classList.remove('hit', 'miss');
      void k.offsetWidth;
      k.classList.add(ok ? 'hit' : 'miss');
    },
    held(id, on) { thumb(id)?.classList.toggle('held', on); },
    layer(n) { el.dataset.layer = n; },
  };
}
