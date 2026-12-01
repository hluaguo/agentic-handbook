import type { Pattern } from '../core/types';
import { C, cell, clamp, cross, curve, group, heading, hline, k, lerp, mix, node, poly, pulse, rect, send, slot, swap, text, tick, vline, wire } from '../core/kit';
import { R } from './refs';

/* ------------------------------------------------------------------ 3.1 */

const APPS = ['IDE agent', 'Chat host', 'CLI agent', 'Custom host'];
const SRV = ['GitHub', 'Postgres', 'Filesystem'];
const ay = [66, 156, 246, 336];
const sy = [96, 201, 306];
const cPair = poly([[214, 246], [388, 246]]);
const cPair2 = poly([[572, 201], [746, 201]]);

export const mcpArchitecture: Pattern = {
  id: 'mcp-architecture',
  fig: '3.1',
  chapter: 'ch-3',
  name: 'Model Context Protocol (MCP)',
  idea: 'A JSON-RPC standard that collapses M×N integrations into M+N.',
  legend: [['grey', 'adapter'], ['blue', 'JSON-RPC call']],
  steps: [
    { text: 'Bespoke connectors: M × N = 12 integrations.', dur: 2.6 },
    { text: 'MCP: one JSON-RPC protocol, M + N = 7 adapters.', dur: 3 },
    { text: 'Server primitives: Tools, Resources, Prompts.', dur: 3 },
    { text: 'Any host invokes any server via tools/call.', dur: 3.6 },
  ],
  use: 'Tools must be portable across hosts.',
  avoid: 'Eagerly loading every server schema: pair with tool search or Code Mode.',
  code: `# what can this server do?
-> { method: "tools/list" }
<- { tools: [{ name: "query_sql", ... }] }

# use one of its tools
-> { method: "tools/call",
     params: { name: "query_sql", arguments: { sql } } }
<- { content: [{ type: "text", text: "42 rows" }] }`,
  refs: [
    { ref: R.mcpArch, why: 'The clearest overview of hosts, clients and servers.' },
    { ref: R.mcpSpec, why: 'The full standard.' },
    { ref: R.codeExec, why: 'What to do when many servers flood the context.' },
    { ref: R.writingTools, why: 'Making the tools behind MCP good.' },
  ],
  preview: 2.9,
  render(s) {
    const m = k(s, 1, 0.1, 0.8);
    const three = (i: number) => k(s, 2, 0.1 + i * 0.25, 0.35 + i * 0.25);
    const wires: string[] = [];
    const draw = k(s, 0, 0.1, 0.9);
    const dim = lerp(1, 0.4, k(s, 2, 0, 0.2));
    ay.forEach((a, i) =>
      sy.forEach((b, j) => {
        const mid = (a + b) / 2;
        const L = curve(214, a, 480, lerp(mid, a, m));
        const Rr = curve(480, lerp(mid, b, m), 746, b);
        wires.push(wire(L, { arrow: false, p: clamp(draw * 2) }), wire(Rr, { arrow: false, p: clamp(draw * 2 - 1) }));
      }));
    const a1 = pulse(s, 3.02, 3.08, 3.3, 3.4);
    const b1 = pulse(s, 3.6, 3.68, 9, 10);
    return [
      group(s > 2 ? dim : 1, ...wires),
      send(cPair, k(s, 3, 0.1, 0.4)), send(cPair2, k(s, 3, 0.48, 0.74)),
      ...APPS.map((l, i) => node(136, ay[i], 156, 58, l, { on: i === 2 ? a1 : 0 })),
      ...SRV.map((l, i) => node(824, sy[i], 156, 64, l, { on: i === 1 ? b1 : 0 })),
      rect(480, 201, 184, 328, { stroke: C.ink, sw: 2, rx: 12, op: k(s, 1, 0.05, 0.4) }),
      group(
        k(s, 1, 0.45, 0.8),
        text(480, 64, 'MCP', { size: 20, w: 600 }),
        ...['Tools', 'Resources', 'Prompts'].map((l, i) =>
          group(three(i), rect(480, 130 + i * 82, 152, 58, { fill: C.blueWash, stroke: C.blue }), text(480, 130 + i * 82, l, { w: 600, size: 16 }))),
      ),
      swap(480, 396, ['M × N = 12 integrations', 'M + N = 7 adapters'], k(s, 1, 0.3, 0.8), { w: 600, size: 18, fill: mix(C.ink, C.blue, k(s, 1, 0.5, 0.8)), op: k(s, 0, 0.5, 0.9) }),
    ].join('');
  },
};

