import type { Pattern } from '../core/types';
import { C, cell, clamp, cross, curve, group, heading, k, lerp, mix, node, poly, pulse, rect, send, swap, text, tick, wire } from '../core/kit';
import { R } from './refs';

/* ------------------------------------------------------------------ 7.3 */

const DOCS = ['design-docs/', 'exec-plans/', 'product-specs/', 'references/', 'QUALITY_SCORE.md'];
const dy = (i: number) => 98 + i * 62;
const rA = curve(240, 160, 330, dy(1));
const rB = curve(610, dy(1), 704, 190);

export const repoRecord: Pattern = {
  id: 'repo-system-of-record',
  fig: '7.3',
  chapter: 'ch-7',
  name: 'Repository as system of record',
  idea: 'AGENTS.md is a table of contents into a structured docs/ directory the agent reads on demand.',
  legend: [['light', 'instruction block'], ['blue', 'loaded on demand'], ['dash', 'stale']],
  steps: [
    { text: 'A monolithic AGENTS.md crowds context and rots.', dur: 2.6 },
    { text: 'AGENTS.md becomes a table of contents into docs/.', dur: 3.4 },
    { text: 'Progressive disclosure: the agent follows one pointer.', dur: 3.6 },
    { text: 'A doc-gardening agent finds stale docs and opens a fix-up PR.', dur: 3.6 },
  ],
  use: 'Agents need project knowledge that outgrows one instruction file.',
  avoid: 'Knowledge kept in chat or wikis: what the agent cannot read does not exist.',
  code: `AGENTS.md            # ~100 lines, pointers only
ARCHITECTURE.md
docs/
    design-docs/
    exec-plans/      # active/, completed/, tech-debt-tracker.md
    product-specs/
    references/
    QUALITY_SCORE.md`,
  refs: [
    { ref: R.oaiHarness, why: 'Where this layout comes from.' },
    { ref: R.ccMemory, why: 'The CLAUDE.md equivalent.' },
    { ref: R.contextEng, why: 'Just-in-time context.' },
  ],
  preview: 3,
  render(s) {
    const split = (i: number) => k(s, 1, 0.05 + i * 0.03, 0.5 + i * 0.03);
    const lines: string[] = [];
    for (let i = 0; i < 14; i++) {
      const y0 = 90 + i * 20;
      const p = k(s, 0, i * 0.04, 0.3 + i * 0.04);
      if (i < 4) lines.push(rect(150, y0, 132, 9, { fill: C.slate, rx: 2, op: p }));
      else {
        const j = i - 4;
        const m = split(j);
        lines.push(rect(lerp(150, 470, m), lerp(y0, dy(j % 5), m), lerp(132, 60, m), 9, { fill: '#c9d0db', rx: 2, op: p * (1 - k(s, 1, 0.66 + j * 0.01, 0.8 + j * 0.01)) }));
      }
    }
    const label = k(s, 1, 0.8, 1);
    const load = k(s, 2, 0.66, 0.92);
    const pick = clamp(pulse(s, 2.28, 2.36, 9, 10));
    const stale = pulse(s, 3.05, 3.25, 3.55, 3.75);
    const mainH = lerp(lerp(0, 264, k(s, 0, 0.3, 0.9)), 60, k(s, 1, 0.3, 0.8));
    return [
      heading(60, 40, 'AGENTS.md'), heading(330, 40, 'docs/', { op: label }), heading(704, 40, 'Context window'),
      rect(150, 222, 180, 310, { stroke: C.line }),
      ...DOCS.map((_, i) => rect(470, dy(i), 280, 46, { stroke: mix(i === 1 ? mix(C.line, C.blue, pick) : C.line, C.ink, i === 2 ? stale : 0), dash: i === 2 && stale > 0.5, op: label, sw: 1.4 })),
      ...lines,
      ...DOCS.map((d, i) => text(348, dy(i), d, { a: 's', mono: true, size: 15, op: label, fill: i === 1 ? mix(C.ink, C.blue, pick) : C.ink })),
      text(594, dy(2), 'stale', { a: 'e', size: 15, op: stale }), tick(584, dy(2), k(s, 3, 0.78, 0.95), 11),
      wire(rA, { p: k(s, 2, 0.02, 0.2), on: 1, arrow: true }), wire(rB, { p: k(s, 2, 0.36, 0.55), on: 1 }),
      send(rA, k(s, 2, 0.08, 0.36)), send(rB, k(s, 2, 0.42, 0.72)),
      rect(802, 222, 196, 310, { fill: 'none', stroke: mix(C.line, C.ink, pulse(s, 0.6, 0.9, 1.2, 1.5)) }),
      rect(802, 84 + mainH / 2, 164, mainH, { fill: '#d3d9e3', op: mainH > 2 ? 1 : 0 }),
      text(802, 114, 'AGENTS.md', { w: 600, size: 15, op: k(s, 0, 0.7, 1) }),
      group(load, rect(802, 190, 164, 60, { fill: C.blue }), text(802, 190, 'exec-plans/', { w: 600, size: 15, fill: C.bg })),
      text(470, 394, 'fix-up PR', { w: 600, fill: C.blue, op: k(s, 3, 0.8, 1) }),
    ].join('');
  },
};

