import type { Pattern } from '../core/types';
import { C, clamp, group, heading, k, lerp, mix, node, poly, pulse, rect, send, text, wire } from '../core/kit';
import { R } from './refs';

/* ------------------------------------------------------------------ 7.1 */

const PW = 176;
const PH = 112;
const X0 = 216;
const Y0 = 42;
const PIECES = ['Agent loop', 'Workflows', 'Tools · MCP', 'Skills', 'LLM', 'Context', 'Memory', 'Subagents', 'Guardrails'];
/** Shared jigsaw edges: +1 means the left (or upper) piece carries the tab. */
const V_EDGE = [[1, -1], [-1, 1], [1, -1]];
const H_EDGE = [[-1, 1, -1], [1, -1, 1]];

function jigsaw(c: number, r: number): string {
  const b = 14;
  const x = X0 + c * PW;
  const y = Y0 + r * PH;
  const mx = x + PW / 2;
  const my = y + PH / 2;
  const right = c < 2 ? V_EDGE[r][c] : 0;
  const left = c > 0 ? V_EDGE[r][c - 1] : 0;
  const down = r < 2 ? H_EDGE[r][c] : 0;
  const up = r > 0 ? H_EDGE[r - 1][c] : 0;
  const h = (sgn: number, dir: number, yy: number) =>
    sgn === 0 ? '' : `L${mx - 10 * dir} ${yy}C${mx - 18 * dir} ${yy + sgn * b * 1.3} ${mx + 18 * dir} ${yy + sgn * b * 1.3} ${mx + 10 * dir} ${yy}`;
  const v = (sgn: number, dir: number, xx: number) =>
    sgn === 0 ? '' : `L${xx} ${my - 10 * dir}C${xx + sgn * b * 1.3} ${my - 18 * dir} ${xx + sgn * b * 1.3} ${my + 18 * dir} ${xx} ${my + 10 * dir}`;
  return `M${x} ${y}${h(up, 1, y)}L${x + PW} ${y}${v(right, 1, x + PW)}L${x + PW} ${y + PH}${h(down, -1, y + PH)}L${x} ${y + PH}${v(left, -1, x)}Z`;
}

const pIn = poly([[64, 210], [196, 210]]);
const pOut = poly([[764, 210], [896, 210]]);

export const harnessAnatomy: Pattern = {
  id: 'harness-anatomy',
  fig: '7.1',
  chapter: 'ch-7',
  name: 'Harness: composing the patterns',
  idea: 'A harness composes every agent pattern around the LLM into one environment it can operate in.',
  legend: [['blue', 'LLM / environment'], ['grey', 'agent pattern']],
  steps: [
    { text: 'The LLM alone: no tools, no state, no environment.', dur: 2 },
    { text: 'Each agent pattern is one piece.', dur: 3 },
    { text: 'Composed around the LLM, they form the harness.', dur: 3.6 },
    { text: 'The harness is the environment: any task in, grounded result out.', dur: 4 },
  ],
  use: 'Any agent beyond a single call: choose the pieces the task needs.',
  avoid: 'Assembling every piece by default: each adds latency, tokens and failure modes.',
  code: `harness = compose(
    llm,
    loop       = agent_loop(max_turns),
    workflows  = [chain, route, evaluate],
    tools      = [*native, *mcp],
    skills     = discover("skills/"),
    context    = [cache_prefix, compaction],
    memory     = [working, semantic, episodic],
    subagents  = orchestrator(workers),
    guardrails = [input, hitl, output],
)
result = harness.run(task)`,
  refs: [
    { ref: R.lcHarness, why: 'Agent = model + harness.' },
    { ref: R.osmani, why: 'Harness engineering as a discipline.' },
    { ref: R.codexLoop, why: 'A general harness, from the inside.' },
    { ref: R.sdk, why: 'The Claude Code harness as a library.' },
  ],
  preview: 2.45,
  render(s) {
    const env = k(s, 3, 0.02, 0.4);
    const llm = clamp(pulse(s, 0.1, 0.4, 2.9, 3.1) + pulse(s, 3.5, 3.56, 9, 10));
    const order = [0, 5, 2, 7, 4, 3, 6, 1, 8];
    const out = PIECES.map((label, i) => {
      const c = i % 3;
      const r = Math.floor(i / 3);
      const core = i === 4;
      const seq = order.indexOf(i);
      const p = core ? k(s, 0, 0.1, 0.6) : k(s, 1, 0.04 + seq * 0.07, 0.3 + seq * 0.07);
      const snap = core ? 1 : k(s, 2, 0.08, 0.9);
      const dx = (c - 1) * lerp(96, 0, snap);
      const dy = (r - 1) * lerp(34, 0, snap);
      const stroke = core ? mix(C.line, C.blue, llm) : mix(C.line, C.slate, snap);
      const cx = X0 + (c + 0.5) * PW;
      const cy = Y0 + (r + 0.5) * PH;
      return group(p, `<g transform="translate(${dx.toFixed(2)} ${dy.toFixed(2)})"><path d="${jigsaw(c, r)}" fill="${C.bg}" stroke="${stroke}" stroke-width="${core ? 2 : 1.4}" stroke-linejoin="round"/>${text(cx, cy, label, { w: 600, size: core ? 20 : 16, fill: core ? mix(C.ink, C.blue, llm) : C.ink })}</g>`);
    });
    // LLM last, so its outline sits on top of its neighbours
    const ordered = [...out.filter((_, i) => i !== 4), out[4]];
    const io = k(s, 3, 0.05, 0.25);
    return [
      ...ordered,
      rect(480, 210, 552, 360, { fill: 'none', stroke: C.blue, sw: 2, op: env }),
      wire(pIn, { op: io }), wire(pOut, { op: io }),
      send(pIn, k(s, 3, 0.22, 0.48)), send(pOut, k(s, 3, 0.66, 0.96)),
      text(120, 180, 'task', { fill: C.muted, op: io }), text(840, 180, 'result', { fill: C.muted, op: io }),
    ].join('');
  },
};