/* ------------------------------------------------------------------ 3.2 */

const FOLD = ['git', 'database', 'pdf', 'excel', 'deploy'];
const fy = (i: number) => 88 + i * 58;
const wOpen = poly([[268, fy(2) + 22], [346, fy(2) + 22]]);
const wRead = curve(556, 158, 634, 218);
const wRun = curve(556, 262, 634, 322);

export const agentSkills: Pattern = {
  id: 'agent-skills',
  fig: '3.2',
  chapter: 'ch-3',
  name: 'Agent Skills (SKILL.md)',
  idea: 'Filesystem-based procedural knowledge, loaded through progressive disclosure.',
  legend: [['blue', 'just loaded'], ['light', 'in context'], ['dash', 'not loaded']],
  steps: [
    { text: 'Level 1: only name + description metadata is preloaded.', dur: 2.6 },
    { text: 'The task matches a skill description.', dur: 2.6 },
    { text: 'Level 2: SKILL.md is read and appended to context.', dur: 3 },
    { text: 'Level 3: the bundled script executes; only stdout returns.', dur: 3.4 },
  ],
  use: 'Repeatable domain procedures with bundled scripts.',
  avoid: 'Monolithic SKILL.md files and untrusted skills: they execute code.',
  code: `skills/pdf/
    SKILL.md
    scripts/extract.py

# SKILL.md
---
name: pdf
description: Read tables and forms from PDF files.
---
1. Run scripts/extract.py <file>
2. Check the totals
3. Return JSON`,
  refs: [
    { ref: R.skills, why: 'The idea and the three loading levels.' },
    { ref: R.skillsSpec, why: 'The open folder format.' },
    { ref: R.skillsDocs, why: 'How to use skills in the API.' },
    { ref: R.contextEng, why: 'Why loading less works better.' },
  ],
  preview: 4,
  render(s) {
    const match = k(s, 1, 0.3, 0.55);
    const open = k(s, 1, 0.55, 0.95);
    const read = k(s, 2, 0.55, 0.85);
    const run = k(s, 3, 0.65, 0.9);
    const onSkill = pulse(s, 2.05, 2.2, 2.9, 3.05);
    const onRun = pulse(s, 3.05, 3.2, 9, 10);
    return [
      heading(58, 50, 'Filesystem'), heading(348, 50, 'skills/pdf/'), heading(636, 50, 'Context window'),
      wire(wOpen, { p: open, on: 1 }), wire(wRead, { p: k(s, 2, 0.1, 0.4), on: 1 }), wire(wRun, { p: k(s, 3, 0.1, 0.4), on: 1 }),
      send(wRead, k(s, 2, 0.2, 0.6)), send(wRun, k(s, 3, 0.25, 0.68)),
      ...FOLD.map((l, i) => {
        const hot = i === 2 ? match : 0;
        return group(
          i === 2 ? 1 : lerp(1, 0.45, match),
          rect(162, fy(i) + 22, 208, 44, { fill: mix(C.bg, C.blueWash, hot), stroke: mix(C.line, C.blue, hot), rx: 6, sw: lerp(1.4, 2.2, hot) }),
          text(78, fy(i) + 22, `skills/${l}`, { a: 's', mono: true, size: 15, w: hot > 0.5 ? 600 : 400, fill: mix(C.ink, C.blue, hot) }),
        );
      }),
      rect(452, 214, 208, 258, { stroke: C.faint, dash: true, rx: 10, fill: 'none' }),
      group(open, rect(452, 158, 176, 72, { fill: mix(C.bg, C.blueWash, onSkill), stroke: mix(C.line, C.blue, onSkill), rx: 6 }), text(452, 147, 'SKILL.md', { mono: true, w: 600, size: 16 }), text(452, 171, 'instructions', { size: 15, fill: C.muted }),
        rect(452, 262, 176, 72, { fill: mix(C.bg, C.blueWash, onRun), stroke: mix(C.line, C.blue, onRun), rx: 6 }), text(452, 251, 'extract.py', { mono: true, w: 600, size: 16 }), text(452, 275, 'bundled script', { size: 15, fill: C.muted })),
      slot(636, 78, 266, 44, 'system: skill metadata ×5', k(s, 0, 0.3, 0.7)),
      slot(636, 136, 266, 44, 'user: parse invoice.pdf', k(s, 1, 0.02, 0.25)),
      slot(636, 194, 266, 44, 'tool_result: SKILL.md', read, { blue: 1 - k(s, 3, 0.02, 0.2) }),
      slot(636, 252, 266, 44, 'tool_use: extract.py', k(s, 3, 0.02, 0.2)),
      slot(636, 310, 266, 44, 'tool_result: stdout JSON', run, { blue: 1 }),
      
    ].join('');
  },
};

