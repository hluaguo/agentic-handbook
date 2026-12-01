import type { Pattern } from './types';
import { H, W, esc } from './kit';

export function frame(p: Pattern, s: number, param: number): string {
  return p.render(Math.max(0, Math.min(p.steps.length, s)), param);
}

export function svgShell(label: string, inner = ''): string {
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}" preserveAspectRatio="xMidYMid meet">${inner}</svg>`;
}
