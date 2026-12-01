/** Proves the page never moves: same box positions on every pattern and step. Run after `npm run build`. */
import { preview } from 'vite';
import { chromium } from 'playwright-core';

const BASE = 'http://localhost:4199/';
const SEL = ['.top', '#copy-md', '.num', '.fig-title', '.legend', '.stage', '.caption', '[data-act=play]', '[data-act=next]', '.seek', '.param', '.more'];

const server = await preview({ preview: { port: 4199 } });
const browser = await chromium.launch({ channel: 'chrome' });
const problems = [];

for (const [w, h] of [[1440, 900], [1024, 768], [390, 844]]) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  page.on('pageerror', (e) => problems.push(`script error: ${e.message}`));
  await page.goto(BASE);
  const ids = await page.$$eval('.card', (cards) => cards.map((c) => c.dataset.id));
  let ref = null;

  for (const id of ids) {
    await page.goto(`${BASE}${id}`);
    await page.evaluate(() => document.fonts.ready);

    const compare = async (what) => {
      const boxes = await page.evaluate((sel) => sel.map((q) => {
        const r = document.querySelector(q).getBoundingClientRect();
        const height = q === '.more' ? '' : ` h${r.height.toFixed(1)}`;
        return `${q} x${r.x.toFixed(1)} y${(r.y + scrollY).toFixed(1)} w${r.width.toFixed(1)}${height}`;
      }), SEL);
      ref ??= boxes;
      boxes.forEach((v, i) => { if (v !== ref[i]) problems.push(`${w}px ${id} ${what}: ${v} (expected ${ref[i]})`); });
    };

    await compare('load');
    for (let i = 0; i < 4; i++) {
      await page.click('[data-act=next]');
      await page.waitForTimeout(60);
      await compare(`step ${i + 2}`);
    }
    await page.click('#copy-md');
    await compare('copied');
    await page.click('summary');
    await compare('notes open');

    const over = await page.evaluate(() => {
      const out = [];
      if (document.documentElement.scrollWidth > innerWidth) out.push('page scrolls sideways');
      for (const q of ['.fig-title', '.legend', '.caption', '.param']) {
        const e = document.querySelector(q);
        if (e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1) out.push(`${q} overflows`);
      }
      return out;
    });
    over.forEach((o) => problems.push(`${w}px ${id}: ${o}`));
  }
  await page.close();
}

problems.slice(0, 60).forEach((p) => console.log(p));
console.log(problems.length ? `${problems.length} problems` : 'Layout is stable on every pattern and step.');
await browser.close();
server.httpServer.close();
process.exit(problems.length ? 1 : 0);