/* ------------------------------------------------------------------ 3.3 */

export const toolDisclosure: Pattern = {
  id: 'progressive-tool-disclosure',
  fig: '3.3',
  chapter: 'ch-3',
  name: 'Progressive tool disclosure',
  idea: 'Deferred schemas are discovered by tool search and loaded just in time.',
  legend: [['light', 'tool schema'], ['ink', 'tool_search'], ['blue', 'retrieved schema']],
  steps: [
    { text: 'Eager loading: all schemas saturate the prefix.', dur: 3.4 },
    { text: 'defer_loading: only the tool_search meta-tool stays.', dur: 3.2 },
    { text: 'tool_search retrieves the top-k relevant schemas.', dur: 3.2 },
    { text: 'Just-in-time loading: k schemas enter context.', dur: 3 },
  ],
  use: 'Large tool catalogs or several MCP servers.',
  avoid: 'Hot-path tools: keep them eager to skip the discovery hop.',
  code: `tools = [
    { type: "tool_search" },                    # always loaded
    { name: "refund_order", defer_loading: True, ... },
    { name: "find_order",   defer_loading: True, ... },
    # ...dozens more, all deferred
]

# model:  tool_search("refund an order")
# result: refund_order, find_order  -> now loaded`,
  refs: [
    { ref: R.advTools, why: 'Tool search, explained with token numbers.' },
    { ref: R.toolSearch, why: 'How to turn it on.' },
    { ref: R.codeModeMcp, why: 'The same goal with a tiny code interface.' },
    { ref: R.writingTools, why: 'Names that search can find.' },
  ],
  preview: 3.1,
  param: { label: 'Tools', min: 20, max: 60, step: 10, value: 40 },
  render(s, count) {
    const perRow = 10;
    const hits = [Math.min(13, count - 2), Math.min(16, count - 1)];
    const src = (i: number): [number, number] => [86 + (i % perRow) * 34, 120 + Math.floor(i / perRow) * 34];
    const dst = (i: number): [number, number] => [566 + (i % perRow) * 34, 120 + Math.floor(i / perRow) * 34];
    const sq: string[] = [];
    const searchP = k(s, 2, 0.15, 0.75);
    for (let i = 0; i < count; i++) {
      const col = i % perRow;
      const d = ((perRow - 1 - col) / perRow) * 0.38;
      const b = (col / perRow) * 0.32;
      const go = k(s, 0, 0.08 + d, 0.54 + d) * (1 - k(s, 1, 0.05 + b, 0.5 + b));
      const hit = hits.includes(i);
      const back = hit ? k(s, 3, 0.1, 0.7) : 0;
      const h = hit ? k(s, 2, 0.6, 0.85) : 0;
      const [x0, y0] = src(i);
      const [x1, y1] = dst(i);
      const [hx, hy] = [566 + (hit ? (hits.indexOf(i) + 1) * 34 : 0), 120];
      const p = Math.max(go, 0);
      const x = lerp(lerp(x0, x1, p), hx, back);
      const y = lerp(lerp(y0, y1, p), hy, back) - Math.sin(back * Math.PI) * 14;
      const dim = hit ? 1 : lerp(1, 0.4, k(s, 2, 0.5, 0.8));
      if (back > 0) sq.push(cell(x0, y0, 24, { stroke: C.faint, dash: true, sw: 1.2 }));
      sq.push(cell(x, y, 24, { fill: mix('#c9d0db', C.blue, h), op: dim }));
    }
    const full = k(s, 0, 0.5, 0.95) * (1 - k(s, 1, 0.1, 0.6));
    const scan = searchP > 0 && searchP < 1 ? hline(70, 103 + searchP * 34 * Math.ceil(count / perRow), 408, { stroke: C.blue, sw: 2.5, op: clamp(Math.min(searchP, 1 - searchP) * 8) }) : '';
    const used = Math.round(count * clamp(k(s, 0, 0.3, 0.95) * (1 - k(s, 1, 0.1, 0.8))) + 2 * k(s, 3, 0.5, 0.75));
    return [
      heading(66, 56, `Deferred catalog: ${count} tools`), heading(546, 56, 'Context window'),
      rect(239, 205, 362, 238, { fill: 'none', stroke: C.faint, rx: 10 }),
      rect(719, 205, 362, 238, { fill: 'none', stroke: mix(C.line, C.ink, full), sw: lerp(1.5, 2.4, full), rx: 10 }),
      wire(poly([[430, 205], [528, 205]]), { op: lerp(0.5, 1, k(s, 3, 0.1, 0.3)), on: pulse(s, 3.1, 3.2, 3.8, 4) }),
      ...sq, scan,
      cell(566, 120, 24, { fill: C.ink, op: k(s, 1, 0.75, 0.95) }),
      rect(239, 370, 362, 48, { stroke: mix(C.faint, C.blue, pulse(s, 2, 2.1, 2.9, 3.1)), rx: 8 }),
      text(239, 370, 'tool_search', { fill: C.slate, op: k(s, 1, 0.7, 0.95) * (1 - k(s, 2, 0, 0.1)) }),
      text(239, 370, 'tool_search("refund order")', { fill: C.blue, w: 600, op: k(s, 2, 0.12, 0.26) }),
      text(719, 370, `Schemas in context: ${used}`, { w: 600, size: 18, fill: s > 3 ? C.blue : C.ink }),
    ].join('');
  },
};

