# Repo quick-start for AI coding agents

Static GitHub Pages site for https://halv.kr (custom domain via `CNAME`). No build system, no package.json, no tests.
Deploy = push to `main`.

## What is here
- `index.html`: the home page, a bio and portfolio page in Korean and Japanese. One file with inline CSS and JS.
- Small tools, each a self-contained page: `curlybrace/`, `jun/`, `cangjie/`, `m2m/`, `rsvp/`.
- `csv/`: retirement notice only. `games/`, `timetable/`: forwarding pages only (the real sites are the repos
  `games` → g.halv.kr and `timetable` → t.halv.kr).
- `fonts/sans/` (Halv Sans = Alegreya Sans, OFL) and `fonts/un/` (UnBatang/UnDotum, GPL-2) are also loaded by other
  halv.kr sites. Change them with care.
- `stylesheet.css`, `top_script.js`, `bottom_script.js` are legacy files that no page loads.
- New small tools go to `halv.kr/<name>/` as a subdirectory here.

## Preview
```bash
python3 -m http.server 8000
```
Check desktop and mobile widths, both languages (`?lang=ko`, `?lang=ja`), and light and dark mode.

## Home page (`index.html`)
Normal scrolling page: sticky header, greeting, then sections 소개, 작업, 소속, 역량, 연락
(`#about`, `#work`, `#roles`, `#skills`, `#contact`). Each section is `.sec` with the title in `.sec-head` and
the content in `.sec-body`, which holds `.group`s with an `h3.group-title`.

### Languages
- Every visible string exists twice: `<span data-l="ko">…</span><span data-l="ja">…</span>`. CSS hides the other
  language via `html[data-lang]`. Add both when adding text.
- The choice comes from `?lang=`, then `localStorage` key `halv-lang`, then the browser language.
- Korean text uses `word-break: keep-all`; Japanese uses `normal` with `line-break: strict`.

### CSS
- Tokens at the top of the `<style>` block. One block per component, no stacked overrides.
- Spacing only from `--s-1` … `--s-8`; type sizes only from `--t-*`.
- Fonts are the same two stacks as b.halv.kr, d.halv.kr and `rsvp/`. `--font` (gothic: Halv Sans, IshiiGothic via
  TypeSquare, UnDotum) for headings, the hero title and subtitle, bold text, lists and UI; `--font-mincho`
  (Newsreader, IshiiMincho Old via TypeSquare, UnBatang) for paragraphs. TypeSquare only serves halv.kr and only
  fetches visible characters, so `setLang()` calls `Ts.loadFont()` after switching language.
- Text at weight 600 or more uses `--font-bold` ("Halv Sans B", "IshiiGothic B", UnDotum…), never IshiiGothic R,
  which has one weight and would be faux-bolded. Add new bold components to that `:is(…)` list.

### Colour (deliberate decisions, keep them)
- Lightness and chroma are shared with b.halv.kr and d.halv.kr: `--accent-l` / `--accent-c`
  = 0.56 / 0.10 (light), 0.78 / 0.085 (dark).
- `--accent` (hue 141): text and link green.
- `--halv-mark` (hue 127, the hue of #81B11F): symbol-colour marks inside the content (swatch, language bars,
  rules).
- The raw symbol colour `--halv` (#81B11F) is used only for the square beside `halvfjerde` in the header.

### List rows
```html
<a class="row" style="--h: 212" href="/rsvp/" target="_blank" rel="noopener">
  <span class="row-name">Name <small>gloss</small></span><span class="row-lead"></span>
  <span class="row-desc"><span data-l="ko">설명</span><span data-l="ja">説明</span></span>
</a>
```
- Each row has a coloured square. A row sets only its OKLCH hue in `--h`; the owner chooses a colour and only its
  hue is used. An achromatic colour (grey) sets `--row-c: 0` as well.
- The hover colour follows the row's colour.
- `.row-desc` is optional; leave it out when the name says enough. Keep descriptions short.
- Rows in 소속 have a `<span class="row-year">` before the name (empty if there is no year).
- Non-link rows are `<div class="row">` (no arrow, no hover).

## Content rules
- Never invent words, names or examples in the owner's constructed languages.
- Do not publish the owner's email address.
