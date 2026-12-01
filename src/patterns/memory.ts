import type { Pattern } from '../core/types';
import { C, at, cell, clamp, ease, group, heading, k, lerp, mix, poly, pulse, rect, text, vline } from '../core/kit';
import { R } from './refs';

/* ------------------------------------------------------------------ 4.1 */

const shelfY = [104, 226, 348];
const semX = (i: number) => 320 + i * 40;

export const memoryHierarchy: Pattern = {
  id: 'memory-hierarchy',
  fig: '4.1',
  chapter: 'ch-4',
  name: 'Agent memory hierarchy',
  idea: 'Working, semantic and episodic memory tiers with explicit read/write paths.',
  legend: [['grey', 'session state'], ['light', 'stored'], ['blue', 'retrieved'], ['ink', 'write-back']],
  steps: [
    { text: 'Working memory: in-context, volatile, per session.', dur: 2.2 },
    { text: 'Semantic memory: top-k retrieval (RAG) into context.', dur: 3.4 },
    { text: 'Episodic memory: persistent notes loaded at start.', dur: 3 },
    { text: 'Reflection writes back; working memory is flushed.', dur: 4 },
  ],
  use: 'State must persist across sessions and context windows.',
  avoid: 'Indiscriminate writes: they reintroduce retrieval noise.',
  code: `# start of session
context = [
    system_prompt,
    read("MEMORY.md"),               # notebook
    *search(library, question, k=3), # library
    *recent_messages,                # desk
]

# end of session
append("MEMORY.md", lesson_learned)`,
  refs: [
    { ref: R.contextEng, why: 'Just-in-time retrieval and note-taking.' },
    { ref: R.memoryTool, why: 'A ready-made file memory.' },
    { ref: R.ccMemory, why: 'How a real coding agent remembers.' },
    { ref: R.memgpt, why: 'Paper: memory like an operating system.' },
    { ref: R.coala, why: 'Paper: the working / semantic / episodic map.' },
    { ref: R.genAgents, why: 'Paper: memory, reflection and planning together.' },
  ],
  preview: 2.95,
  render(s) {
    const hit = [4, 6, 8];
    const clear = k(s, 3, 0.62, 0.92);
    const take = (j: number) => k(s, 1, 0.4 + j * 0.1, 0.8 + j * 0.1);
    const load = k(s, 2, 0.25, 0.8);
    const save = k(s, 3, 0.08, 0.5);
    const row = (i: number, t: string, sub: string, on: number) =>
      heading(60, shelfY[i] - 12, t, { fill: mix(C.ink, C.blue, on) }) + text(60, shelfY[i] + 14, sub, { a: 's', size: 15, fill: C.muted }) +
      rect(590, shelfY[i], 620, 84, { fill: 'none', stroke: mix(C.faint, C.blue, on), sw: lerp(1.5, 2, on), rx: 10 });
    const slots = [320, 400, 480, 560, 640, 720];
    const desk = slots.map((x) => rect(x, shelfY[0], 66, 52, { fill: C.wash, rx: 6 })).join('');
    const lib = Array.from({ length: 14 }, (_, i) => {
      const j = hit.indexOf(i);
      const h = j >= 0 ? k(s, 1, 0.1, 0.35) : 0;
      return rect(semX(i), shelfY[1], 28, 52, { fill: mix('#d3d9e3', C.blue, h * (1 - clear)), rx: 5 });
    }).join('');
    const fly = hit.map((i, j) => {
      const p = take(j);
      return p > 0 ? rect(lerp(semX(i), slots[2 + j], p), lerp(shelfY[1], shelfY[0], p), lerp(28, 66, p), 52, { fill: C.blue, rx: 6, op: 1 - clear }) : '';
    }).join('');
    const nb = [336, 432, 528, 624].map((x) => rect(x, shelfY[2], 80, 52, { fill: '#d3d9e3', rx: 5 })).join('');
    const noteRoute = poly([[720, 348], [862, 348], [862, 104], [720, 104]], 30);
    const copy = load > 0 ? (() => {
      const [x, y] = at(noteRoute, load);
      return rect(x, y, lerp(84, 66, load), 52, { fill: C.blue, rx: 6, op: 1 - clear });
    })() : '';
    const saveRoute = poly([[640, 104], [862, 104], [862, 348], [818, 348]], 30);
    const sv = save > 0 ? (() => {
      const [x, y] = at(saveRoute, save);
      return rect(x, y, lerp(66, 84, save), 52, { fill: C.ink, rx: 6 });
    })() : '';
    return [
      row(0, 'Working', 'in-context', pulse(s, 0.1, 0.4, 0.95, 1.1)),
      row(1, 'Semantic', 'vector index / RAG', pulse(s, 1.05, 1.2, 1.95, 2.05)),
      row(2, 'Episodic', 'MEMORY.md', clamp(pulse(s, 2.05, 2.2, 2.95, 3.05) + pulse(s, 3.4, 3.5, 9, 10))),
      desk, lib, nb,
      rect(720, shelfY[2], 80, 52, { fill: '#d3d9e3', rx: 5 }),
      rect(slots[0], shelfY[0], 66, 52, { fill: C.slate, rx: 6, op: k(s, 0, 0.3, 0.6) * (1 - clear) }),
      rect(slots[1], shelfY[0], 66, 52, { fill: C.slate, rx: 6, op: k(s, 0, 0.5, 0.8) * (1 - clear) }),
      fly, copy, sv,
    ].join('');
  },
};

