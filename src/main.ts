import './styles/main.css';
import { BY_ID } from './patterns';
import type { Pattern } from './core/types';
import { attachPreview, mountPlayer, type PlayerHandle } from './core/player';
import { allMd, copyText, patternMd, readingMd } from './core/markdown';
import { homeView, patternView, referencesView, type Mode } from './views';
import { homeMeta, patternMeta, refsMeta, SITE, type Meta } from './seo';

const app = document.getElementById('app')!;
let mode: Mode = 'gallery';
let cleanups: (() => void)[] = [];

function bindCopy(id: string, get: () => string) {
  const b = document.getElementById(id)!;
  b.onclick = () => void copyText(b, get());
}

function keep(p: PlayerHandle): PlayerHandle {
  cleanups.push(p.destroy);
  return p;
}

function setMeta(m: Meta) {
  document.title = m.title;
  document.querySelector('meta[name=description]')?.setAttribute('content', m.description);
  document.querySelector('link[rel=canonical]')?.setAttribute('href', SITE + m.path);
}

function renderHome() {
  setMeta(homeMeta());
  app.innerHTML = homeView(mode);
  app.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach((b) => (b.onclick = () => {
    mode = b.dataset.mode as Mode;
    route();
  }));
  app.querySelectorAll<HTMLElement>('.card').forEach((c) => cleanups.push(attachPreview(c, c.querySelector('svg')!, BY_ID[c.dataset.id!])));
  app.querySelectorAll<HTMLElement>('.stream').forEach((a) => keep(mountPlayer(a.querySelector('.player')!, BY_ID[a.dataset.id!])));
  bindCopy('copy-all', allMd);
}

function renderPattern(p: Pattern) {
  setMeta(patternMeta(p));
  app.innerHTML = patternView(p);
  const player = keep(mountPlayer(app.querySelector('.player')!, p));
  bindCopy('copy-md', () => patternMd(p));
  const onKey = (e: KeyboardEvent) => {
    const t = e.target as HTMLElement;
    if (e.metaKey || e.ctrlKey || e.altKey || t.matches('input')) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); player.next(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); player.back(); }
    else if (e.code === 'Space' && !t.closest('button, a, summary')) { e.preventDefault(); player.toggle(); }
    else if (e.key === 'Escape') nav('/');
  };
  window.addEventListener('keydown', onKey);
  cleanups.push(() => window.removeEventListener('keydown', onKey));
}

function renderReferences() {
  setMeta(refsMeta());
  app.innerHTML = referencesView();
  bindCopy('copy-refs', readingMd);
}

function nav(url: string) {
  history.pushState(null, '', url);
  route();
  window.scrollTo(0, 0);
}

/** Links shared before clean URLs existed (?c=…, ?p=references) keep working. */
function upgradeOldUrl() {
  const q = new URLSearchParams(location.search);
  const c = q.get('c');
  if (c && BY_ID[c]) history.replaceState(null, '', `/${c}`);
  else if (q.get('p') === 'references' || q.get('p') === 'reading') history.replaceState(null, '', '/references');
}

function route() {
  cleanups.forEach((f) => f());
  cleanups = [];
  const id = location.pathname.replace(/^\/|\/$|\.html$/g, '');
  if (BY_ID[id]) renderPattern(BY_ID[id]);
  else if (id === 'references') renderReferences();
  else if (id === '' || id === 'index') renderHome();
  // Anything else is the static 404 page: leave it as served.
}

document.addEventListener('click', (e) => {
  const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[data-nav]');
  if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  nav(a.getAttribute('href')!);
});
window.addEventListener('popstate', route);
upgradeOldUrl();
route();