/* ------------------------------------------------------------------ 7.4 */

const LAYERS = ['Types', 'Config', 'Repo', 'Service', 'Runtime', 'UI'];
const lx = (i: number) => 112 + i * 147;
const viol = poly([[lx(4), 108], [lx(4), 66], [lx(1), 66], [lx(1), 108]], 20);
const mEdit = poly([[270, 296], [688, 296]]);
const mFix = poly([[688, 336], [270, 336]]);

export const mechanicalEnforcement: Pattern = {
  id: 'mechanical-enforcement',
  fig: '7.4',
  chapter: 'ch-7',
  name: 'Mechanical enforcement',
  idea: 'Linters and structural tests enforce invariants, and their error messages carry remediation into context.',
  legend: [['blue', 'message in flight'], ['dash', 'violation']],
  steps: [
    { text: 'Architectural invariant: dependencies only point forward.', dur: 3 },
    { text: 'An agent edit introduces a backward dependency.', dur: 3 },
    { text: 'The linter error injects remediation into context.', dur: 3.4 },
    { text: 'The agent self-corrects; the invariant holds at any throughput.', dur: 3.6 },
  ],
  use: 'Agent throughput exceeds human review capacity.',
  avoid: 'Prose-only rules, and errors that say what failed but not how to fix it.',
  code: `# structural test, run as a hook and in CI
for edge in import_graph(domain):
    if layer(edge.dst) < layer(edge.src):
        fail(f"""{edge}: backward dependency.
        Fix: expose it through Providers,
        see ARCHITECTURE.md#layers""")`,
  refs: [
    { ref: R.oaiHarness, why: 'Custom linters with remediation instructions.' },
    { ref: R.osmani, why: 'Hooks: silent success, verbose failure.' },
    { ref: R.lcHarness, why: 'Hooks and middleware.' },
  ],
  preview: 2.5,
  render(s) {
    const ap = (i: number) => k(s, 0, i * 0.1, 0.3 + i * 0.1);
    const bad = k(s, 1, 0.5, 0.95) * (1 - k(s, 3, 0.5, 0.75));
    const agent = clamp(pulse(s, 1.0, 1.1, 1.3, 1.45) + pulse(s, 2.82, 2.92, 3.1, 3.2));
    const lint = clamp(pulse(s, 2.02, 2.12, 2.35, 2.5) + pulse(s, 3.42, 3.5, 3.9, 10));
    const base = k(s, 1, 0, 0.12);
    return [
      ...LAYERS.slice(1).map((_, i) => wire(poly([[lx(i) + 55, 138], [lx(i + 1) - 56, 138]]), { p: ap(i + 1) })),
      wire(viol, { p: k(s, 1, 0.5, 0.95), dash: true, stroke: C.ink, op: 1 - k(s, 3, 0.5, 0.75) }),
      ...LAYERS.map((l, i) => node(lx(i), 138, 110, 58, l, { op: ap(i) })),
      text((lx(1) + lx(4)) / 2, 40, 'backward dependency', { w: 600, op: bad }),
      cross(lx(4) + 50, 108, k(s, 2, 0.1, 0.25) * (1 - k(s, 3, 0.5, 0.7)), 12),
      tick(lx(5) + 50, 108, k(s, 3, 0.8, 1), 12),
      group(base,
        wire(mEdit), wire(mFix),
        text(479, 270, 'edit', { fill: mix(C.muted, C.blue, clamp(pulse(s, 1.1, 1.2, 1.5, 1.6) + pulse(s, 3.1, 3.2, 3.5, 3.6))) }),
        text(479, 364, 'error + remediation', { fill: mix(C.muted, C.blue, pulse(s, 2.3, 2.45, 2.85, 2.95)) })),
      send(mEdit, s < 2 ? k(s, 1, 0.1, 0.5) : k(s, 3, 0.1, 0.5)), send(mFix, k(s, 2, 0.35, 0.82)),
      node(180, 316, 180, 88, 'Agent', { on: agent, op: base, size: 19 }),
      node(780, 316, 184, 88, 'Structural linter', { on: lint, op: base, size: 18 }),
    ].join('');
  },
};

