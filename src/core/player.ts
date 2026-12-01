import type { Pattern } from './types';
import { ease, esc } from './kit';
import { morph } from './morph';
import { frame, svgShell } from './svg';

export interface PlayerHandle {
  destroy: () => void;
  next: () => void;
  back: () => void;
  toggle: () => void;
}

const SVG_NS = 'http://www.w3.org/2000/svg';
const PLAY = `<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3.5 2.2v7.6a.5.5 0 0 0 .76.43l6.1-3.8a.5.5 0 0 0 0-.86l-6.1-3.8a.5.5 0 0 0-.76.43z"/></svg>`;
const PAUSE = `<svg viewBox="0 0 12 12" aria-hidden="true"><rect x="2.5" y="2" width="2.5" height="8" rx=".6"/><rect x="7" y="2" width="2.5" height="8" rx=".6"/></svg>`;
const STEP = `<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 2.2v7.6a.5.5 0 0 0 .76.43l5.1-3.8a.5.5 0 0 0 0-.86l-5.1-3.8A.5.5 0 0 0 2 2.2z"/><rect x="8.5" y="2" width="1.8" height="8" rx=".6"/></svg>`;

/** Seconds the figure holds still after each step, so the caption can be read. */
const HOLD = 2;
/** Seconds the finished figure rests before looping. */
const END = 3;

export const swatches = (p: Pattern) => p.legend.map(([kind, l]) => `<span><i class="sw sw-${kind}"></i>${esc(l)}</span>`).join('');

export function playerHtml(p: Pattern, tag: 'h1' | 'h3' = 'h1'): string {
  const par = p.param;
  const fmt = par?.format ?? String;
  return `<div class="player">
    <${tag} class="fig-title">${esc(p.name)}</${tag}>
    <div class="legend">${swatches(p)}</div>
    <figure><div class="stage-scroll"><div class="stage">${svgShell(`${p.name}. ${p.idea}`)}</div></div>
    <figcaption><ol class="caption" aria-live="polite">${p.steps.map((s) => `<li>${esc(s.text)}</li>`).join('')}</ol></figcaption></figure>
    <div class="controls">
      <button type="button" class="pp" data-act="play">${PLAY}</button>
      <button type="button" class="pp" data-act="next" aria-label="Next step" title="Next step">${STEP}</button>
      <input type="range" class="seek" min="0" max="1" step="0.0005" value="0" aria-label="Timeline">
    </div>
    <div class="param">${par ? `<label><span>${esc(par.label)}</span><input type="range" min="${par.min}" max="${par.max}" step="${par.step}" value="${par.value}"><output>${esc(fmt(par.value))}</output></label>` : ''}</div>
  </div>`;
}