/* ------------------------------------------------------------------ 3.4 */

export const codeMode: Pattern = {
  id: 'code-mode',
  fig: '3.4',
  chapter: 'ch-3',
  name: 'Code Mode (programmatic tool calling)',
  idea: 'The model writes code against tool APIs; intermediate results stay in the sandbox.',
  legend: [['light', 'intermediate result'], ['blue', 'matched record']],
  steps: [
    { text: 'Same query over the same API records.', dur: 2.2 },
    { text: 'JSON tool loop: intermediate results transit the context.', dur: 3.6 },
    { text: 'Code Mode: a script filters inside a sandboxed runtime.', dur: 4 },
    { text: 'Only the final return value enters context.', dur: 3 },
  ],
  use: 'Pagination, joins, filtering and multi-tool composition.',
  avoid: 'Single small calls, or no isolated runtime.',
  code: `// written by the model, run once in the sandbox
const orders = await shop.listOrders({ month: "May" });

const late = orders
    .filter(o => o.status === "late")
    .slice(0, 3);

return late;      // only this reaches the model`,
  refs: [
    { ref: R.codeMode, why: 'The idea, with clear before and after.' },
    { ref: R.codeExec, why: 'Anthropic’s version, with a worked example.' },
    { ref: R.codeModeMcp, why: 'A whole API behind two small tools.' },
    { ref: R.codeAct, why: 'Paper: code as the action format.' },
    { ref: R.sandbox, why: 'How to run that code safely.' },
  ],
  preview: 3.3,
  param: { label: 'API rows', min: 12, max: 36, step: 12, value: 36 },
  render(s, rows) {
    const cols = 12;
    const hot = [4, rows > 12 ? 17 : 7, rows > 24 ? 31 : 10];
    const left = k(s, 1, 0, 0.1);
    const half = (ox: number, code: boolean) => {
      const out: string[] = [];
      for (let i = 0; i < rows; i++) {
        const x = ox + 156 + (i % cols) * 18;
        const r = Math.floor(i / cols);
        const base = 334 + r * 18;
        const ctx = 96 + r * 18;
        const box = 218 + r * 18;
        const isHot = hot.includes(i);
        let y = base;
        let op = 1;
        if (!code) y = lerp(base, ctx, k(s, 1, 0.1 + (i / rows) * 0.35, 0.6 + (i / rows) * 0.35));
        else {
          const up = k(s, 2, 0.3 + (i / rows) * 0.15, 0.62 + (i / rows) * 0.15);
          y = lerp(base, box, up);
          if (isHot) y = lerp(y, 114, k(s, 3, 0.15, 0.8));
          else op = 1 - k(s, 2, 0.8, 0.98);
        }
        out.push(cell(x, y, 12, { fill: isHot ? C.blue : '#c3cad6', rx: 3, op }));
      }
      return out.join('');
    };
    const bx = (ox: number, y: number, l: string, o: { dash?: boolean; on?: number; strong?: number } = {}) =>
      rect(ox + 190, y, 380, 76, { dash: o.dash, stroke: mix(C.line, o.strong ? C.ink : C.blue, Math.max(o.on ?? 0, o.strong ?? 0)), sw: lerp(1.5, 2.2, Math.max(o.on ?? 0, o.strong ?? 0)), rx: 8 }) +
      text(ox + 20, y, l, { a: 's', w: 600, size: 16 });
    const dl = lerp(1, 0.4, k(s, 2, 0, 0.12));
    const dr = lerp(1, 0.4, pulse(s, 1, 1.08, 1.95, 2.05));
    return [
      group(dl, heading(60, 40, 'JSON tool loop'), bx(60, 114, 'Context', { strong: k(s, 1, 0.6, 0.95) }), bx(60, 352, 'API'), half(60, false),
        text(440, 40, `${Math.round(rows * k(s, 1, 0.2, 0.9))} rows ingested`, { a: 'e', w: 600, op: left })),
      vline(480, 40, 400),
      group(dr, heading(520, 40, 'Code Mode'), bx(520, 114, 'Context'), bx(520, 236, 'Sandbox', { dash: true, on: pulse(s, 2.05, 2.15, 2.95, 3.1) }), bx(520, 352, 'API'),
        group(k(s, 2, 0.02, 0.15), wire(poly([[560, 152], [560, 198]]), { on: 1 }), send(poly([[560, 152], [560, 198]]), k(s, 2, 0.06, 0.28))),
        text(580, 175, 'script.ts', { a: 's', size: 15, fill: C.blue, op: pulse(s, 2.06, 2.15, 2.36, 2.46) }),
        half(520, true),
        text(900, 40, '3 rows ingested', { a: 'e', w: 600, fill: C.blue, op: k(s, 3, 0.5, 0.85) })),
    ].join('');
  },
};