/* ------------------------------------------------------------------ 7.6 */

const pGen = curve(212, 200, 350, 112);
const pDown = poly([[410, 150], [410, 280]]);
const pUp = poly([[470, 280], [470, 150]]);
const pApp = curve(530, 112, 692, 176);
const pQa = curve(530, 318, 692, 254);

export const plannerGenEval: Pattern = {
  id: 'planner-generator-evaluator',
  fig: '7.6',
  chapter: 'ch-7',
  name: 'Planner-generator-evaluator',
  idea: 'A planner writes the spec; generator and evaluator agree on a sprint contract, then iterate against it.',
  legend: [['blue', 'active / passed'], ['ink', 'failed criterion']],
  steps: [
    { text: 'The planner expands a short prompt into a product spec.', dur: 2.8 },
    { text: 'Generator and evaluator negotiate a sprint contract before any code.', dur: 4.4 },
    { text: 'The generator builds; the evaluator drives the live app with Playwright.', dur: 4.6 },
    { text: 'One failed criterion fails the sprint; bugs feed the next build.', dur: 5 },
  ],
  use: 'Long builds where self-evaluation is too lenient to trust.',
  avoid: 'Tasks inside the model’s solo capability: the overhead is large.',
  code: `spec = planner(prompt)

for sprint in spec:
    contract = negotiate(generator, evaluator, sprint)
    while True:
        generator.build(contract)
        bugs = evaluator.run(contract, playwright)
        if not bugs: break      # every criterion clears its threshold
        generator.receive(bugs)`,
  refs: [
    { ref: R.harnessApps, why: 'The three-agent harness, with costs.' },
    { ref: R.evals, why: 'Building graders you can trust.' },
    { ref: R.effectiveAgents, why: 'The evaluator-optimizer it extends.' },
  ],
  preview: 3,
  render(s) {
    const g = clamp(pulse(s, 0.85, 0.95, 1.1, 1.2) + pulse(s, 1.86, 1.92, 2.14, 2.22) + pulse(s, 3.3, 3.36, 3.44, 3.52));
    const e = clamp(pulse(s, 1.34, 1.4, 1.5, 1.6) + pulse(s, 2.4, 2.46, 2.62, 2.7) + pulse(s, 3.64, 3.68, 3.76, 3.82));
    const contract = k(s, 1, 0.84, 1);
    const built = k(s, 2, 0.36, 0.5);
    const mark = (i: number) => k(s, 2, 0.8 + i * 0.04, 0.9 + i * 0.03);
    const fixed = k(s, 3, 0.9, 1);
    const CR = ['Criterion 1', 'Criterion 2', 'Criterion 3', 'Criterion 4'];
    return [
      wire(pGen), wire(pDown), wire(pUp), wire(pApp), wire(pQa),
      send(pGen, k(s, 0, 0.45, 0.88)),
      send(pDown, k(s, 1, 0.08, 0.36)), send(pUp, s < 2 ? k(s, 1, 0.54, 0.84) : k(s, 3, 0.06, 0.3)),
      send(pApp, s < 3 ? k(s, 2, 0.08, 0.36) : k(s, 3, 0.4, 0.6)), send(pQa, s < 3 ? k(s, 2, 0.54, 0.8) : k(s, 3, 0.7, 0.9)),
      node(136, 215, 152, 80, 'Planner', { on: pulse(s, 0.05, 0.2, 0.6, 0.8), size: 18 }),
      node(440, 112, 180, 76, 'Generator', { on: g, size: 18 }),
      node(440, 318, 180, 76, 'Evaluator', { on: e, size: 18 }),
      text(490, 215, 'sprint contract', { a: 's', fill: C.blue, w: 600, op: contract * (1 - k(s, 3, 0, 0.06)) }),
      text(490, 215, 'bugs', { a: 's', w: 600, op: pulse(s, 3.08, 3.14, 3.4, 3.5) }),
      rect(790, 215, 196, 250, { stroke: mix(C.line, C.ink, built), sw: lerp(1.3, 1.6, built) }),
      text(790, 118, 'Running app', { w: 600, size: 17 }),
      ...CR.map((l, i) => text(712, 166 + i * 46, l, { a: 's', size: 15, op: lerp(0.35, 1, contract) })),
      ...CR.map((_, i) => (i === 2 ? cross(864, 166 + i * 46, mark(i) * (1 - k(s, 3, 0.78, 0.88)), 11) + tick(864, 166 + i * 46, fixed, 11) : tick(864, 166 + i * 46, mark(i), 11))),
    ].join('');
  },
};

