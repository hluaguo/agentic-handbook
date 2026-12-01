import type { Pattern } from '../core/types';
import { C, at, clamp, cross, curve, group, heading, hline, k, lerp, mix, node, poly, pulse, rect, send, swap, text, tick, vline, wire } from '../core/kit';
import { R } from './refs';

/* ------------------------------------------------------------------ 2.1 */

const rail = poly([[80, 200], [880, 200]]);
const retry = poly([[592, 240], [592, 330], [480, 330], [480, 272]], 24);

export const promptChaining: Pattern = {
  id: 'prompt-chaining-gates',
  fig: '2.1',
  chapter: 'ch-2',
  name: 'Prompt chaining with gates',
  idea: 'Sequential LLM calls separated by programmatic gates that localise retries.',
  legend: [['blue', 'artifact'], ['ink', 'closed gate'], ['dash', 'missing citation']],
  steps: [
    { text: 'Task decomposition: outline, draft, polish.', dur: 2.2 },
    { text: 'Gate 1: programmatic schema validation passes.', dur: 2.8 },
    { text: 'Gate 2 fails on a missing citation; retry is local.', dur: 4 },
    { text: 'Validation passes; the artifact enters the final stage.', dur: 4 },
  ],
  use: 'Fixed subtasks with cheap programmatic validators.',
  avoid: 'Dynamic decomposition or tight latency budgets.',
  code: `outline = llm("Write an outline", topic)
assert has_all_sections(outline)      # check 1: plain code

for attempt in range(3):
    draft = llm("Write the draft", outline)
    if has_sources(draft):            # check 2: plain code
        break

return llm("Polish the text", draft)`,
  refs: [
    { ref: R.effectiveAgents, why: 'Prompt chaining is the first workflow described.' },
    { ref: R.lcWorkflows, why: 'A runnable chain with a gate.' },
    { ref: R.evals, why: 'How to write checks you can trust.' },
  ],
  preview: 2.5,
  render(s) {
    const st = [160, 480, 800];
    const gx = [320, 640];
    // document position along the rail (x), or along the retry path
    let x = lerp(60, 160, k(s, 0, 0.35, 0.85));
    if (s > 1) x = lerp(160, 480, k(s, 1, 0.2, 0.9));
    if (s > 2) x = lerp(480, 592, k(s, 2, 0.12, 0.34));
    let y = 200;
    if (s > 2.5) {
      const p = k(s, 2, 0.52, 0.95);
      const back = poly([[592, 200], [592, 330], [480, 330], [480, 200]], 30);
      if (p > 0) [x, y] = at(back, p);
    }
    if (s > 3) { x = lerp(480, 800, k(s, 3, 0.36, 0.8)); y = 200; }
    const g1 = k(s, 1, 0.05, 0.22) * (1 - k(s, 1, 0.75, 0.95));
    const g2 = k(s, 3, 0.2, 0.38) * (1 - k(s, 3, 0.72, 0.88));
    const shut = pulse(s, 2.3, 2.38, 2.9, 3.05);
    const gate = (gx0: number, open: number, hot: number) =>
      rect(gx0, 166 - open * 34, 10, 62, { fill: mix(C.slate, C.ink, hot), rx: 4 }) + rect(gx0, 234 + open * 34, 10, 62, { fill: mix(C.slate, C.ink, hot), rx: 4 });
    const l1 = k(s, 0, 0.6, 0.95);
    const l2 = k(s, 1, 0.8, 1);
    const l3 = k(s, 3, 0.02, 0.2);
    const l4 = k(s, 3, 0.8, 1);
    const doc = `<g transform="translate(${x.toFixed(2)} ${y.toFixed(2)})">${rect(0, 0, 56, 68, { stroke: C.blue, sw: 2, rx: 5 })}${[
      [l1, -20, 30], [l2, -8, 36],
    ].map(([p, yy, w]) => rect(-18 + (w * p) / 2, yy, w * p, 5, { fill: C.blue, rx: 2 })).join('')}${group(l2 * (1 - l3), rect(0, 7, 36, 9, { stroke: C.ink, dash: true, rx: 2, fill: 'none', sw: 1.4 }))}${rect(-18 + 18 * l3, 7, 36 * l3, 6, { fill: C.blue, rx: 2 })}${rect(-18 + 12 * l4, 21, 24 * l4, 5, { fill: C.blue, rx: 2 })}</g>`;
    const on = (i: number) => (i === 0 ? pulse(s, 0.6, 0.75, 1.05, 1.15) : i === 1 ? clamp(pulse(s, 1.8, 1.9, 2.05, 2.15) + pulse(s, 2.95, 3, 3.2, 3.32)) : pulse(s, 3.75, 3.82, 9, 10));
    return [
      wire(rail, { arrow: false, stroke: C.faint }),
      ...st.map((sx, i) => rect(sx, 200, 132, 124, { fill: mix(C.wash, C.blueWash, on(i)), stroke: mix(C.faint, C.blue, on(i)), sw: 1.8 })),
      hline(94, 200, 226, { stroke: C.faint }),
      wire(retry, { dash: true, op: lerp(0.0, 1, pulse(s, 2.4, 2.5, 3.0, 3.2)), stroke: C.ink }),
      gate(gx[0], g1, 0), gate(gx[1], g2, shut),
      doc,
      ...['1. Outline', '2. Draft', '3. Polish'].map((l, i) => text(st[i], 104, l, { w: 600, size: 17, fill: mix(C.ink, C.blue, on(i)) })),
      text(gx[0], 74, 'Gate 1 · schema', { fill: C.muted }), text(gx[1], 74, 'Gate 2 · citations', { fill: C.muted }),
      tick(gx[0], 330, k(s, 1, 0.1, 0.3)), tick(gx[1], 330, k(s, 3, 0.24, 0.42)),
      cross(gx[1], 330, shut),
      text(536, 388, 'local retry', { op: pulse(s, 2.5, 2.6, 3.0, 3.15) }),
      tick(864, 138, k(s, 3, 0.88, 1), 12),
    ].join('');
  },
};

