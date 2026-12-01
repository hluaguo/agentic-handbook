import type { Pattern } from './types';
import { CHAPTERS, PATTERNS, readingList } from '../patterns';

export function patternMd(p: Pattern, depth = 1): string {
  const h = '#'.repeat(depth);
  return `${h} ${p.fig} ${p.name}

${p.idea}

${p.steps.map((s, i) => `${i + 1}. ${s.text}`).join('\n')}

- **Use when:** ${p.use}
- **Avoid:** ${p.avoid}

\`\`\`
${p.code}
\`\`\`

${h}# References

${p.refs.map(({ ref }) => `- [${ref.title}](${ref.url}) (${ref.org})`).join('\n')}
`;
}

export const allMd = () =>
  `# Agentic Handbook\n\n${CHAPTERS.map((c) => `# ${c.title}\n\n${PATTERNS.filter((p) => p.chapter === c.id).map((p) => patternMd(p, 2)).join('\n')}`).join('\n')}`;

export const readingMd = () => `# References\n\n${readingList().map(({ ref }) => `- [${ref.title}](${ref.url}) (${ref.org})`).join('\n')}\n`;

/** Copies text and reports success without changing the button's size. */
export async function copyText(btn: HTMLElement, value: string): Promise<void> {
  let ok = true;
  try {
    await navigator.clipboard.writeText(value);
  } catch {
    const ta = document.createElement('textarea');
    ta.value = value;
    ta.style.cssText = 'position:fixed;opacity:0';
    document.body.append(ta);
    ta.select();
    ok = document.execCommand('copy');
    ta.remove();
  }
  btn.dataset.state = ok ? 'done' : 'fail';
  window.setTimeout(() => delete btn.dataset.state, 1600);
}
