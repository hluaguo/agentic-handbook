/** Page markup as plain strings, shared by the browser and the prerender step. */
import { CHAPTERS, PATTERNS, readingList } from './patterns';
import type { Pattern } from './core/types';
import { esc } from './core/kit';
import { playerHtml } from './core/player';
import { frame, svgShell } from './core/svg';

export type Mode = 'gallery' | 'stream';

const COPY = (id: string) =>
  `<button type="button" class="link copy" id="${id}"><span class="c-idle">Copy as Markdown</span><span class="c-done">Copied</span><span class="c-fail">Copy failed</span></button>`;

const chapters = (body: (p: Pattern) => string, cls: string) =>
  CHAPTERS.map((c, i) => `<section class="chapter"><h2>${i + 1}. ${esc(c.title)}</h2><div class="${cls}">${PATTERNS.filter((p) => p.chapter === c.id).map(body).join('')}</div></section>`).join('');

export function homeView(mode: Mode): string {
  const tab = (m: string, l: string) => `<button type="button" class="link ${mode === m ? 'is-on' : ''}" data-mode="${m}">${l}</button>`;
  return `<div class="page gallery">
    <header class="site"><div><h1>Agentic Handbook</h1><p>${PATTERNS.length} animated diagrams of AI agent patterns.</p></div>
    <nav>${tab('gallery', 'Gallery')}${tab('stream', 'Play all')}<a class="link" href="/references" data-nav>References</a>${COPY('copy-all')}</nav></header>
    <main>${mode === 'gallery'
      ? chapters((p) => `<a class="card" href="/${p.id}" data-nav data-id="${p.id}"><span class="thumb">${svgShell(p.name, frame(p, p.preview, p.param?.value ?? 0))}</span><small>Figure ${p.fig}</small><h3>${esc(p.name)}</h3></a>`, 'grid')
      : chapters((p) => `<article class="stream" data-id="${p.id}"><a class="link" href="/${p.id}" data-nav>Figure ${p.fig}</a>${playerHtml(p, 'h3')}</article>`, 'list')}</main>
  </div>`;
}

const refItem = ({ ref }: { ref: { url: string; title: string; org: string } }) =>
  `<li><a href="${ref.url}" target="_blank" rel="noopener">${esc(ref.title)}</a><span>${esc(ref.org)}</span></li>`;

export function patternView(p: Pattern): string {
  const i = PATTERNS.indexOf(p);
  const arrow = (q: Pattern | undefined, dir: string, label: string) =>
    q ? `<a class="link arrow" href="/${q.id}" data-nav title="${esc(q.name)}" aria-label="${label}: ${esc(q.name)}">${dir}</a>` : `<span class="link arrow off" aria-hidden="true">${dir}</span>`;
  return `<div class="page focus">
    <nav class="top" aria-label="Pattern"><a class="link" href="/" data-nav>← Gallery</a>
      <span>${COPY('copy-md')}${arrow(PATTERNS[i - 1], '←', 'Previous')}<span class="num">${p.fig}</span>${arrow(PATTERNS[i + 1], '→', 'Next')}</span></nav>
    <main><article>${playerHtml(p)}
    <details class="more"><summary>Notes &amp; references</summary><div>
      <section class="note"><h2>Use when</h2><p>${esc(p.use)}</p></section>
      <section class="note"><h2>Avoid</h2><p>${esc(p.avoid)}</p></section>
      <pre><code>${esc(p.code)}</code></pre>
      <ul class="refs">${p.refs.map(refItem).join('')}</ul>
    </div></details></article></main>
  </div>`;
}

export function referencesView(): string {
  const all = readingList();
  const groups: [string, string[]][] = [['Articles', ['Article']], ['Guides & docs', ['Guide', 'Docs']], ['Papers', ['Paper']]];
  return `<div class="page focus"><nav class="top"><a class="link" href="/" data-nav>← Gallery</a><span>${COPY('copy-refs')}</span></nav>
    <main><h1 class="fig-title refs-title">References</h1>${groups
      .map(([t, kinds]) => `<section class="chapter"><h2>${esc(t)}</h2><ul class="refs">${all.filter((r) => kinds.includes(r.ref.kind)).map(refItem).join('')}</ul></section>`)
      .join('')}</main>
  </div>`;
}
