import type { Pattern } from '../core/types';
import { C, cell, clamp, cross, curve, group, heading, k, lerp, mix, node, poly, pulse, rect, send, swap, text, tick, vline, wire } from '../core/kit';
import { R } from './refs';

/* ------------------------------------------------------------------ 5.1 */

const mUser = poly([[240, 122], [240, 172]]);
const mUserUp = poly([[264, 172], [264, 122]]);
const mB = curve(208, 238, 150, 306, true);
const mT = curve(272, 238, 330, 306, true);
const hT = curve(690, 122, 618, 200, true);
const hB = curve(750, 122, 826, 200, true);
const hH = poly([[684, 240], [752, 240]]);

export const managerHandoffs: Pattern = {
  id: 'manager-vs-handoffs',
  fig: '5.1',
  chapter: 'ch-5',
  name: 'Manager vs. handoffs',
  idea: 'Agents-as-tools keeps turn ownership; handoffs transfer it.',
  legend: [['blue', 'turn owner'], ['grey', 'sub-agent']],
  steps: [
    { text: 'Blue marks turn ownership.', dur: 2.2 },
    { text: 'Manager: agents-as-tools, ownership is retained.', dur: 4.4 },
    { text: 'Handoff: control and history transfer to a peer.', dur: 3.4 },
    { text: 'The specialist owns the turn and replies directly.', dur: 3.2 },
  ],
  use: 'Manager for multi-domain synthesis; handoffs for specialist sessions.',
  avoid: 'Multi-agent topologies where one agent with more tools suffices.',
  code: `# Manager: other agents are tools
manager = Agent(
    name="Manager",
    tools=[billing.as_tool(), tech.as_tool()],
)

# Handoff: the conversation moves
triage = Agent(
    name="Triage",
    handoffs=[billing, tech],
)`,
  refs: [
    { ref: R.oaiGuide, why: 'Both patterns compared, with diagrams.' },
    { ref: R.oaiHandoffs, why: 'How a handoff works in code.' },
    { ref: R.oaiMulti, why: 'Choosing between model-led and code-led control.' },
    { ref: R.subagents, why: 'The manager style in a coding agent.' },
  ],
  preview: 4,
  render(s) {
    const own = k(s, 0, 0.35, 0.75);
    const moved = k(s, 2, 0.62, 0.95);
    const dl = lerp(1, 0.38, k(s, 2, 0, 0.12));
    const dr = lerp(1, 0.38, pulse(s, 1, 1.08, 1.95, 2.05));
    const bOn = pulse(s, 1.44, 1.5, 1.58, 1.66);
    const rev = (p: typeof mB) => poly([...p.pts].reverse() as [number, number][], 0);
    return [
      group(
        dl,
        heading(60, 46, 'Manager'),
        wire(mUser), wire(mUserUp), wire(mB, { arrow: false }), wire(mT, { arrow: false }),
        send(mUser, k(s, 1, 0.04, 0.22)), send(mB, k(s, 1, 0.28, 0.46)), send(rev(mB), k(s, 1, 0.54, 0.72)), send(mUserUp, k(s, 1, 0.78, 0.96)),
        node(252, 94, 120, 52, 'User'),
        node(252, 206, 168, 64, 'Manager', { on: own, size: 18 }),
        node(140, 338, 148, 64, 'Billing'),
        node(340, 338, 148, 64, 'Tech'),
        rect(140, 338, 160, 76, { fill: 'none', stroke: C.slate, rx: 10, op: bOn }),
      ),
      vline(480, 40, 390),
      group(
        dr,
        heading(520, 46, 'Handoff'),
        wire(hT, { arrow: false, op: lerp(1, 0.25, moved) }), wire(hB, { arrow: false, p: moved, on: moved }), wire(hH, { on: pulse(s, 2.4, 2.5, 2.9, 3.1) }),
        s < 3 ? send(hT, k(s, 2, 0.05, 0.28)) : '',
        send(hH, k(s, 2, 0.4, 0.66)),
        send(rev(hB), k(s, 3, 0.15, 0.48)),
        s > 3 ? send(hB, k(s, 3, 0.58, 0.9)) : '',
        node(720, 94, 120, 52, 'User'),
        node(606, 240, 148, 72, 'Triage', { on: own * (1 - moved), size: 18 }),
        node(830, 240, 148, 72, 'Billing', { on: moved, size: 18 }),
        text(718, 306, 'handoff()', { op: pulse(s, 2.36, 2.46, 3, 3.1), fill: C.blue }),
      ),
    ].join('');
  },
};

/* ------------------------------------------------------------------ 5.2 */