/* ------------------------------------------------------------------ 2.2 */

const ys = [106, 220, 334];
const pIn = poly([[172, 220], [252, 220]]);
const pOut = ys.map((y) => curve(388, 220, 484, y));
const pBack = ys.map((y) => curve(656, y, 752, 220));

export const routingParallel: Pattern = {
  id: 'routing-and-parallel',
  fig: '2.2',
  chapter: 'ch-2',
  name: 'Routing & parallelization',
  idea: 'Routing dispatches to a specialist; sectioning and voting run calls concurrently.',
  legend: [['blue', 'active'], ['grey', 'idle'], ['ink', 'dissent']],
  steps: [
    { text: 'Routing: classify, then dispatch to a specialised prompt.', dur: 3.4 },
    { text: 'Sectioning: fan out independent subtasks.', dur: 3 },
    { text: 'Fan-in: latency = max(tᵢ), not Σtᵢ.', dur: 3.2 },
    { text: 'Voting: N samples, majority aggregation.', dur: 4.6 },
  ],
  use: 'Separable input classes, independent subtasks, or high-variance decisions.',
  avoid: 'Subtasks with sequential dependencies; voting scales cost linearly in N.',
  code: `# Route
kind = llm.classify(request)          # "billing"
return experts[kind](request)

# Split
parts = await gather(check_safety(x), review(x), write_docs(x))
return combine(parts)

# Vote
votes = await gather(*[judge(x) for _ in range(3)])
return majority(votes)`,
  refs: [
    { ref: R.effectiveAgents, why: 'Routing and parallelization, with when to use each.' },
    { ref: R.routeLLM, why: 'Sending easy questions to a cheaper model.' },
    { ref: R.selfCons, why: 'The paper behind sampling several answers.' },
    { ref: R.lcWorkflows, why: 'Runnable code for each variant.' },
  ],
  preview: 1.8,
  render(s) {
    const mode = k(s, 1, 0, 0.2) + k(s, 3, 0, 0.14);
    const dur = [0.5, 0.95, 0.65];
    const prog = (i: number) => clamp(k(s, 1, 0.55, 0.55 + 0.45 * dur[i]));
    const work = (i: number) => {
      const routed = i === 1 ? pulse(s, 0.68, 0.76, 1.0, 1.1) : 0;
      return clamp(routed + pulse(s, 1.5, 1.6, 2.2, 2.35) + pulse(s, 3.44, 3.5, 3.72, 3.8));
    };
    const vote = (i: number) => k(s, 3, 0.48 + i * 0.06, 0.58 + i * 0.06);
    const hubOn = clamp(pulse(s, 0.35, 0.42, 0.5, 0.58) + pulse(s, 1.16, 1.22, 1.3, 1.4) + pulse(s, 3.22, 3.26, 3.3, 3.38));
    const end = clamp(pulse(s, 2.55, 2.7, 3.0, 3.12) + pulse(s, 3.84, 3.92, 9, 10));
    const dimB = (i: number) => (s < 1.1 && i !== 1 ? lerp(1, 0.35, k(s, 0, 0.4, 0.6) * (1 - k(s, 1, 0, 0.1))) : 1);
    const back = (i: number) => (s < 3 ? k(s, 2, 0.2, 0.6) : k(s, 3, 0.68, 0.86));
    const joined = k(s, 1, 0, 0.15);
    const sendIn = s < 1 ? k(s, 0, 0.1, 0.36) : s < 2 ? k(s, 1, 0.05, 0.2) : s > 3 ? k(s, 3, 0.1, 0.24) : 0;
    const sendOut = s < 1 ? k(s, 0, 0.45, 0.7) : s < 2 ? k(s, 1, 0.26, 0.54) : s > 3 ? k(s, 3, 0.28, 0.46) : 0;
    const labels = [['Refunds', 'Safety', 'Judge 1'], ['Billing', 'Code review', 'Judge 2'], ['Technical', 'Docs', 'Judge 3']];
    return [
      wire(pIn), ...pOut.map((p, i) => group(dimB(i), wire(p))), ...pBack.map((p) => wire(p, { op: lerp(0, 1, joined) })),
      send(pIn, sendIn),
      ...pOut.map((p, i) => (s < 1 && i !== 1 ? '' : send(p, sendOut))),
      ...pBack.map((p, i) => (s >= 2 ? send(p, back(i), { bad: s > 3 && i === 1 }) : '')),
      node(112, 220, 116, 70, 'Input'),
      rect(320, 220, 132, 84, { fill: mix(C.bg, C.blueWash, hubOn), stroke: mix(C.line, C.blue, hubOn), sw: 1.8 }),
      swap(320, 220, ['Router', 'Fan-out', 'Sample ×3'], mode, { w: 600, size: 17 }),
      ...ys.map((y, i) =>
        group(
          dimB(i),
          rect(570, y, 168, 76, { fill: mix(C.bg, C.blueWash, work(i)), stroke: mix(C.line, C.blue, work(i)), sw: 1.8 }),
          swap(570, y - 8, labels[i], mode, { w: 600, size: 16 }),
          s > 1.2 && s < 3.1 ? group(pulse(s, 1.3, 1.5, 2.92, 3.05), rect(570, y + 20, 128, 7, { fill: C.faint, rx: 3 }), rect(506 + 64 * prog(i), y + 20, 128 * prog(i), 7, { fill: C.blue, rx: 3 })) : '',
          i === 1 ? cross(654, y - 38, vote(i), 13) : tick(654, y - 38, vote(i), 13),
        )),
      group(joined, rect(828, 220, 148, 84, { fill: mix(C.bg, C.blueWash, end), stroke: mix(C.line, C.blue, end), sw: 1.8 }), swap(828, 220, ['Aggregator', 'Aggregator', 'Majority'], mode, { w: 600, size: 17 })),
      text(828, 296, 'max = 5 s, Σ = 10 s', { fill: C.blue, w: 600, op: pulse(s, 2.6, 2.75, 3, 3.1) }),
      text(828, 296, '2 / 3 consensus', { fill: C.blue, w: 600, op: k(s, 3, 0.86, 1) }),
    ].join('');
  },
};