export function mountPlayer(root: HTMLElement, p: Pattern): PlayerHandle {
  const N = p.steps.length;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const svg = root.querySelector<SVGSVGElement>('.stage svg')!;
  const caps = [...root.querySelectorAll<HTMLElement>('.caption li')];
  const playBtn = root.querySelector<HTMLButtonElement>('[data-act=play]')!;
  const nextBtn = root.querySelector<HTMLButtonElement>('[data-act=next]')!;
  const seek = root.querySelector<HTMLInputElement>('.seek')!;
  const slider = root.querySelector<HTMLInputElement>('.param input');
  const scratch = document.createElementNS(SVG_NS, 'svg');

  let param = p.param?.value ?? 0;
  let s = reduced ? p.preview : 0;
  let playing = !reduced;
  let hold = 0;
  let stopAt = Infinity; // set when stepping manually
  let glide: { from: number; to: number; t: number } | null = null;
  let visible = false;
  let raf = 0;
  let last = 0;
  let shown = -1;

  const stepOf = (v: number) => Math.max(0, Math.min(N - 1, Math.ceil(v - 1e-6) - 1));
  let cap = stepOf(s);

  const draw = () => {
    scratch.innerHTML = frame(p, s, param);
    morph(svg, scratch, true);
    seek.value = String(s / N);
    if (cap !== shown) {
      caps.forEach((c, i) => {
        c.classList.toggle('is-on', i === cap);
        c.setAttribute('aria-hidden', String(i !== cap));
      });
      shown = cap;
    }
  };
  const ui = () => {
    const on = playing || glide !== null;
    if (playBtn.dataset.on !== String(on)) {
      playBtn.dataset.on = String(on);
      playBtn.innerHTML = on ? PAUSE : PLAY;
      playBtn.setAttribute('aria-label', on ? 'Pause' : 'Play');
    }
  };
  const kick = () => {
    if (raf || !visible || (!playing && !glide)) return;
    last = performance.now();
    raf = requestAnimationFrame(tick);
  };
  function tick(now: number) {
    raf = 0;
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    if (glide) {
      glide.t = Math.min(1, glide.t + dt / 0.5);
      s = glide.from + (glide.to - glide.from) * ease(glide.t);
      if (glide.t >= 1) {
        s = glide.to;
        glide = null;
        playing = true;
      }
      draw();
    } else if (hold > 0) {
      hold -= dt;
      if (hold <= 0) {
        if (s >= N - 1e-6) {
          cap = 0;
          glide = { from: s, to: 0, t: 0 };
        } else cap = Math.min(N - 1, Math.round(s));
        draw();
      }
    } else if (playing) {
      const i = Math.min(N - 1, Math.floor(s + 1e-6));
      cap = i;
      s = Math.min(i + 1, s + dt / p.steps[i].dur);
      if (s >= i + 1 - 1e-6) {
        s = i + 1;
        if (s >= stopAt - 1e-6) {
          playing = false;
          stopAt = Infinity;
        } else hold = s >= N ? END : HOLD;
      }
      draw();
    }
    ui();
    if (visible && (playing || glide)) raf = requestAnimationFrame(tick);
  }

  /** Glide to the start of step i, play it once, then wait. */
  const go = (i: number) => {
    const to = (i + N) % N;
    cap = to;
    hold = 0;
    if (reduced) {
      s = to + 1;
      draw();
      return;
    }
    playing = false;
    stopAt = to + 1;
    if (Math.abs(s - to) < 0.002) {
      s = to;
      playing = true;
    } else glide = { from: s, to, t: 0 };
    draw();
    ui();
    kick();
  };
  const next = () => go(cap + 1);
  const back = () => go(cap - 1);
  const toggle = () => {
    stopAt = Infinity;
    if (playing || glide) {
      playing = false;
      glide = null;
    } else {
      playing = true;
      if (s >= N - 1e-6) {
        cap = 0;
        hold = 0;
        glide = { from: s, to: 0, t: 0 };
      }
    }
    ui();
    kick();
  };

  playBtn.onclick = toggle;
  nextBtn.onclick = next;
  seek.oninput = () => {
    playing = false;
    glide = null;
    hold = 0;
    stopAt = Infinity;
    s = seek.valueAsNumber * N;
    cap = stepOf(s);
    draw();
    ui();
  };
  if (slider && p.param) {
    const out = root.querySelector<HTMLElement>('.param output')!;
    const fmt = p.param.format ?? String;
    slider.oninput = () => {
      param = slider.valueAsNumber;
      out.textContent = fmt(param);
      draw();
    };
  }
  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible) kick();
    else if (raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  }, { threshold: 0.1 });
  io.observe(root);
  draw();
  ui();

  return {
    destroy: () => {
      visible = false;
      io.disconnect();
      if (raf) cancelAnimationFrame(raf);
    },
    next, back, toggle,
  };
}

/** Plays the figure once while a gallery card is hovered or focused. */
export function attachPreview(card: HTMLElement, svg: SVGSVGElement, p: Pattern): () => void {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};
  const scratch = document.createElementNS(SVG_NS, 'svg');
  const N = p.steps.length;
  let raf = 0, s = 0, last = 0, on = false;
  const put = (v: number) => {
    scratch.innerHTML = frame(p, v, p.param?.value ?? 0);
    morph(svg, scratch, true);
  };
  const tick = (now: number) => {
    if (!on) return;
    const i = Math.min(N - 1, Math.floor(s + 1e-6));
    s = Math.min(N, s + Math.min(0.05, (now - last) / 1000) / p.steps[i].dur);
    last = now;
    put(s);
    if (s < N) raf = requestAnimationFrame(tick);
  };
  const start = () => {
    if (on) return;
    on = true;
    s = 0;
    last = performance.now();
    raf = requestAnimationFrame(tick);
  };
  const stop = () => {
    on = false;
    cancelAnimationFrame(raf);
    put(p.preview);
  };
  card.addEventListener('pointerenter', start);
  card.addEventListener('pointerleave', stop);
  card.addEventListener('focus', start);
  card.addEventListener('blur', stop);
  return () => {
    on = false;
    cancelAnimationFrame(raf);
  };
}