/* ------------------------------------------------------------------ 7.7 */

const bExec = poly([[462, 98], [700, 98]]);
const bRes = poly([[700, 134], [462, 134]]);
const bMcp = curve(462, 148, 700, 262);
const bEmit = poly([[310, 160], [310, 292]]);
const bGet = poly([[414, 292], [414, 160]]);

export const brainHands: Pattern = {
  id: 'brain-hands-session',
  fig: '7.7',
  chapter: 'ch-7',
  name: 'Decoupling brain, hands and session',
  idea: 'Harness, sandbox and event log sit behind stable interfaces, so each can fail and be replaced alone.',
  legend: [['blue', 'active'], ['dash', 'crashed']],
  steps: [
    { text: 'Brain (LLM + harness), hands (sandbox), session (event log).', dur: 2.6 },
    { text: 'Every step: execute() on a hand, emitEvent() to the session.', dur: 4.8 },
    { text: 'The container dies: a tool error returns, a fresh one is provisioned.', dur: 4 },
    { text: 'The harness crashes: wake(sessionId) resumes from the last event.', dur: 4.2 },
  ],
  use: 'Hosted agents that must survive crashes and scale independently.',
  avoid: 'One container for everything, with credentials reachable from generated code.',
  code: `execute(name, input) -> string     # hands
emitEvent(id, event)               # session: durable write
provision({ resources })           # fresh sandbox

# recovery
wake(sessionId)
events = getSession(sessionId)
resume(from=events[-1])`,
  refs: [
    { ref: R.managed, why: 'The architecture shown here.' },
    { ref: R.sandbox, why: 'Filesystem and network isolation.' },
    { ref: R.factors, why: 'Stateless agents, external state.' },
  ],
  preview: 2.2,
  render(s) {
    const dead = k(s, 2, 0.18, 0.34) * (1 - k(s, 2, 0.68, 0.84));
    const crash = k(s, 3, 0.06, 0.22) * (1 - k(s, 3, 0.4, 0.56));
    const ev = (i: number) =>
      i < 2 ? k(s, 0, 0.5 + i * 0.15, 0.75 + i * 0.15) : i < 4 ? k(s, 1, 0.3 + (i - 2) * 0.5, 0.44 + (i - 2) * 0.5) : i < 6 ? k(s, 2, 0.5 + (i - 4) * 0.4, 0.6 + (i - 4) * 0.38) : i < 7 ? k(s, 3, 0.9, 1) : 0;
    const brain = clamp(pulse(s, 0.1, 0.3, 0.9, 1.05) + k(s, 3, 0.62, 0.78));
    const hand = clamp(pulse(s, 1.52, 1.58, 1.64, 1.72) + k(s, 2, 0.8, 0.95) * (1 - k(s, 3, 0, 0.1)));
    return [
      wire(bExec), wire(bRes), wire(bMcp), wire(bEmit), wire(bGet),
      send(bEmit, s < 2 ? (s < 1.5 ? k(s, 1, 0.04, 0.3) : k(s, 1, 0.8, 0.98)) : 0),
      send(bExec, s < 2 ? k(s, 1, 0.3, 0.52) : 0), send(bRes, s < 2 ? k(s, 1, 0.58, 0.8) : k(s, 2, 0.34, 0.6), { bad: s > 2 }),
      send(bGet, k(s, 3, 0.5, 0.84)),
      rect(362, 116, 198, 84, { stroke: mix(mix(C.line, C.blue, brain), C.ink, crash), sw: lerp(1.4, 2, Math.max(brain, crash)), dash: crash > 0.5 }),
      group(lerp(1, 0.4, crash), text(362, 105, 'LLM + harness', { w: 600, size: 17, fill: mix(C.ink, C.blue, brain) }), text(362, 130, 'brain', { size: 15, fill: C.muted })),
      cross(461, 74, crash, 12),
      rect(800, 116, 198, 84, { stroke: mix(mix(C.line, C.blue, hand), C.ink, dead), sw: lerp(1.4, 2, Math.max(hand, dead)), dash: dead > 0.5 }),
      group(lerp(1, 0.4, dead), text(800, 105, 'Sandbox', { w: 600, size: 17, fill: mix(C.ink, C.blue, hand) }), text(800, 130, 'hands', { size: 15, fill: C.muted })),
      cross(899, 74, dead, 12),
      node(800, 262, 198, 72, 'MCP proxy', { sub: 'vault credentials' }),
      text(581, 74, 'execute()', { mono: true, size: 15, fill: mix(C.muted, C.blue, pulse(s, 1.3, 1.36, 1.5, 1.56)) }),
      text(292, 226, 'emitEvent()', { a: 'e', mono: true, size: 15, fill: mix(C.muted, C.blue, clamp(pulse(s, 1.02, 1.1, 1.3, 1.36) + pulse(s, 1.8, 1.84, 1.95, 2))) }),
      swap(432, 226, ['getSession()', 'wake()'], k(s, 3, 0.34, 0.56), { a: 's', mono: true, size: 15, fill: mix(C.muted, C.blue, pulse(s, 3.4, 3.5, 9, 10)) }),
      heading(62, 330, 'Session'),
      rect(404, 330, 528, 64, { fill: 'none', stroke: C.line }),
      ...Array.from({ length: 9 }, (_, i) => cell(168 + i * 58, 330, 40, { stroke: C.faint, dash: true, sw: 1.2, op: 1 - ev(i) })),
      ...Array.from({ length: 9 }, (_, i) => cell(168 + i * 58, 330, 40, { fill: mix(C.slate, C.blue, ev(i) * (1 - ev(i + 1))), op: ev(i) })),
    ].join('');
  },
};