export const orchestratorWorkers: Pattern = {
  id: 'orchestrator-workers',
  fig: '5.2',
  chapter: 'ch-5',
  name: 'Orchestrator-workers',
  idea: 'Subagents explore in isolated contexts and return condensed findings.',
  legend: [['light', 'exploration tokens'], ['blue', 'condensed report']],
  steps: [
    { text: 'The orchestrator decomposes and delegates.', dur: 3 },
    { text: 'Subagents explore in isolated context windows.', dur: 3.6 },
    { text: 'Each condenses its trajectory into a report.', dur: 3 },
    { text: 'The orchestrator synthesizes from reports only.', dur: 3.4 },
  ],
  use: 'Breadth-first, read-heavy research.',
  avoid: 'Tightly coupled edits: token cost multiplies with subagents.',
  code: `plan = lead.split(question)          # 3 clear parts

notes = await gather(*[
    subagent(part, tools=[search, read])  # own context
    for part in plan
])

return lead.combine(question, notes)      # reads notes only`,
  refs: [
    { ref: R.research, why: 'The full story, including what went wrong.' },
    { ref: R.effectiveAgents, why: 'The orchestrator-workers workflow.' },
    { ref: R.subagents, why: 'Make your own helpers in Claude Code.' },
    { ref: R.teams, why: 'When helpers also talk to each other.' },
    { ref: R.multiWorks, why: 'An updated view on when many agents help.' },
  ],
  preview: 2.85,
  param: { label: 'Subagents', min: 2, max: 4, step: 1, value: 3 },
  render(s, N) {
    const gap = 208;
    const cx = (i: number) => 480 + (i - (N - 1) / 2) * gap;
    const lead = clamp(pulse(s, 0.1, 0.25, 0.8, 0.95) + pulse(s, 3.35, 3.5, 9, 10));
    const out: string[] = [];
    for (let i = 0; i < N; i++) {
      const x = cx(i);
      const lx = 480 + (i - (N - 1) / 2) * 60;
      const w = curve(lx, 116, x, 196, true);
      const rv = poly([...w.pts].reverse() as [number, number][], 0);
      const working = pulse(s, 1.05, 1.15, 1.95, 2.05);
      out.push(wire(w, { arrow: false }), send(w, k(s, 0, 0.3 + i * 0.06, 0.72 + i * 0.06)), send(rv, k(s, 3, 0.04 + i * 0.07, 0.4 + i * 0.07)));
      out.push(rect(x, 290, 172, 188, { fill: mix(C.bg, C.blueWash, working * 0.6), stroke: mix(C.line, C.blue, working), sw: lerp(1.5, 2, working), rx: 10 }));
      out.push(text(x, 222, `Subagent ${i + 1}`, { w: 600, size: 17 }));
      for (let j = 0; j < 15; j++) {
        const c = j % 5;
        const r = Math.floor(j / 5);
        const ap = k(s, 1, 0.08 + ((j * 7 + i * 4) % 15) * 0.045, 0.3 + ((j * 7 + i * 4) % 15) * 0.045);
        const sh = k(s, 2, 0.15 + i * 0.06, 0.65 + i * 0.06);
        out.push(cell(lerp(x - 56 + c * 28, x, sh), lerp(262 + r * 30, 358, sh), lerp(20, 8, sh), { fill: '#c9d0db', op: ap * (1 - sh) }));
      }
      const note = k(s, 2, 0.45 + i * 0.06, 0.8 + i * 0.06);
      out.push(group(note * (1 - 0.6 * k(s, 3, 0.1, 0.4)), rect(x, 356, 132, 34, { fill: C.blue, rx: 6 }), text(x, 356, 'report', { fill: C.bg, w: 600, size: 15 })));
    }
    return [
      ...out,
      node(480, 80, 260, 72, 'Orchestrator', { on: lead, size: 19 }),
      ...Array.from({ length: N }, (_, i) => rect(664 + i * 30, 80, 22, 44, { stroke: C.line, dash: true, rx: 4, sw: 1.2 })),
      ...Array.from({ length: N }, (_, i) => rect(664 + i * 30, 80, 22, 44, { fill: C.blue, rx: 4, op: k(s, 3, 0.38 + i * 0.07, 0.5 + i * 0.07) })),
      text(680 + N * 30, 80, `${N} reports`, { a: 's', w: 600, fill: C.blue, op: k(s, 3, 0.6, 0.8) }),
      tick(350, 44, k(s, 3, 0.85, 1), 12),
    ].join('');
  },
};

/* ------------------------------------------------------------------ 5.3 */