/* ------------------------------------------------------------------ 3.5 */

const TOOLS5 = ['search', 'read', 'edit', 'test', 'deploy'];
const PHASES: { n: string; allow: number[] }[] = [
  { n: 'Research', allow: [0, 1] },
  { n: 'Build', allow: [1, 2, 3] },
  { n: 'Ship', allow: [3, 4] },
];

export const maskDontRemove: Pattern = {
  id: 'mask-dont-remove',
  fig: '3.5',
  chapter: 'ch-3',
  name: 'Mask, don\'t remove',
  idea: 'Constrain the action space with logit masking; keep tool definitions byte-identical.',
  legend: [['blue', 'unmasked'], ['light', 'masked'], ['dash', 'removed']],
  steps: [
    { text: 'A state machine restricts the action space per phase.', dur: 2.6 },
    { text: 'Removing tool definitions invalidates the KV-cache.', dur: 3.2 },
    { text: 'Logit masking keeps the prefix byte-identical.', dur: 3 },
    { text: 'Phase transition: new mask, same cached prefix.', dur: 4 },
  ],
  use: 'Phase-gated agents with long cached prefixes.',
  avoid: 'Masking as the only authorization boundary: enforce server-side.',
  code: `ALL_TOOLS = [search, read, edit, test, deploy]   # never changes

ALLOWED = {
    "research": ["search", "read"],
    "build":    ["read", "edit", "test"],
    "ship":     ["test", "deploy"],
}

llm.create(messages, tools=ALL_TOOLS,
           allowed_tools=ALLOWED[phase])         # only this changes`,
  refs: [
    { ref: R.manus, why: 'Where “mask, don’t remove” comes from.' },
    { ref: R.promptCache, why: 'What breaks a cache, in order.' },
    { ref: R.oaiCache, why: 'The same rules at OpenAI.' },
  ],
  preview: 3.1,
  param: { label: 'FSM phase', min: 1, max: 2, step: 1, value: 1, format: (v) => PHASES[v].n },
  render(s, endPhase) {
    const x = (i: number) => 206 + i * 116;
    const rm = k(s, 1, 0.1, 0.5);
    const lost = k(s, 1, 0.5, 0.9);
    const mk = k(s, 2, 0.15, 0.6);
    const ph = k(s, 3, 0.15, 0.6);
    const allow = (i: number) => lerp(PHASES[0].allow.includes(i) ? 1 : 0, PHASES[endPhase].allow.includes(i) ? 1 : 0, ph);
    const topDim = lerp(1, 0.38, k(s, 2, 0, 0.12));
    const botDim = lerp(1, 0.38, pulse(s, 1, 1.1, 1.95, 2.05));
    const chip = (i: number, y: number, label: string, off: number, dash: number, blue: number) =>
      rect(x(i), y, 100, 48, { fill: mix(C.bg, C.blue, blue), stroke: mix(C.line, C.blue, blue), rx: 7, op: 1 - dash }) +
      group(dash, rect(x(i), y, 100, 48, { stroke: C.ink, dash: true, rx: 7 })) +
      text(x(i), y, label, { mono: true, size: 15, w: 500, fill: mix(mix(C.ink, C.muted, off), C.bg, blue), op: 1 - dash });
    return [
      heading(60, 44, 'Remove'),
      group(
        topDim,
        text(60, 104, 'tools', { a: 's', fill: C.muted }),
        ...TOOLS5.map((l, i) => chip(i, 104, l, 0, i > 1 ? rm : 0, 0)),
        heading(760, 84, 'KV-cache'),
        swap(760, 116, ['hit', 'invalidated'], lost, { a: 's', size: 17, w: 600, fill: lost > 0.5 ? C.ink : C.blue }),
        rect(438, 162, 564, 14, { fill: mix(C.blue, C.faint, lost), rx: 5 }),
        cross(744, 162, lost, 12),
      ),
      `<line x1="60" y1="204" x2="904" y2="204" stroke="${C.faint}"/>`,
      heading(60, 242, 'Mask'),
      swap(204, 242, ['phase: Research', `phase: ${PHASES[endPhase].n}`], k(s, 3, 0.02, 0.3), { a: 's', size: 17, fill: C.blue, w: 600, op: mk }),
      group(
        botDim,
        text(60, 300, 'tools', { a: 's', fill: C.muted }),
        ...TOOLS5.map((l, i) => chip(i, 300, l, mk * (1 - allow(i)) * 0.6, 0, mk * allow(i))),
        ...TOOLS5.map((_, i) => swap(x(i), 344, ['', '−∞'], mk * (1 - allow(i)), { size: 15, fill: C.muted })),
        heading(760, 284, 'KV-cache'),
        text(760, 316, 'hit', { a: 's', size: 17, w: 600, fill: C.blue }),
        rect(438, 382, 564, 14, { fill: C.blue, rx: 5 }),
        tick(744, 382, mk, 12),
      ),
    ].join('');
  },
};

