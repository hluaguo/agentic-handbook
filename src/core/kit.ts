/**
 * Drawing kit. Every figure uses the same 960×420 canvas, type sizes, spacing
 * and colours, so nothing shifts between figures or between steps.
 */
export const W = 960;
export const H = 420;

export const C = {
  bg: '#ffffff',
  ink: '#16181d',
  slate: '#525966',
  muted: '#5f6672',
  line: '#8a909b',
  faint: '#d8dce3',
  wash: '#f3f5f8',
  blue: '#2457d6',
  blueWash: '#ffffff',
} as const;

const SANS = "'IBM Plex Sans', system-ui, -apple-system, sans-serif";
const MONO = "'IBM Plex Mono', ui-monospace, Menlo, monospace";

export const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const n = (v: number) => (Math.round(v * 100) / 100).toString();

/** Minimum-jerk ease: zero velocity and acceleration at both ends. */
export const ease = (x: number) => {
  const t = clamp(x);
  return t * t * t * (t * (t * 6 - 15) + 10);
};

/** Eased progress inside step i, between fractions a and b of that step. */
export const k = (s: number, i: number, a = 0, b = 1) => ease((s - i - a) / (b - a));

/** Rises over [a,b] then falls over [c,d], in step time. Used for "active now" highlights. */
export const pulse = (s: number, a: number, b: number, c: number, d: number) =>
  ease((s - a) / (b - a)) * (1 - ease((s - c) / (d - c)));

export function mix(a: string, b: string, t: number): string {
  const p = clamp(t);
  const x = parseInt(a.slice(1), 16);
  const y = parseInt(b.slice(1), 16);
  const ch = (sh: number) => Math.round(((x >> sh) & 255) + (((y >> sh) & 255) - ((x >> sh) & 255)) * p);
  return `#${((1 << 24) | (ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).slice(1)}`;
}

export const esc = (v: string) =>
  v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/* ---------- text ---------- */

export interface TextOpt {
  size?: number;
  a?: 's' | 'm' | 'e';
  w?: number;
  fill?: string;
  mono?: boolean;
  op?: number;
}

/** y is the vertical centre of the text. Smallest size allowed is 15. */
export function text(x: number, y: number, str: string, o: TextOpt = {}): string {
  const op = o.op ?? 1;
  if (op < 0.01) return '';
  const size = Math.max(15, o.size ?? 16);
  const a = o.a === 's' ? 'start' : o.a === 'e' ? 'end' : 'middle';
  return `<text x="${n(x)}" y="${n(y + size * 0.35)}" font-family="${o.mono ? MONO : SANS}" font-size="${size}" font-weight="${
    o.w ?? 400
  }" text-anchor="${a}" letter-spacing="0.01em" fill="${o.fill ?? C.ink}"${op < 0.995 ? ` opacity="${n(op)}"` : ''}>${esc(str)}</text>`;
}

/** Section heading: bold, left aligned. */
export const heading = (x: number, y: number, str: string, o: TextOpt = {}) =>
  text(x, y, str, { size: 17, w: 600, a: 's', ...o });

/** Sequential crossfade between labels: old fully leaves before new arrives. */
export function swap(x: number, y: number, labels: string[], pos: number, o: TextOpt = {}): string {
  const i = Math.floor(pos);
  const f = pos - i;
  const cur = labels[Math.min(i, labels.length - 1)];
  const nxt = labels[Math.min(i + 1, labels.length - 1)];
  if (cur === nxt) return text(x, y, cur, o);
  return f < 0.5
    ? text(x, y, cur, { ...o, op: (o.op ?? 1) * (1 - ease(f * 2)) })
    : text(x, y, nxt, { ...o, op: (o.op ?? 1) * ease(f * 2 - 1) });
}

/* ---------- shapes ---------- */

export const group = (op: number, ...kids: string[]) =>
  op < 0.01 ? '' : op > 0.995 ? kids.join('') : `<g opacity="${n(op)}">${kids.join('')}</g>`;

export interface BoxOpt {
  fill?: string;
  stroke?: string;
  sw?: number;
  rx?: number;
  dash?: boolean;
  op?: number;
}

/** Rectangle by its centre. */
export function rect(x: number, y: number, w: number, h: number, o: BoxOpt = {}): string {
  const op = o.op ?? 1;
  if (op < 0.01 || w < 0.5 || h < 0.5) return '';
  return `<rect x="${n(x - w / 2)}" y="${n(y - h / 2)}" width="${n(w)}" height="${n(h)}" rx="${Math.min(4, o.rx ?? 4)}" fill="${
    o.fill ?? C.bg
  }" stroke="${o.stroke ?? 'none'}" stroke-width="${o.sw ?? 1.5}"${o.dash ? ' stroke-dasharray="5 5"' : ''}${
    op < 0.995 ? ` opacity="${n(op)}"` : ''
  }/>`;
}