const spA = curve(196, 200, 296, 116);
const spB = curve(196, 220, 296, 304);
const aM = curve(524, 116, 664, 198);
const bM = curve(524, 304, 664, 222);

export const sharedState: Pattern = {
  id: 'shared-state-conflicts',
  fig: '5.3',
  chapter: 'ch-5',
  name: 'Single-threaded writes',
  idea: 'Parallel writers make conflicting implicit decisions; parallel readers do not.',
  legend: [['blue', 'active'], ['ink', 'merge conflict']],
  steps: [
    { text: 'Parallel writers fork from the same spec.', dur: 2.6 },
    { text: 'Each encodes implicit decisions the other cannot see.', dur: 3.2 },
    { text: 'Merge conflict: divergent assumptions collide.', dur: 3 },
    { text: 'Parallel readers, single-threaded writes.', dur: 4.4 },
  ],
  use: 'Parallel search and review feeding one writer.',
  avoid: 'Parallel writers on coupled modules without shared traces.',
  code: `# risky: two writers, hidden choices
a, b = await gather(writer_a(spec), writer_b(spec))
merge(a, b)                        # may not fit

# safer: parallel reading, one writer
facts = await gather(reader(api_docs), reader(codebase))
result = writer(spec, facts)       # one set of choices`,
  refs: [
    { ref: R.dontMulti, why: 'The argument against parallel writers (2025).' },
    { ref: R.multiWorks, why: 'The 2026 follow-up: what does work.' },
    { ref: R.research, why: 'The other side: parallel reading works well.' },
    { ref: R.compiler, why: 'Parallel coding agents, with strong tests as the guard.' },
  ],
  preview: 2.95,
  render(s) {
    const sw = k(s, 3, 0.02, 0.24);
    const go = s < 3 ? k(s, 0, 0.3, 0.8) : k(s, 3, 0.26, 0.44);
    const mg = s < 3 ? k(s, 2, 0.05, 0.5) : k(s, 3, 0.56, 0.74);
    const busy = clamp(pulse(s, 0.75, 0.9, 1.95, 2.05) + pulse(s, 3.42, 3.46, 3.54, 3.6));
    const choice = k(s, 1, 0.2, 0.55) * (1 - k(s, 3, 0, 0.1));
    const clash = k(s, 2, 0.5, 0.75) * (1 - k(s, 3, 0, 0.12));
    const ok = k(s, 3, 0.82, 1);
    const wOn = k(s, 3, 0.7, 0.85);
    const shake = Math.sin(clamp((s - 2.5) / 0.3) * Math.PI * 4) * 3 * (1 - clamp((s - 2.5) / 0.3)) * (s > 2.5 && s < 2.8 ? 1 : 0);
    const part = (y: number, a: string, b: string) =>
      rect(410, y, 228, 84, { fill: mix(C.bg, C.blueWash, busy), stroke: mix(C.line, C.blue, busy), sw: lerp(1.5, 2.2, busy) }) + swap(410, y, [a, b], sw, { w: 600, size: 18 });
    return [
      wire(spA), wire(spB), wire(aM), wire(bM),
      send(spA, go), send(spB, go), send(aM, mg), send(bM, mg),
      node(126, 210, 140, 84, 'Spec', { size: 18 }),
      part(116, 'Writer A', 'Reader A'), part(304, 'Writer B', 'Reader B'),
      text(410, 182, 'date: ISO string', { fill: C.ink, w: 600, op: choice }),
      text(410, 370, 'date: epoch int', { fill: C.ink, w: 600, op: k(s, 1, 0.5, 0.85) * (1 - k(s, 3, 0, 0.1)) }),
      text(410, 182, 'read-only', { fill: C.muted, op: k(s, 3, 0.4, 0.55) }),
      text(410, 370, 'read-only', { fill: C.muted, op: k(s, 3, 0.4, 0.55) }),
      `<g transform="translate(${shake.toFixed(2)} 0)">${rect(760, 210, 180, 104, { fill: mix(C.bg, C.blueWash, wOn), stroke: mix(mix(C.line, C.ink, clash), C.blue, wOn), sw: lerp(1.5, 2.4, Math.max(clash, wOn)) })}${swap(760, 210, ['Merge', 'Single writer'], sw, { w: 600, size: 18 })}</g>`,
      cross(850, 158, clash, 15), tick(850, 158, ok, 15),
      text(760, 304, 'merge conflict', { w: 600, op: clash }),
      text(760, 304, 'coherent trace', { w: 600, fill: C.blue, op: ok }),
    ].join('');
  },
};