/* ------------------------------------------------------------------ 2.3 */

const eDraft = poly([[226, 130], [374, 130]]);
const eBack = poly([[374, 186], [226, 186]]);
const SCORES = [[0.4, 0.6, 0.5], [0.7, 0.8, 0.6], [0.95, 0.9, 0.85]];
const RUB = ['Accuracy', 'Coverage', 'Clarity'];
const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;

export const evaluatorOptimizer: Pattern = {
  id: 'evaluator-optimizer',
  fig: '2.3',
  chapter: 'ch-2',
  name: 'Evaluator-optimizer',
  idea: 'A generator and a rubric-grounded evaluator iterate until an acceptance threshold.',
  legend: [['blue', 'clears threshold'], ['light', 'below threshold'], ['dash', 'acceptance threshold (illustrative)']],
  steps: [
    { text: 'Generator produces draft v1.', dur: 2.6 },
    { text: 'Evaluator scores it against an explicit rubric.', dur: 3 },
    { text: 'Targeted critique conditions the next generation.', dur: 4 },
    { text: 'Terminates at the threshold or max_rounds.', dur: 4 },
  ],
  use: 'Explicit rubrics exist and critique measurably improves output.',
  avoid: 'Ungrounded LLM judges (sycophancy) and uncapped rounds.',
  code: `draft = writer(task)

for round in range(MAX_ROUNDS):
    score, advice = reviewer(draft, rubric)
    if score >= PASS_MARK:
        break
    draft = writer(task, draft, advice)

return draft`,
  refs: [
    { ref: R.effectiveAgents, why: 'The evaluator-optimizer workflow.' },
    { ref: R.selfRefine, why: 'Paper: one model improving its own drafts.' },
    { ref: R.evals, why: 'How to design good graders.' },
    { ref: R.harnessApps, why: 'A separate evaluator agent in a large build.' },
  ],
  preview: 3,
  param: { label: 'Threshold', min: 0.6, max: 0.95, step: 0.05, value: 0.85, format: (v) => `${Math.round(v * 100)}%` },
  render(s, mark) {
    const pass = SCORES.findIndex((v) => mean(v) >= mark - 1e-9);
    const last = pass < 0 ? 2 : pass;
    const v = [k(s, 1, 0.45, 0.95), last >= 1 ? k(s, 2, 0.72, 0.98) : 0, last >= 2 ? k(s, 3, 0.5, 0.75) : 0];
    const cur = clamp(s < 2.72 ? 0 : s < 3.5 ? 1 : 2, 0, last);
    const draftP = s < 1.4 ? k(s, 1, 0.05, 0.35) : s < 3 ? k(s, 2, 0.45, 0.7) : last >= 2 ? k(s, 3, 0.3, 0.5) : 0;
    const backP = s < 3 ? (last >= 1 ? k(s, 2, 0.05, 0.3) : 0) : last >= 2 ? k(s, 3, 0.02, 0.2) : 0;
    const wr = clamp(pulse(s, 0.2, 0.4, 0.95, 1.1) + pulse(s, 2.28, 2.34, 2.42, 2.5) + (last >= 2 ? pulse(s, 3.18, 3.22, 3.28, 3.34) : 0));
    const rv = clamp(pulse(s, 1.35, 1.45, 1.9, 2.05) + pulse(s, 2.68, 2.74, 2.95, 3.02) + (last >= 2 ? pulse(s, 3.48, 3.54, 3.72, 3.8) : 0));
    const end = k(s, 3, 0.82, 1);
    const cx = [660, 750, 840];
    const top = (q: number) => 330 - q * 230;
    const sc = (j: number) => {
      const a = SCORES[cur][j];
      const prev = cur > 0 ? SCORES[cur - 1][j] : 0;
      return lerp(prev, a, v[cur]);
    };
    return [
      wire(eDraft), wire(eBack),
      send(eDraft, draftP), send(eBack, backP),
      node(144, 158, 164, 104, 'Generator', { on: wr, size: 19 }),
      node(456, 158, 164, 104, 'Evaluator', { on: rv, size: 19 }),
      text(300, 106, 'draft', { fill: C.muted }), text(300, 212, 'critique', { fill: C.muted }),
      heading(62, 266, 'Rubric'),
      ...RUB.map((l, j) => {
        const y = 304 + j * 36;
        return [
          text(62, y, l, { a: 's', fill: C.slate }),
          rect(300, y, 280, 12, { fill: C.wash, rx: 4 }),
          rect(160 + 140 * sc(j), y, 280 * sc(j), 12, { fill: sc(j) >= mark ? C.blue : C.slate, rx: 4 }),
        ].join('');
      }),
      vline(584, 40, 380),
      heading(614, 56, 'Mean score'),
      ...cx.map((x, i) => {
        const m = mean(SCORES[i]);
        const ok = m >= mark - 1e-9;
        const hgt = 230 * m * v[i];
        return [
          rect(x, 215, 52, 230, { fill: C.wash, rx: 6 }),
          rect(x, 330 - hgt / 2, 52, hgt, { fill: ok ? mix(C.slate, C.blue, clamp(v[i] * 4 - 3)) : C.slate, rx: 6 }),
          text(x, 356, `v${i + 1}`, { size: 15, fill: i > last ? C.line : C.ink }),
          text(x, 382, `${Math.round(m * 100)}%`, { size: 15, w: 600, fill: ok ? C.blue : C.slate, op: v[i] }),
        ].join('');
      }),
      hline(614, top(mark), 884, { dash: true, stroke: C.ink }),
      text(892, top(mark), 'min', { a: 's', size: 15, w: 600 }),
      text(884, 56, pass < 0 ? 'max_rounds' : 'accepted', { a: 'e', w: 600, fill: pass < 0 ? C.ink : C.blue, op: end }),
    ].join('');
  },
};