/* ------------------------------------------------------------------ 7.2 */

const DOM = [
  { name: 'General: coding', tools: ['shell', 'edit', 'git'], skills: 'AGENTS.md', verify: 'test suite' },
  { name: 'Chemistry', tools: ['RDKit', 'PubChem', 'retrosynth'], skills: 'synthesis protocols', verify: 'validity + hazard check' },
  { name: 'Physics', tools: ['SymPy', 'simulator', 'HPC jobs'], skills: 'numerical methods', verify: 'units + conservation' },
];
const slots0 = (s: number) => k(s, 0, 0.5, 0.95);
const RY = [116, 222, 328];
const TX = [580, 710, 840];
const fan = RY.map((y) => poly([[344, 210 + (y - 222) * 0.4], [388, 210 + (y - 222) * 0.4], [388, y], [424, y]], 12));

export const domainHarness: Pattern = {
  id: 'domain-specialised-harness',
  fig: '7.2',
  chapter: 'ch-7',
  name: 'Domain-specialised harness',
  idea: 'The harness core is domain-agnostic; swapping tools, skills and verifiers specialises it.',
  legend: [['grey', 'domain-agnostic core'], ['blue', 'domain module']],
  steps: [
    { text: 'The harness core is domain-agnostic.', dur: 2.4 },
    { text: 'General: shell, edit and git, as in Codex and Claude Code.', dur: 3 },
    { text: 'Chemistry: same core, different tools, skills and verifier.', dur: 3.4 },
    { text: 'Physics: swap the modules again; the core is untouched.', dur: 3.4 },
  ],
  use: 'One reliable core must serve several domains.',
  avoid: 'Forking the core per domain, or specialising tools without a domain verifier.',
  code: `core = Harness(llm, loop, context, memory, guardrails)

coding    = core.with_(tools=[shell, edit, git],
                       skills=["AGENTS.md"], verify=run_tests)

chemistry = core.with_(tools=[rdkit, pubchem, retrosynth],
                       skills=["protocols/"], verify=check_hazards)

physics   = core.with_(tools=[sympy, simulator, hpc],
                       skills=["numerics/"], verify=check_units)`,
  refs: [
    { ref: R.sdk, why: 'One harness, many domains.' },
    { ref: R.chemcrow, why: 'An LLM specialised with chemistry tools.' },
    { ref: R.mdcrow, why: 'The same move for molecular dynamics.' },
    { ref: R.elAgente, why: 'An agent for quantum chemistry.' },
    { ref: R.skills, why: 'Packaging domain procedures.' },
  ],
  preview: 3,
  render(s) {
    const core = k(s, 0, 0.05, 0.5);
    const vis = (d: number) => k(s, d + 1, d === 0 ? 0.1 : 0.4, d === 0 ? 0.6 : 0.85) * (d < 2 ? 1 - k(s, d + 2, 0, 0.3) : 1);
    const dy = (d: number) => lerp(10, 0, vis(d));
    const empty = slots0(s) * (1 - clamp(vis(0) + vis(1) + vis(2)));
    const chips: [string, number, number][] = [['Loop', 130, 118], ['Context', 270, 118], ['Memory', 130, 302], ['Guardrails', 270, 302]];
    const slots = slots0(s);
    const card = (x: number, y: number, w: number, label: string, p: number, off: number, mono: boolean) =>
      group(p, rect(x, y + off, w, 50, { fill: C.blue }), text(x, y + off, label, { fill: C.bg, w: 600, size: 15, mono }));
    return [
      heading(60, 44, 'Harness core', { op: core }),
      rect(202, 210, 284, 284, { fill: 'none', stroke: C.slate, op: core }),
      ...chips.map(([l, x, y]) => node(x, y, 116, 48, l, { op: core, size: 16 })),
      node(200, 210, 150, 68, 'LLM', { on: clamp(pulse(s, 0.2, 0.5, 0.95, 1.1)), op: core, size: 19 }),
      ...fan.map((p) => wire(p, { p: slots, arrow: false })),
      ...['Tools', 'Skills', 'Verifier'].map((l, i) => text(436, RY[i], l, { a: 's', w: 600, size: 16, op: slots })),
      ...TX.map((x) => rect(x, RY[0], 122, 50, { stroke: C.line, dash: true, op: empty, sw: 1.2 })),
      rect(710, RY[1], 382, 50, { stroke: C.line, dash: true, op: empty, sw: 1.2 }),
      rect(710, RY[2], 382, 50, { stroke: C.line, dash: true, op: empty, sw: 1.2 }),
      ...DOM.flatMap((d, i) => [
        text(519, 44, d.name, { a: 's', w: 600, size: 18, fill: C.blue, op: vis(i) }),
        ...d.tools.map((t, j) => card(TX[j], RY[0], 122, t, vis(i), dy(i), true)),
        card(710, RY[1], 382, d.skills, vis(i), dy(i), false),
        card(710, RY[2], 382, d.verify, vis(i), dy(i), false),
      ]),
    ].join('');
  },
};