export interface NodeOpt {
  sub?: string;
  /** 0–1: how "active" the node is. Active nodes are the only blue outlines on stage. */
  on?: number;
  /** 0–1: fill solid blue. */
  solid?: number;
  ghost?: boolean;
  mono?: boolean;
  op?: number;
  size?: number;
  noText?: boolean;
}

/** Labelled box by its centre. */
export function node(x: number, y: number, w: number, h: number, label: string, o: NodeOpt = {}): string {
  const on = o.on ?? 0;
  const solid = o.solid ?? 0;
  const fill = mix(mix(C.bg, C.blueWash, on), C.blue, solid);
  const stroke = o.ghost ? C.line : mix(C.line, C.blue, Math.max(on, solid));
  const tc = mix(o.ghost ? C.muted : mix(C.ink, C.blue, on), C.bg, solid);
  return group(
    o.op ?? 1,
    rect(x, y, w, h, { fill, stroke, sw: lerp(1.3, 2, on), dash: o.ghost }),
    o.noText ? '' : text(x, o.sub ? y - 11 : y, label, { w: 600, size: o.size ?? 17, fill: tc, mono: o.mono }),
    o.sub && !o.noText ? text(x, y + 13, o.sub, { size: 15, fill: mix(C.muted, C.bg, solid) }) : '',
  );
}

/** Fixed row used in lists of messages / files. Empty rows keep their outline so lists never grow. */
export function slot(x: number, y: number, w: number, h: number, label: string, p: number, o: { blue?: number; mono?: boolean } = {}): string {
  return [
    rect(x + w / 2, y + h / 2, w, h, { stroke: C.faint, dash: true, rx: 6, sw: 1.2, op: 1 - p }),
    group(
      p,
      rect(x + w / 2, y + h / 2, w, h, { fill: mix(C.wash, C.blue, o.blue ?? 0), stroke: mix(C.faint, C.blue, o.blue ?? 0), rx: 6, sw: 1.2 }),
      text(x + 16, y + h / 2, label, { a: 's', size: 15, fill: mix(C.ink, C.bg, o.blue ?? 0), mono: o.mono }),
    ),
  ].join('');
}

/** Drawn-in tick inside a circle. */
export function tick(x: number, y: number, p: number, r = 14): string {
  if (p < 0.01) return '';
  return `<g opacity="${n(clamp(p * 2))}"><circle cx="${n(x)}" cy="${n(y)}" r="${n(r * lerp(0.8, 1, p))}" fill="${C.blue}"/><path d="M${n(
    x - r * 0.42,
  )} ${n(y + r * 0.02)}L${n(x - r * 0.1)} ${n(y + r * 0.34)}L${n(x + r * 0.44)} ${n(
    y - r * 0.32,
  )}" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="${n(
    1 - p,
  )}"/></g>`;
}

/** Cross inside a dark circle. Used for failures. */
export function cross(x: number, y: number, p: number, r = 14): string {
  if (p < 0.01) return '';
  const q = r * 0.34;
  return `<g opacity="${n(p)}"><circle cx="${n(x)}" cy="${n(y)}" r="${n(r * lerp(0.8, 1, p))}" fill="${C.ink}"/><path d="M${n(x - q)} ${n(
    y - q,
  )}L${n(x + q)} ${n(y + q)}M${n(x + q)} ${n(y - q)}L${n(x - q)} ${n(y + q)}" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></g>`;
}

export const hline = (x1: number, y: number, x2: number, o: { dash?: boolean; stroke?: string; op?: number; sw?: number } = {}) =>
  (o.op ?? 1) < 0.01
    ? ''
    : `<line x1="${n(x1)}" y1="${n(y)}" x2="${n(x2)}" y2="${n(y)}" stroke="${o.stroke ?? C.faint}" stroke-width="${o.sw ?? 1.5}"${
        o.dash ? ' stroke-dasharray="5 5"' : ''
      }${(o.op ?? 1) < 0.995 ? ` opacity="${n(o.op ?? 1)}"` : ''}/>`;

export const vline = (x: number, y1: number, y2: number) =>
  `<line x1="${n(x)}" y1="${n(y1)}" x2="${n(x)}" y2="${n(y2)}" stroke="${C.faint}" stroke-width="1.5"/>`;

/* ---------- paths, wires and packets ---------- */

export interface Path {
  pts: [number, number][];
  cum: number[];
  len: number;
}

function build(pts: [number, number][]): Path {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return { pts, cum, len: cum[cum.length - 1] };
}

