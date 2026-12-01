import type { Pattern } from './core/types';
import { CHAPTERS, PATTERNS } from './patterns';

export const SITE = 'https://agent.hluaguo.com';
export const NAME = 'Agentic Handbook';

export interface Meta { path: string; title: string; description: string; image: string; jsonLd: object }

const clip = (s: string, n: number) => (s.length <= n ? s : `${s.slice(0, s.lastIndexOf(' ', n - 1)).replace(/[,;:.]$/, '')}…`);
const PUBLISHED = '2026-12-01';
const SET = `${SITE}/#patterns`;
const term = (p: Pattern) => ({ '@type': 'DefinedTerm', '@id': `${SITE}/${p.id}#term`, name: p.name, termCode: p.fig, description: p.idea, url: `${SITE}/${p.id}`, inDefinedTermSet: { '@id': SET } });
const org = { '@type': 'Organization', name: NAME, url: `${SITE}/`, logo: `${SITE}/icon-512.png` };

export function homeMeta(): Meta {
  return {
    path: '/',
    title: `${NAME}: Animated AI Agent Patterns`,
    description: `${PATTERNS.length} animated diagrams of AI agent patterns: agent loop, ReAct, MCP, Agent Skills, context engineering, multi-agent, guardrails and harness engineering.`,
    image: `${SITE}/og/home.png`,
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        { '@type': 'WebSite', '@id': `${SITE}/#website`, name: NAME, url: `${SITE}/`, inLanguage: 'en', publisher: org },
        { '@type': 'DefinedTermSet', '@id': SET, name: 'AI agent patterns', url: `${SITE}/`, hasDefinedTerm: PATTERNS.map(term) },
        {
          '@type': 'CollectionPage', name: NAME, url: `${SITE}/`, isPartOf: { '@id': `${SITE}/#website` },
          mainEntity: {
            '@type': 'ItemList', numberOfItems: PATTERNS.length,
            itemListElement: PATTERNS.map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: p.name, url: `${SITE}/${p.id}` })),
          },
        },
      ],
    },
  };
}

export function patternMeta(p: Pattern): Meta {
  const url = `${SITE}/${p.id}`;
  const long = `${p.name}: animated diagram | ${NAME}`;
  const full = `${p.idea} Animated step by step, with code and references.`;
  return {
    path: `/${p.id}`,
    title: long.length <= 64 ? long : `${p.name} | ${NAME}`,
    description: full.length <= 160 ? full : clip(p.idea, 158),
    image: `${SITE}/og/${p.id}.png`,
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': ['TechArticle', 'LearningResource'], '@id': `${url}#article`, headline: p.name, about: { '@id': `${url}#term` }, teaches: p.name, abstract: p.steps.map((s) => s.text).join(' '), learningResourceType: 'Animated diagram', datePublished: PUBLISHED, dateModified: new Date().toISOString().slice(0, 10), description: p.idea, url, mainEntityOfPage: url,
          image: { '@type': 'ImageObject', url: `${SITE}/og/${p.id}.png`, width: 1200, height: 630, caption: p.name }, inLanguage: 'en', isAccessibleForFree: true,
          articleSection: CHAPTERS.find((c) => c.id === p.chapter)!.title,
          author: org, publisher: org, isPartOf: { '@id': `${SITE}/#website` },
          citation: p.refs.map(({ ref }) => ({ '@type': 'CreativeWork', name: ref.title, url: ref.url })),
        },
        term(p),
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: NAME, item: `${SITE}/` },
            { '@type': 'ListItem', position: 2, name: p.name, item: url },
          ],
        },
      ],
    },
  };
}

export function refsMeta(): Meta {
  return {
    path: '/references',
    title: `AI agent engineering references | ${NAME}`,
    description: 'Primary sources on building AI agents: engineering posts, docs and papers from Anthropic, OpenAI, Cloudflare, Manus, Cognition and others.',
    image: `${SITE}/og/home.png`,
    jsonLd: { '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'References', url: `${SITE}/references`, isPartOf: { '@id': `${SITE}/#website` } },
  };
}
