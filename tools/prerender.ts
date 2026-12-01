/** Runs after `vite build`: one real HTML page per pattern, plus sitemap, robots, llms.txt and Markdown copies. */
import { BY_ID, CHAPTERS, PATTERNS } from '../src/patterns';
import { allMd, patternMd, readingMd } from '../src/core/markdown';
import { homeView, patternView, referencesView } from '../src/views';
import { homeMeta, NAME, patternMeta, refsMeta, SITE, type Meta } from '../src/seo';
import { esc, W, H } from '../src/core/kit';
import { frame } from '../src/core/svg';

const dist = new URL('../dist/', import.meta.url).pathname;
const shell = await Bun.file(`${dist}index.html`).text();

function page(m: Meta, body: string, extra = ''): string {
  const url = SITE + m.path;
  const head = `<title>${esc(m.title)}</title>
    <meta name="description" content="${esc(m.description)}" />
    <link rel="canonical" href="${url}" />
    <meta name="robots" content="index,follow,max-image-preview:large" />
    <meta property="og:type" content="${m.path === '/' ? 'website' : 'article'}" />
    <meta property="og:site_name" content="${NAME}" />
    <meta property="og:title" content="${esc(m.title)}" />
    <meta property="og:description" content="${esc(m.description)}" />
    <meta property="og:url" content="${url}" />
    <meta property="og:image" content="${m.image}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="${esc(m.title)}" />
    <meta name="twitter:card" content="summary_large_image" />
    ${extra}<script type="application/ld+json">${JSON.stringify(m.jsonLd).replace(/</g, '\\u003c')}</script>`;
  return shell.replace(/<!--seo-->[\s\S]*<!--\/seo-->/, () => head).replace('<div id="app"></div>', () => `<div id="app">${body}</div>`);
}

const write = (f: string, s: string) => Bun.write(dist + f, s);

await write('index.html', page(homeMeta(), homeView('gallery')));
await write('references.html', page(refsMeta(), referencesView()));
for (const p of PATTERNS) {
  // First caption visible and the figure drawn, so the page is complete before any script runs.
  const body = patternView(p)
    .replace(/(<svg viewBox="0 0 960 420"[^>]*>)(<\/svg>)/, (_, a, b) => a + frame(p, p.preview, p.param?.value ?? 0) + b)
    .replace('<ol class="caption" aria-live="polite"><li>', '<ol class="caption" aria-live="polite"><li class="is-on">');
  await write(`${p.id}.html`, page(patternMeta(p), body, `<link rel="alternate" type="text/markdown" href="/${p.id}.md" />\n    `));
  await write(`${p.id}.md`, patternMd(p));
}
await write('references.md', readingMd());
await write('404.html', shell.replace(/<!--seo-->[\s\S]*<!--\/seo-->/, `<title>Not found | ${NAME}</title><meta name="robots" content="noindex" />`).replace('<div id="app"></div>', '<div id="app"><div class="page focus"><nav class="top"><a class="link" href="/">← Gallery</a></nav><h1 class="fig-title">Page not found</h1></div></div>'));

/** Search and answer engines, named so the intent is unambiguous. */
const AI_BOTS = ['Googlebot', 'Bingbot', 'OAI-SearchBot', 'ChatGPT-User', 'GPTBot', 'PerplexityBot', 'Perplexity-User', 'Claude-SearchBot', 'Claude-User', 'ClaudeBot', 'Google-Extended', 'Applebot', 'Applebot-Extended', 'DuckAssistBot', 'meta-externalagent'];
const today = new Date().toISOString().slice(0, 10);
const urls = ['/', ...PATTERNS.map((p) => `/${p.id}`), '/references'];
await write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${SITE}${u}</loc><lastmod>${today}</lastmod></url>`).join('\n')}\n</urlset>\n`);
await write('robots.txt', `${AI_BOTS.map((b) => `User-agent: ${b}`).join('\n')}\nAllow: /\n\nUser-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
await write('llms.txt', `# ${NAME}\n\n> ${homeMeta().description}\n\n${CHAPTERS.map((c) => `## ${c.title}\n\n${PATTERNS.filter((p) => p.chapter === c.id).map((p) => `- [${p.name}](${SITE}/${p.id}.md): ${p.idea}`).join('\n')}`).join('\n\n')}\n\n## Optional\n\n- [All patterns in one file](${SITE}/llms-full.txt)\n- [References](${SITE}/references.md)\n`);
await write('llms-full.txt', allMd());
await write('_headers', `/assets/*\n  Cache-Control: public, max-age=31536000, immutable\n/og/*\n  Cache-Control: public, max-age=604800\n/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n${PATTERNS.map((p) => `/${p.id}.md\n  Link: <${SITE}/${p.id}>; rel="canonical"\n`).join('')}`);
console.log(`prerendered ${urls.length} pages (${Object.keys(BY_ID).length} patterns, ${W}×${H})`);