/* ------------------------------------------------------------------ 7.8 */

const COLS = ['Sonnet 4.5', 'Opus 4.5', 'Opus 4.6'];
const ROWS: [string, (string | null)[]][] = [
  ['Context reset', ['required', null, null]],
  ['Sprint decomposition', ['per feature', 'per sprint', null]],
  ['Planner', ['initializer', 'planner', 'planner']],
  ['Evaluator', [null, 'per sprint', 'end of run']],
];

export const harnessAblation: Pattern = {
  id: 'harness-ablation',
  fig: '7.8',
  chapter: 'ch-7',
  name: 'Harness ablation',
  idea: 'Every component encodes an assumption about model limits; re-test it on each model release.',
  legend: [['blue', 'load-bearing'], ['dash', 'absent or removed']],
  steps: [
    { text: 'Each component encodes an assumption about model limits.', dur: 3 },
    { text: 'Opus 4.5: context resets become dead weight.', dur: 3 },
    { text: 'Opus 4.6: sprint decomposition is ablated.', dur: 3 },
    { text: 'Planner and evaluator remain load-bearing.', dur: 2.4 },
  ],
  use: 'A new model ships: remove one component at a time and re-measure.',
  avoid: 'Carrying scaffolding forward by default, or rebuilding everything at once.',
  code: `for component in harness:
    score = evaluate(harness.without(component), model)
    if score >= baseline - tolerance:
        harness.remove(component)      # no longer load-bearing`,
  refs: [
    { ref: R.harnessApps, why: 'Which components were removed, and why.' },
    { ref: R.harness, why: 'The earlier initializer harness.' },
    { ref: R.managed, why: 'Interfaces that outlast any one harness.' },
  ],
  preview: 4,
  render(s) {
    const cx = (i: number) => 400 + i * 200;
    const ry = (i: number) => 124 + i * 72;
    const keep = k(s, 3, 0.15, 0.6);
    const col = (c: number, r: number) => (c === 0 ? k(s, 0, 0.1 + r * 0.14, 0.4 + r * 0.14) : k(s, c, 0.1 + r * 0.14, 0.45 + r * 0.14));
    return [
      ...COLS.map((l, c) => text(cx(c), 58, l, { w: 600, size: 17, op: lerp(0.35, 1, c === 0 ? 1 : k(s, c, 0, 0.2)) })),
      ...ROWS.map(([l], r) => text(60, ry(r), l, { a: 's', w: 600, size: 16, fill: r > 1 ? mix(C.ink, C.blue, keep) : C.ink })),
      ...ROWS.flatMap(([, cells], r) => cells.map((v, c) => {
        const p = col(c, r);
        const dimmed = r < 2 || c < 2 ? lerp(1, 0.4, keep) : 1;
        return v === null
          ? rect(cx(c), ry(r), 168, 50, { stroke: C.line, dash: true, op: p * dimmed, sw: 1.3 })
          : group(p * dimmed, rect(cx(c), ry(r), 168, 50, { fill: C.blue }), text(cx(c), ry(r), v, { fill: C.bg, w: 600, size: 15.5 }));
      })),
      ...ROWS.flatMap(([, cells], r) => cells.slice(1).map((_, j) => wire(poly([[cx(j) + 86, ry(r)], [cx(j + 1) - 87, ry(r)]]), { p: k(s, j + 1, 0.02 + r * 0.14, 0.2 + r * 0.14), op: lerp(1, 0.4, keep) }))),
    ].join('');
  },
};