/** Straight segments with rounded corners. Motion follows the exact drawn curve. */
export function poly(points: [number, number][], r = 16): Path {
  const out: [number, number][] = [points[0]];
  for (let i = 1; i < points.length - 1; i++) {
    const [ax, ay] = points[i - 1];
    const [bx, by] = points[i];
    const [cx, cy] = points[i + 1];
    const la = Math.hypot(bx - ax, by - ay);
    const lc = Math.hypot(cx - bx, cy - by);
    const q = Math.min(r, la / 2, lc / 2);
    const p0: [number, number] = [bx + ((ax - bx) / la) * q, by + ((ay - by) / la) * q];
    const p2: [number, number] = [bx + ((cx - bx) / lc) * q, by + ((cy - by) / lc) * q];
    for (let j = 0; j <= 10; j++) {
      const t = j / 10;
      const u = 1 - t;
      out.push([u * u * p0[0] + 2 * u * t * bx + t * t * p2[0], u * u * p0[1] + 2 * u * t * by + t * t * p2[1]]);
    }
  }
  out.push(points[points.length - 1]);
  return build(out);
}

/** Cubic curve. Horizontal tangents by default. */
export function curve(x0: number, y0: number, x1: number, y1: number, vertical = false): Path {
  const c = vertical ? [x0, (y0 + y1) / 2, x1, (y0 + y1) / 2] : [(x0 + x1) / 2, y0, (x0 + x1) / 2, y1];
  const pts: [number, number][] = [];
  for (let j = 0; j <= 36; j++) {
    const t = j / 36;
    const u = 1 - t;
    pts.push([
      u * u * u * x0 + 3 * u * u * t * c[0] + 3 * u * t * t * c[2] + t * t * t * x1,
      u * u * u * y0 + 3 * u * u * t * c[1] + 3 * u * t * t * c[3] + t * t * t * y1,
    ]);
  }
  return build(pts);
}

export function at(path: Path, p: number): [number, number] {
  const d = clamp(p) * path.len;
  let i = 1;
  while (i < path.cum.length - 1 && path.cum[i] < d) i++;
  const span = path.cum[i] - path.cum[i - 1] || 1;
  const t = (d - path.cum[i - 1]) / span;
  return [lerp(path.pts[i - 1][0], path.pts[i][0], t), lerp(path.pts[i - 1][1], path.pts[i][1], t)];
}

function sub(path: Path, from: number, to: number): string {
  const a = clamp(from) * path.len;
  const b = clamp(to) * path.len;
  const [x0, y0] = at(path, from);
  let d = `M${n(x0)} ${n(y0)}`;
  for (let i = 0; i < path.pts.length; i++) {
    if (path.cum[i] > a && path.cum[i] < b) d += `L${n(path.pts[i][0])} ${n(path.pts[i][1])}`;
  }
  const [x1, y1] = at(path, to);
  return `${d}L${n(x1)} ${n(y1)}`;
}

export interface WireOpt {
  /** Draw-in progress. */
  p?: number;
  on?: number;
  dash?: boolean;
  op?: number;
  arrow?: boolean;
  stroke?: string;
}

/** A resting connection. Grey unless `on`. */
export function wire(path: Path, o: WireOpt = {}): string {
  const p = o.p ?? 1;
  const op = o.op ?? 1;
  if (p < 0.01 || op < 0.01) return '';
  const stroke = mix(o.stroke ?? C.line, C.blue, o.on ?? 0);
  let arrow = '';
  if (o.arrow !== false && p > 0.9) {
    const [x1, y1] = at(path, 1);
    const [x0, y0] = at(path, Math.max(0, 1 - 8 / Math.max(path.len, 9)));
    const deg = (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI;
    arrow = `<path d="M-9 -5L0 0L-9 5z" transform="translate(${n(x1)} ${n(y1)}) rotate(${n(deg)})" fill="${stroke}" opacity="${n((p - 0.9) * 10)}"/>`;
  }
  return `<g${op < 0.995 ? ` opacity="${n(op)}"` : ''}><path d="${sub(path, 0, p)}" fill="none" stroke="${stroke}" stroke-width="1.4"${
    o.dash ? ' stroke-dasharray="5 6"' : ''
  }/>${arrow}</g>`;
}

/** A moving packet with a short blue trail, travelling the exact wire. Fades at both ends. */
export function send(path: Path, p: number, o: { r?: number; bad?: boolean } = {}): string {
  if (p <= 0.001 || p >= 0.999) return '';
  const fade = clamp(Math.min(p / 0.1, (1 - p) / 0.1));
  const [x, y] = at(path, p);
  const col = o.bad ? C.ink : C.blue;
  return `<g opacity="${n(fade)}"><path d="${sub(path, Math.max(0, p - 0.3), p)}" fill="none" stroke="${col}" stroke-width="2.2" stroke-linecap="round"/><circle cx="${n(
    x,
  )}" cy="${n(y)}" r="${o.r ?? 6}" fill="${col}"/></g>`;
}

/** Small square token (a chunk of text, a row of data). */
export const cell = (x: number, y: number, size: number, o: BoxOpt = {}) => rect(x, y, size, size, { rx: 4, ...o });
