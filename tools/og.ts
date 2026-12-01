/** Share images (1200×630) for every page. Run `npm run og` when a figure changes. Needs Google Chrome. */
import { chromium } from 'playwright-core';
import { PATTERNS } from '../src/patterns';
import { frame, svgShell } from '../src/core/svg';
import { esc } from '../src/core/kit';

const dir = new URL('../public/og/', import.meta.url).pathname;
const icon = await Bun.file(new URL('../public/favicon.svg', import.meta.url).pathname).text();
const b = await chromium.launch({ channel: 'chrome' });
const page = await b.newPage({ viewport: { width: 1200, height: 630 } });
const html = (title: string, sub: string, body: string) => `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&family=IBM+Plex+Sans:wght@400;500;600;700"><style>body{margin:0;width:1200px;height:630px;box-sizing:border-box;padding:52px 64px;font-family:'IBM Plex Sans';color:#16181d;background:#fff}header{display:flex;align-items:center;gap:14px;font-size:22px;color:#5f6672}header svg{width:34px;height:34px}h1{font-size:46px;font-weight:600;letter-spacing:-.02em;margin:20px 0 0;line-height:58px;white-space:nowrap}main{height:420px}main>svg{width:100%;height:100%}.g{display:grid;grid-template-columns:repeat(3,1fr);gap:18px;padding-top:24px}.g div{border:1px solid #e3e6ec;border-radius:8px;padding:8px;height:168px}.g svg{width:100%;height:100%}</style><header>${icon}<span>${esc(sub)}</span></header><h1>${esc(title)}</h1><main>${body}</main>`;
const shot = async (f: string, h: string) => {
  await page.setContent(h, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  await page.screenshot({ path: `${dir}${f}.png` });
};
const fig = (p: (typeof PATTERNS)[number]) => svgShell(p.name, frame(p, p.preview, p.param?.value ?? 0));
const pick = ['simple-agent-loop', 'routing-and-parallel', 'kv-cache-prefix', 'agent-skills', 'harness-anatomy', 'orchestrator-workers'];
await shot('home', html('Agentic Handbook', `${PATTERNS.length} animated diagrams of AI agent patterns`, `<div class="g">${pick.map((id) => `<div>${fig(PATTERNS.find((p) => p.id === id)!)}</div>`).join('')}</div>`));
for (const p of PATTERNS) await shot(p.id, html(p.name, `Agentic Handbook · ${p.fig}`, fig(p)));
await b.close();
console.log(`${PATTERNS.length + 1} share images`);