/* ------------------------------------------------------------------ 4.2 */

export const kvCache: Pattern = {
  id: 'kv-cache-prefix',
  fig: '4.2',
  chapter: 'ch-4',
  name: 'KV-cache prefix stability',
  idea: 'Append-only context maximises cache hits; a prefix mutation invalidates everything downstream.',
  legend: [['blue', 'cache hit'], ['grey', 'prefill compute'], ['dash', 'mutated block']],
  steps: [
    { text: 'Cold start: full prefill, no cached KV.', dur: 2.4 },
    { text: 'Append-only: the prior prefix is a cache hit.', dur: 4 },
    { text: 'Prefix mutation: every downstream block misses.', dur: 4 },
    { text: 'Same tokens, far less prefill on the left.', dur: 2.4 },
  ],
  use: 'Static system and tools first, deterministic serialization, dynamic state last.',
  avoid: 'Timestamps in the prefix and rewriting earlier messages.',
  code: `# Bad: changes every call, so nothing is reused
system = f"You are helpful. The time is {now()}."

# Good: the start never changes
system = "You are helpful."
messages.append({ role: "user",
                  content: f"{question}\\n(time: {now()})" })`,
  refs: [
    { ref: R.manus, why: 'Why cache hit rate is their number one metric.' },
    { ref: R.promptCache, why: 'Prices, lifetimes, and what breaks a cache.' },
    { ref: R.oaiCache, why: 'Automatic prefix caching.' },
    { ref: R.codexLoop, why: 'A real agent built around a stable prefix.' },
  ],
  preview: 4,
  param: { label: 'Mutated block', min: 1, max: 3, step: 1, value: 1 },
  render(s, mut) {
    const turns = 5;
    const sz = 46;
    const X = (ox: number, i: number) => ox + 96 + i * 54;
    const Y = (t: number) => 112 + t * 52;
    let nl = 0;
    let nr = 0;
    const panel = (ox: number, bad: boolean) => {
      const out: string[] = [];
      for (let t = 0; t < turns; t++) {
        const len = 2 + t;
        const stepI = bad ? 2 : 1;
        const a = t === 0 ? k(s, 0, 0.2, 0.7) : k(s, stepI, 0.05 + (t - 1) * 0.23, 0.28 + (t - 1) * 0.23);
        out.push(text(ox, Y(t), `Turn ${t + 1}`, { a: 's', size: 15, fill: C.muted, op: lerp(0.45, 1, a) }));
        for (let i = 0; i < 6; i++) {
          out.push(cell(X(ox, i), Y(t), sz - 8, { stroke: C.faint, dash: true, rx: 6, sw: 1, op: i < len ? 1 : 0 }));
          if (i >= len) continue;
          const reuse = t > 0 && i < len - 1 && (!bad || i < mut - 1);
          const changed = bad && i === mut - 1 && t > 0;
          const p = ease(clamp(a * 1.5 - i * 0.07));
          if (p > 0.5 && !reuse) { if (bad) nr++; else nl++; }
          out.push(cell(X(ox, i), Y(t), lerp(30, sz - 4, p), { fill: reuse ? C.blue : changed ? C.bg : C.slate, stroke: changed ? C.ink : 'none', sw: 2, dash: changed, rx: 6, op: p }));
        }
      }
      return out.join('');
    };
    const dl = lerp(1, 0.4, pulse(s, 2, 2.1, 2.95, 3.05));
    const dr = lerp(1, 0.4, pulse(s, 1, 1.1, 1.95, 2.05));
    const L = panel(60, false);
    const Rr = panel(530, true);
    const end = k(s, 3, 0.1, 0.5);
    return [
      group(dl, heading(60, 56, 'Append-only'), L, text(60, 386, `${nl} blocks prefilled`, { a: 's', size: lerp(16, 18, end), w: 600, fill: mix(C.slate, C.blue, end) })),
      vline(488, 40, 400),
      group(dr, heading(530, 56, 'Prefix mutation'), Rr, text(530, 386, `${nr} blocks prefilled`, { a: 's', size: lerp(16, 18, end), w: 600, fill: C.ink })),
    ].join('');
  },
};

/* ------------------------------------------------------------------ 4.3 */


