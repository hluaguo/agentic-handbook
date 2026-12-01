/**
 * Layout checker. Renders every figure in headless Chromium across many frames and fails on:
 *  - text touching other text            - text outside the canvas
 *  - a line or moving dot crossing text  - text too close to the edge of its box
 *  - a jump: anything that moves or fades abruptly between neighbouring 60 fps frames
 * Usage: npm run check:figures [-- pattern-id]   (needs bun and Google Chrome)
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { chromium } from 'playwright-core';

const root = path.resolve(import.meta.dirname, '..');
const dir = mkdtempSync(path.join(tmpdir(), 'figlint-'));
writeFileSync(path.join(dir, 'e.ts'), `import {PATTERNS} from '${root}/src/patterns/index.ts'; import {frame} from '${root}/src/core/svg.ts'; Object.assign(window,{PATTERNS,frame});`);
execFileSync('bun', ['build', path.join(dir, 'e.ts'), '--outfile', path.join(dir, 'e.js'), '--target', 'browser']);
const only = process.argv.slice(2).find((a) => !a.startsWith('--'));

const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1000, height: 460 } });
await page.setContent(`<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&family=IBM+Plex+Sans:wght@400;500;600;700&display=block"><style>body{margin:0;font-family:'IBM Plex Sans'}</style><svg id="s" width="960" height="420" viewBox="0 0 960 420"></svg><p style="font:600 16px 'IBM Plex Sans'">a<b>b</b></p><p style="font:500 16px 'IBM Plex Mono'">a</p>`, { waitUntil: 'networkidle' });
await page.addScriptTag({ content: readFileSync(path.join(dir, 'e.js'), 'utf8') });
await page.evaluate(() => document.fonts.ready);

const res = await page.evaluate((only) => {
  const svg = document.getElementById('s');
  const out = new Map();
  const add = (id, kind, msg, s) => { const key = `${id} | ${kind} | ${msg}`; if (!out.has(key)) out.set(key, []); out.get(key).push(+s.toFixed(2)); };
  let frames = 0;
  const effOp = (el) => { let o = 1; for (let e = el; e && e !== svg; e = e.parentNode) o *= +(e.getAttribute('opacity') ?? 1); return o; };
  for (const p of window.PATTERNS) {
    if (only && p.id !== only) continue;
    const params = p.param ? [...new Set([p.param.min, p.param.value, p.param.max])] : [0];
    for (const par of params) {
      for (let f = 0; f <= p.steps.length * 25; f++) {
        const s = f / 25;
        frames++;
        const html = window.frame(p, s, par);
        if (/NaN|undefined|Infinity/.test(html)) add(p.id, 'BAD VALUE', html.match(/.{30}(NaN|undefined|Infinity).{10}/)?.[0] ?? '', s);
        svg.innerHTML = html;
        const els = [...svg.querySelectorAll('text,rect,circle,path,line')];
        const info = els.map((el, i) => {
          const b = el.getBBox(); const m = el.getCTM().multiply ? el.getCTM() : null;
          const r = { x: b.x * m.a + b.y * m.c + m.e, y: b.x * m.b + b.y * m.d + m.f, w: b.width, h: b.height };
          if (Math.abs(m.b) > 0.01) { const q = el.getBoundingClientRect(); const o = svg.getBoundingClientRect(); r.x = q.x - o.x; r.y = q.y - o.y; r.w = q.width; r.h = q.height; }
          const fill = el.getAttribute('fill'); const stroke = el.getAttribute('stroke');
          return { el, i, tag: el.tagName, r, op: effOp(el), fill: fill && fill !== 'none', stroke: stroke && stroke !== 'none', m };
        });
        const texts = info.filter((x) => x.tag === 'text' && x.op > 0.2 && x.el.textContent.trim());
        for (const t of texts) { const fs = +t.el.getAttribute('font-size'); t.name = t.el.textContent; t.box = { x: t.r.x, y: t.r.y + (t.r.h - fs) / 2 + 1, w: t.r.w, h: fs }; }
        const hidden = (i, x, y) => info.some((q) => q.i > i && q.tag === 'rect' && q.fill && q.op > 0.9 && x >= q.r.x && x <= q.r.x + q.r.w && y >= q.r.y && y <= q.r.y + q.r.h);
        for (const t of texts) {
          const b = t.box;
          if (hidden(t.i, b.x + b.w / 2, b.y + b.h / 2)) { if (t.op > 0.5) add(p.id, 'TEXT COVERED', t.name, s); continue; }
          if (b.x < 24 || b.x + b.w > 936 || b.y < 14 || b.y + b.h > 408) add(p.id, 'EDGE', t.name, s);
          for (const u of texts) {
            if (u.i <= t.i) continue; const c = u.box;
            if (hidden(u.i, c.x + c.w / 2, c.y + c.h / 2)) continue;
            if (b.x < c.x + c.w + 6 && c.x < b.x + b.w + 6 && b.y < c.y + c.h + 1 && c.y < b.y + b.h + 1) add(p.id, 'TEXT/TEXT', `${t.name} ~ ${u.name}`, s);
          }
          for (const q of info) {
            if (q.tag === 'text' || q.op < 0.2) continue;
            if (q.tag === 'line' || (q.tag === 'path' && q.stroke && !q.fill)) {
              const L = q.el.getTotalLength();
              for (let d = 0; d <= L; d += 4) {
                const pt = q.el.getPointAtLength(d); const x = pt.x * q.m.a + pt.y * q.m.c + q.m.e, y = pt.x * q.m.b + pt.y * q.m.d + q.m.f;
                if (x > b.x - 5 && x < b.x + b.w + 5 && y > b.y - 2 && y < b.y + b.h + 2 && !hidden(q.i, x, y)) { add(p.id, 'LINE/TEXT', t.name, s); break; }
              }
            } else {
              const r = q.r; if (r.w < 1) continue;
              if (!q.fill && !q.stroke) continue;
              const hit = r.x < b.x + b.w && b.x < r.x + r.w && r.y < b.y + b.h && b.y < r.y + r.h;
              if (!hit) { if (q.tag !== 'path' && r.x < b.x + b.w + 4 && b.x < r.x + r.w + 4 && r.y < b.y + b.h + 2 && b.y < r.y + r.h + 2 && !hidden(q.i, r.x + r.w / 2, r.y + r.h / 2)) add(p.id, 'TIGHT', `${t.name} next to ${q.tag} ${Math.round(r.w)}x${Math.round(r.h)}`, s); continue; }
              const inside = b.x >= r.x + 8 && b.x + b.w <= r.x + r.w - 8 && b.y >= r.y + 3 && b.y + b.h <= r.y + r.h - 3;
              if (inside) continue;
              if (hidden(q.i, Math.max(r.x, b.x) + 1, Math.max(r.y, b.y) + 1)) continue;
              add(p.id, 'SHAPE/TEXT', `${t.name} x ${q.tag} ${Math.round(r.w)}x${Math.round(r.h)}`, s);
            }
          }
        }
      }
    }
  }
  // Smoothness: step through real 60 fps frames and compare neighbours.
  for (const p of window.PATTERNS) {
    if (only && p.id !== only) continue;
    let prev = null;
    for (let i = 0; i < p.steps.length; i++) {
      const n = Math.round(p.steps[i].dur * 60);
      for (let f = 0; f <= n; f++) {
        const s = i + f / n; frames++;
        svg.innerHTML = window.frame(p, s, p.param?.value ?? 0);
        const cur = [...svg.querySelectorAll('text,circle,rect')].map((el) => {
          const b = el.getBBox(), m = el.getCTM();
          return { k: el.tagName === 'text' ? el.textContent : el.tagName, o: effOp(el), x: b.x + m.e + b.width / 2, y: b.y + m.f + b.height / 2, w: b.width, h: b.height };
        }).filter((e) => e.k.trim());
        if (prev) {
          // Pair each element with its nearest twin in the previous frame; anything visible and unpaired popped or jumped.
          const check = (from, to) => {
            for (const e of from) {
              if (e.o < 0.3 || Math.min(e.w, e.h) < 10 || /\d/.test(e.k)) continue;
              const near = to.filter((q) => q.k === e.k && Math.hypot(q.x - e.x, q.y - e.y) < 26 && Math.abs(q.w - e.w) < 30);
              if (!near.length) add(p.id, 'JUMP', `${e.k} at ${Math.round(e.x)},${Math.round(e.y)}`, s);
              else if (Math.min(...near.map((q) => Math.abs(q.o - e.o))) > 0.3) add(p.id, 'JUMP fade', e.k, s);
            }
          };
          check(cur, prev); check(prev, cur);
        }
        prev = cur;
      }
    }
  }
  return { frames, issues: [...out].map(([k, v]) => `${k}  @ ${v[0]}${v.length > 1 ? `…${v[v.length - 1]} (${v.length})` : ''}`) };
}, only);

for (const i of res.issues) console.log(i);
console.log(`\n${res.frames} frames checked, ${res.issues.length} issues`);
await browser.close();
process.exit(res.issues.length ? 1 : 0);
