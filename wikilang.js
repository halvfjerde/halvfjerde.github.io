/*
 * 위키 도구 셋(e.halv.kr, t.halv.kr, e.halv.kr/m2m/)의 말: 한국어와 일본어.
 * 고른 말은 .halv.kr 쿠키 halv-lang 에 두어 주소가 달라도 따라간다 (halv.kr, q.halv.kr 도 같은 값).
 * 차례: 주소의 ?lang= → 쿠키 → 이 주소의 저장소 → 브라우저 (ja 면 일본어, 아니면 한국어).
 * 화면의 글은 한국어가 원문이고, 도구마다 { '한국어': '日本語' } 표 하나를 둔다.
 *   WL.t('{n}행', { n })  한국어면 원문 그대로
 *   WL.apply(el)          처음부터 적혀 있는 글과 title·data-tip·aria-label·placeholder
 *   [data-tr]             꾸밈(<code> 등)이 섞인 문단은 글자만 이어 붙인 것이 표의 왼쪽, 오른쪽은 HTML
 * 바꾸면 세 도구에서 ?v= 를 올린다.
 */
(function () {
  'use strict';
  var KEY = 'halv-lang', ok = function (v) { return v === 'ko' || v === 'ja'; };
  function fromCookie() { var m = /(?:^|;\s*)halv-lang=(ko|ja)\b/.exec(document.cookie); return m && m[1]; }
  function save(v) {
    var shared = /(^|\.)halv\.kr$/.test(location.hostname) ? '; domain=.halv.kr' : '';
    document.cookie = KEY + '=' + v + shared + '; path=/; max-age=31536000; SameSite=Lax';
    try { localStorage.setItem(KEY, v); } catch (e) { /* 저장할 수 없는 환경 */ }
  }
  var q = new URLSearchParams(location.search), lang = q.get('lang'), stored = null;
  try { stored = localStorage.getItem(KEY); } catch (e) { /* 없음 */ }
  if (ok(lang)) {
    q.delete('lang');
    history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '') + location.hash);
    save(lang);
  } else {
    lang = fromCookie() || stored;
    if (ok(lang)) save(lang);
    else lang = /^ja\b/i.test(navigator.language || '') ? 'ja' : 'ko';
  }
  document.documentElement.lang = lang;

  var dict = Object.create(null), norm = function (s) { return String(s).replace(/\s+/g, ' ').trim(); };
  function t(s, vars) {
    var k = lang === 'ja' ? (dict[s] != null ? s : norm(s)) : s, o = lang === 'ja' && dict[k] != null ? dict[k] : s;
    return vars ? o.replace(/\{(\w+)\}/g, function (m, k) { return k in vars ? vars[k] : m; }) : o;
  }
  var ATTRS = ['title', 'data-tip', 'aria-label', 'placeholder'];
  function apply(root) {
    if (lang !== 'ja') return;
    var all = [root].concat(Array.prototype.slice.call(root.querySelectorAll('*')));
    all.forEach(function (el) {
      if (el.hasAttribute('data-tr')) { var k = norm(el.textContent); if (dict[k] != null) el.innerHTML = dict[k]; }
      ATTRS.forEach(function (a) { var v = el.getAttribute(a); if (v != null && dict[norm(v)] != null) el.setAttribute(a, dict[norm(v)]); });
    });
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), n;
    while ((n = w.nextNode())) {
      if (/^(SCRIPT|STYLE|TEXTAREA)$/.test(n.parentNode.nodeName)) continue;
      var key = norm(n.data);
      if (key && dict[key] != null) n.data = /^\s*/.exec(n.data)[0] + dict[key] + /\s*$/.exec(n.data)[0];
    }
  }

  var WL = window.WL = {
    lang: lang,
    t: t,
    add: function (table) { for (var k in table) dict[k] = table[k]; },
    apply: apply,
    before: [],   // 말을 바꾸기(다시 읽기) 전에 할 일
    /* 쪽의 글을 옮기고 띠에 말 바꾸는 단추를 둔다. 본문의 스크립트보다 먼저 부른다 */
    page: function () {
      apply(document.body);
      if (lang === 'ja' && dict[document.title] != null) document.title = dict[document.title];
      var side = document.querySelector('.mast .side'); if (!side) return;
      var box = document.createElement('div'), b = document.createElement('button'), to = lang === 'ja' ? 'ko' : 'ja';
      box.className = 'leadbox'; b.type = 'button'; b.className = 'lang-toggle'; b.lang = to;
      b.textContent = to === 'ja' ? '日本語' : '한국어';
      b.setAttribute('aria-label', '언어 바꾸기 / 言語の切り替え');
      b.addEventListener('click', function () { WL.before.forEach(function (f) { f(); }); save(to); location.reload(); });
      side.replaceWith(box); box.append(side, b);
    }
  };
})();