export const compaction: Pattern = {
  id: 'compaction-and-recitation',
  fig: '4.3',
  chapter: 'ch-4',
  name: 'Compaction & recitation',
  idea: 'Offload, compact and recite to counter context rot and goal drift.',
  legend: [['ink', 'system prompt'], ['grey', 'history'], ['light', 'tool output'], ['blue', 'objective']],
  steps: [
    { text: 'Tool outputs saturate context; the goal is lost in the middle.', dur: 3 },
    { text: 'Offload: tool outputs become restorable file pointers.', dur: 3.4 },
    { text: 'Compaction: older turns become a structured summary.', dur: 3 },
    { text: 'Recitation: todo.md returns to the recency peak.', dur: 3.2 },
  ],
  use: 'Long-horizon trajectories near the context limit.',
  avoid: 'Lossy summaries that drop errors, paths or open tasks.',
  code: `if tokens(messages) > 0.75 * LIMIT:
    for m in big_outputs(messages):
        path = save(m.content)
        m.content = f"(saved to {path})"       # 1. move out

    old, recent = split(messages)
    messages = [summary(old), *recent]          # 2. sum up

messages.append(read("todo.md"))                # 3. say the goal`,
  refs: [
    { ref: R.contextEng, why: 'Compaction and note-taking for long tasks.' },
    { ref: R.manus, why: 'Files as memory, and re-reading todo.md.' },
    { ref: R.compaction, why: 'Server-side compaction you can switch on.' },
    { ref: R.contextEdit, why: 'Clearing old tool results automatically.' },
    { ref: R.lostMiddle, why: 'Why the middle is easy to miss.' },
  ],
  preview: 4,
  render(s) {
    const o = k(s, 1, 0.1, 0.65);
    const c = k(s, 2, 0.1, 0.75);
    const g = k(s, 3, 0.15, 0.7);
    const L = 60;
    const Y = 120;
    const HT = 68;
    const fillIn = (i: number) => k(s, 0, i * 0.11, 0.3 + i * 0.11);
    const items = [
      { id: 'sys', w: 108, l: 'system', fill: C.ink, tc: C.bg },
      { id: 'talk1', w: lerp(112, 72, c), l: 'history', fill: C.slate, tc: C.bg },
      { id: 'logA', w: lerp(160, 44, o), l: 'tool out', fill: '#d3d9e3', tc: C.ink },
      { id: 'goal', w: 80, l: 'goal', fill: C.blue, tc: C.bg },
      { id: 'talk2', w: lerp(112, 72, c), l: 'history', fill: C.slate, tc: C.bg },
      { id: 'logB', w: lerp(148, 44, o), l: 'tool out', fill: '#d3d9e3', tc: C.ink },
      { id: 'now', w: 84, l: 'recent', fill: C.slate, tc: C.bg },
    ];
    let x = L + 6;
    const out: string[] = [];
    const pos: Record<string, number> = {};
    items.forEach((b, i) => {
      const p = fillIn(i);
      const w = b.w;
      pos[b.id] = x + w / 2;
      const isLog = b.id.startsWith('log');
      const isTalk = b.id.startsWith('talk');
      const faded = b.id === 'goal' ? lerp(1, 0.45, g) : 1;
      out.push(group(p * faded, rect(x + w / 2, Y, w, HT, { fill: b.fill, rx: 6 }),
        isLog ? text(x + w / 2, Y, b.l, { w: 600, fill: b.tc, op: clamp(1 - o * 3) }) + rect(x + w / 2, Y, 14, 18, { fill: C.bg, stroke: C.slate, rx: 3, op: clamp(o * 3 - 2) })
        : isTalk ? text(x + w / 2, Y, b.l, { w: 600, fill: b.tc, op: 1 - clamp(c * 2.4) }) + text(x + w / 2, Y, 'Σ', { w: 600, size: 15, fill: b.tc, op: clamp(c * 2.4 - 1.4) })
        : text(x + w / 2, Y, b.l, { w: 600, size: 16, fill: b.tc })));
      x += w + 4;
    });
    const todoX = x + 62 - 0;
    out.push(group(g, rect(todoX, Y + (1 - g) * 30, 120, HT, { fill: C.blue, rx: 6 }), text(todoX, Y + (1 - g) * 30, 'todo.md', { w: 600, fill: C.bg })));
    const used = items.reduce((a, b, i) => a + b.w * fillIn(i), 0) + 120 * g;
    const fx = [300, 560];
    const files = ['log_a.txt', 'log_b.txt'].map((l, i) => {
      const id = i ? 'logB' : 'logA';
      const sx = pos[id];
      const y = lerp(Y, 318, o);
      const xx = lerp(sx, fx[i], o);
      return o > 0.01
        ? group(clamp(o * 4), rect(xx, y, 150, 56, { fill: '#d3d9e3', rx: 6 }), text(xx, y, l, { w: 600, op: clamp(o * 6 - 5) }))
        : '';
    });
    return [
      heading(L, 54, 'Context window'),
      text(900, 54, `${Math.round((used / 834) * 100)}% of budget`, { a: 'e', size: 18, w: 600 }),
      rect(480, Y, 846, 84, { fill: 'none', stroke: C.line, rx: 10 }),
      heading(L, 318, 'Filesystem', {}),
      rect(430, 318, 480, 84, { fill: 'none', stroke: C.faint, dash: true, rx: 10 }),
      ...files,
      ...out,
    ].join('');
  },
};

