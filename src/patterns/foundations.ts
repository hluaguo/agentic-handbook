import type { Pattern } from '../core/types';
import { C, cell, clamp, cross, curve, ease, group, heading, k, lerp, mix, node, poly, pulse, rect, send, slot, swap, text, tick, vline, wire } from '../core/kit';
import { R } from './refs';

/* ------------------------------------------------------------------ 1.1 */

const loopIn = poly([[154, 110], [226, 110]]);
const loopOut = poly([[374, 110], [456, 110]]);
const loopDown = poly([[336, 146], [336, 274]]);
const loopUp = poly([[264, 274], [264, 146]]);
const LOOP_ROWS: string[] = [
  'user: fix failing test',
  'tool_use: bash("pytest")',
  'tool_result: 1 failed',
  'tool_use: edit("auth.py")',
  'tool_result: 12 passed',
  'assistant: end_turn',
];

export const simpleAgentLoop: Pattern = {
  id: 'simple-agent-loop',
  fig: '1.1',
  chapter: 'ch-1',
  name: 'Agent loop',
  idea: 'An LLM in a while-loop: emit tool_use, observe tool_result, repeat until end_turn.',
  legend: [['blue', 'latest message'], ['light', 'message history'], ['dash', 'unused']],
  steps: [
    { text: 'Single inference: one prompt, no environment feedback.', dur: 2.4 },
    { text: 'stop_reason = tool_use: the runtime executes the call.', dur: 3 },
    { text: 'tool_result is appended to messages[] as ground truth.', dur: 3 },
    { text: 'The loop repeats until stop_reason = end_turn.', dur: 5 },
  ],
  use: 'Step count is unpredictable and actions depend on environment feedback.',
  avoid: 'Unbounded loops: always cap max_turns, tokens and wall-clock.',
  code: `messages = [{ role: "user", content: task }]

while True:
    reply = llm.create(messages, tools)
    messages.append(reply)

    if reply.stop_reason == "end_turn":
        return reply.text              # done

    results = [run(call) for call in reply.tool_calls]
    messages.append({ role: "user", content: results })`,
  refs: [
    { ref: R.effectiveAgents, why: 'The classic starting point. Read this first.' },
    { ref: R.codexLoop, why: 'A real production loop, shown step by step.' },
    { ref: R.agentDef, why: 'Short: why “tools in a loop” became the definition.' },
    { ref: R.oaiRun, why: 'The same loop as an API you can call.' },
    { ref: R.factors, why: 'Practical rules for making loops reliable.' },
  ],
  preview: 2.5,
  render(s) {
    const tools = k(s, 1, 0, 0.35);
    const ans = k(s, 3, 0.88, 1);
    const llm = clamp(
      pulse(s, 0.45, 0.6, 1.4, 1.5) + pulse(s, 2.55, 2.65, 3.02, 3.12) + pulse(s, 3.5, 3.56, 3.78, 3.84),
    );
    const toolOn = clamp(pulse(s, 1.85, 1.95, 2.2, 2.35) + pulse(s, 3.24, 3.28, 3.34, 3.4));
    const down = clamp(k(s, 1, 0.45, 0.95) < 1 ? k(s, 1, 0.45, 0.95) : 0) + (s > 3 ? k(s, 3, 0.04, 0.26) : 0);
    const up = s < 3 ? k(s, 2, 0.15, 0.6) : k(s, 3, 0.32, 0.54);
    const rows = [k(s, 0, 0.55, 0.85), k(s, 1, 0.4, 0.6), k(s, 2, 0.6, 0.85), k(s, 3, 0.02, 0.12), k(s, 3, 0.5, 0.6), k(s, 3, 0.82, 0.94)];
    const asking = clamp(pulse(s, 1.4, 1.5, 1.95, 2.05) + pulse(s, 3.02, 3.06, 3.26, 3.32));
    const returning = clamp(pulse(s, 2.1, 2.2, 2.6, 2.7) + pulse(s, 3.3, 3.36, 3.52, 3.58));
    return [
      wire(loopIn), wire(loopOut, { dash: s < 3.8 }),
      wire(loopDown, { op: tools }), wire(loopUp, { op: tools }),
      send(loopIn, k(s, 0, 0.1, 0.5)), send(loopDown, s < 3 ? down : k(s, 3, 0.04, 0.26)), send(loopUp, up), send(loopOut, k(s, 3, 0.68, 0.9)),
      node(98, 110, 112, 60, 'Prompt'),
      node(300, 110, 148, 72, 'LLM', { on: llm, size: 19 }),
      node(512, 110, 112, 60, 'Answer', { on: ans, ghost: ans < 0.02 }),
      node(300, lerp(292, 310, tools), 148, 72, 'Tools', { on: toolOn, op: tools, size: 19 }),
      text(358, 210, 'tool_use', { a: 's', fill: mix(C.muted, C.blue, asking), op: tools }),
      text(242, 210, 'tool_result', { a: 'e', fill: mix(C.muted, C.blue, returning), op: tools }),
      vline(610, 40, 380),
      heading(646, 52, 'messages[]'),
      ...LOOP_ROWS.map((label, i) => slot(646, 78 + i * 52, 262, 40, label, rows[i], { mono: true, blue: 1 - (rows[i + 1] ?? 0) })),
    ].join('');
  },
};

/* ------------------------------------------------------------------ 1.2 */

interface Card { kind: string; body: string; at: [number, number]; bad?: boolean; think?: boolean; good?: boolean }
const ACT_ROW: Card[] = [
  { kind: 'Action', body: 'query()', at: [0.45, 0.65] },
  { kind: 'Obs', body: '400 error', at: [1.05, 1.25], bad: true },
  { kind: 'Action', body: 'query()', at: [2.05, 2.2] },
  { kind: 'Obs', body: '400 error', at: [2.25, 2.4], bad: true },
  { kind: 'Action', body: 'guess()', at: [2.45, 2.6] },
  { kind: 'Obs', body: '400 error', at: [2.65, 2.8], bad: true },
];
const REACT_ROW: Card[] = [
  { kind: 'Action', body: 'query()', at: [0.7, 0.9] },
  { kind: 'Obs', body: '400 error', at: [1.35, 1.55], bad: true },
  { kind: 'Thought', body: 'no currency', at: [3.02, 3.2], think: true },
  { kind: 'Action', body: 'schema()', at: [3.25, 3.42] },
  { kind: 'Obs', body: 'currency', at: [3.45, 3.62] },
  { kind: 'Action', body: '200 OK', at: [3.7, 3.88], good: true },
];

export const reactReasoning: Pattern = {
  id: 'react-reasoning',
  fig: '1.2',
  chapter: 'ch-1',
  name: 'ReAct: interleaved reasoning',
  idea: 'Thought → Action → Observation grounds each tool call in the last observation.',
  legend: [['blue', 'Thought'], ['light', 'Action / Observation'], ['ink', 'error']],
  steps: [
    { text: 'Act-only and ReAct emit the same first Action.', dur: 2.4 },
    { text: 'Both receive a schema error as the Observation.', dur: 2.6 },
    { text: 'Act-only: blind retries without error attribution.', dur: 3.6 },
    { text: 'ReAct: a Thought diagnoses the error and re-plans the Action.', dur: 4.2 },
  ],
  use: 'Multi-step tool use where observations change the plan.',
  avoid: 'Large thinking budgets on trivial, deterministic lookups.',
  code: `Action:       query(charges)
Observation:  error: "currency" is required

Thought:      I am missing a field. Check the schema first.
Action:       describe(charges)
Observation:  { amount: int, currency: "usd" }

Thought:      Now I know the missing field.
Action:       query(charges, currency="usd")   # works`,
  refs: [
    { ref: R.react, why: 'The original paper. The figures alone are worth it.' },
    { ref: R.think, why: 'Giving the model a place to pause mid-task.' },
    { ref: R.thinking, why: 'How built-in thinking works in the API.' },
    { ref: R.reflexion, why: 'Next step: learning from failed attempts.' },
  ],
  preview: 4,
  render(s) {
    const x = (i: number) => 124 + i * 144;
    const row = (cards: Card[], y: number) =>
      cards
        .map((c, i) => {
          const p = ease((s - c.at[0]) / (c.at[1] - c.at[0]));
          const link = i > 0 ? wire(poly([[x(i - 1) + 62, y], [x(i) - 63, y]]), { p, arrow: false }) : '';
          const base = rect(x(i), y, 120, 78, { stroke: C.faint, dash: true, sw: 1.2 });
          const fill = c.think ? C.blueWash : c.good ? C.blue : C.bg;
          const stroke = c.think || c.good ? C.blue : c.bad ? C.ink : C.line;
          return (
            link + base +
            group(
              p,
              rect(x(i), y, 120, 78, { fill, stroke, sw: c.bad ? 2 : 1.5 }),
              text(x(i), y - 14, c.kind, { size: 15, fill: c.good ? C.bg : c.think ? C.blue : C.muted }),
              text(x(i), y + 13, c.body, { size: 15.5, w: 600, fill: c.good ? C.bg : C.ink }),
              c.bad ? cross(x(i) + 48, y - 39, p, 11) : '',
              c.good ? tick(x(i) + 48, y - 39, p, 11) : '',
            )
          );
        })
        .join('');
    const topDim = lerp(1, 0.35, k(s, 3, 0, 0.12));
    const botDim = lerp(1, 0.35, pulse(s, 2, 2.1, 2.92, 3.04));
    return [
      group(topDim, heading(64, 54, 'Act-only'), row(ACT_ROW, 126)),
      `<line x1="64" y1="212" x2="904" y2="212" stroke="${C.faint}"/>`,
      group(botDim, heading(64, 254, 'ReAct'), row(REACT_ROW, 326)),
    ].join('');
  },
};

/* ------------------------------------------------------------------ 1.3 */

const tAsk = poly([[222, 150], [398, 150]]);
const tBack = poly([[398, 238], [222, 238]]);
const tA1 = curve(562, 172, 718, 112);
const tA2 = curve(718, 136, 562, 196);
const tB1 = curve(562, 196, 718, 268);
const tB2 = curve(718, 292, 562, 220);

export const toolCallMechanics: Pattern = {
  id: 'tool-call-mechanics',
  fig: '1.3',
  chapter: 'ch-1',
  name: 'Parallel tool calling',
  idea: 'The model emits tool_use blocks; the host dispatches them and returns ID-matched tool_result blocks.',
  legend: [['blue', 'message in flight'], ['light', 'latency']],
  steps: [
    { text: 'The model emits a structured tool_use block with an ID.', dur: 2.6 },
    { text: 'The host validates and dispatches the call.', dur: 3 },
    { text: 'tool_result returns, matched by tool_use_id.', dur: 2.8 },
    { text: 'Independent calls fan out in one turn, saving a round-trip.', dur: 4.4 },
  ],
  use: 'Independent, read-only lookups.',
  avoid: 'Concurrent calls with data dependencies or side effects.',
  code: `# one model turn, two independent requests
reply.tool_calls = [
    { id: "1", name: "weather", input: { city: "Paris" } },
    { id: "2", name: "fx_rate", input: { pair: "EUR/USD" } },
]

# your code runs both at once
results = await gather(*[run(c) for c in reply.tool_calls])

# each result carries its matching id
messages.append([{ id: c.id, content: r } for c, r in ...])`,
  refs: [
    { ref: R.toolUse, why: 'The message format, explained with examples.' },
    { ref: R.writingTools, why: 'How to name and describe tools so models use them well.' },
    { ref: R.parallelTools, why: 'When and how calls run together.' },
    { ref: R.oaiFn, why: 'The same idea in the OpenAI API.' },
  ],
  preview: 3.55,
  render(s) {
    const two = k(s, 3, 0, 0.12);
    const model = clamp(pulse(s, -1, -0.9, 0.5, 0.6) + pulse(s, 2.8, 2.9, 3.3, 3.36) + k(s, 3, 0.9, 1));
    const code = clamp(pulse(s, 0.8, 0.9, 1.5, 1.6) + pulse(s, 1.95, 2, 2.3, 2.4) + pulse(s, 3.34, 3.4, 3.46, 3.5) + pulse(s, 3.64, 3.68, 3.76, 3.8));
    const A = clamp(pulse(s, 1.45, 1.5, 1.6, 1.7) + pulse(s, 3.5, 3.54, 3.6, 3.64));
    const B = pulse(s, 3.5, 3.54, 3.6, 3.64);
    const askP = s < 3 ? k(s, 0, 0.3, 0.85) : k(s, 3, 0.16, 0.36);
    const backP = s < 3 ? k(s, 2, 0.25, 0.8) : k(s, 3, 0.74, 0.92);
    const gA = s < 3 ? k(s, 1, 0.1, 0.48) : k(s, 3, 0.36, 0.54);
    const gB = s < 3 ? k(s, 1, 0.6, 0.97) : k(s, 3, 0.58, 0.74);
    const bar = (x: number, w: number, y: number, p: number, blue: boolean, label: string) =>
      group(p, rect(x + w / 2, y, w, 28, { fill: blue ? C.blue : C.wash, stroke: blue ? C.blue : C.faint, rx: 5 }), text(x + w / 2, y, label, { size: 15, fill: blue ? C.bg : C.ink }));
    const tb = k(s, 3, 0.1, 0.3);
    return [
      wire(tAsk), wire(tBack), wire(tA1), wire(tA2), wire(tB1, { op: lerp(0.3, 1, two) }), wire(tB2, { op: lerp(0.3, 1, two) }),
      send(tAsk, askP), send(tBack, backP), send(tA1, gA), send(tA2, gB),
      s > 3 ? send(tB1, k(s, 3, 0.36, 0.54)) + send(tB2, k(s, 3, 0.58, 0.74)) : '',
      node(140, 194, 160, 150, 'LLM', { on: model, size: 19 }),
      node(480, 194, 160, 150, 'Host', { on: code, size: 19 }),
      node(810, 124, 180, 78, 'get_weather', { on: A, sub: 'tool' }),
      group(lerp(0.3, 1, two), node(810, 280, 180, 78, 'fx_rate', { on: B, sub: 'tool' })),
      swap(310, 122, ['tool_use #1', 'tool_use #1, #2'], two, { fill: mix(C.muted, C.blue, pulse(s, 0.2, 0.3, 0.9, 1)) }),
      swap(310, 266, ['tool_result #1', 'tool_result #1, #2'], two, { fill: mix(C.muted, C.blue, pulse(s, 2.15, 2.25, 2.85, 2.95)) }),
      group(
        lerp(0.0, 1, tb),
        text(60, 352, 'Serial', { a: 's', size: 15, fill: C.muted }),
        bar(200, 110, 352, 1, false, 'LLM'), bar(316, 90, 352, 1, false, 'tool 1'), bar(412, 110, 352, 1, false, 'LLM'), bar(528, 90, 352, 1, false, 'tool 2'), bar(624, 110, 352, 1, false, 'LLM'),
        text(60, 390, 'Parallel', { a: 's', size: 15, fill: C.blue, w: 600 }),
        bar(200, 110, 390, k(s, 3, 0.3, 0.4), true, 'LLM'), bar(316, 90, 390, k(s, 3, 0.45, 0.55), true, 'tools 1+2'), bar(412, 110, 390, k(s, 3, 0.85, 0.95), true, 'LLM'),
        text(760, 352, '3 LLM turns', { a: 's', size: 15, fill: C.muted }),
        text(760, 390, '2 LLM turns', { a: 's', size: 15, fill: C.blue, w: 600 }),
      ),
    ].join('');
  },
};

/* ------------------------------------------------------------------ 1.4 */

export const contextWindowAnatomy: Pattern = {
  id: 'context-window-anatomy',
  fig: '1.4',
  chapter: 'ch-1',
  name: 'Context window anatomy',
  idea: 'System prompt, tool schemas and message history share one finite token budget.',
  legend: [['ink', 'system prompt'], ['grey', 'tool schemas'], ['light', 'message history'], ['blue', 'latest turn'], ['dash', 'headroom']],
  steps: [
    { text: 'One finite token budget; no hidden state outside it.', dur: 2 },
    { text: 'System prompt and tool schemas form a fixed prefix.', dur: 2.4 },
    { text: 'Each turn appends reasoning and tool_result tokens.', dur: 4 },
    { text: 'At saturation, the oldest turns are truncated: context rot.', dur: 3.6 },
  ],
  use: 'Budgeting tokens across prefix, history and output.',
  avoid: 'Eager schema loading and raw log dumps: context rot precedes the hard limit.',
  code: `context = [
    system_prompt,      # always there
    *tool_schemas,      # always there
    *conversation,      # grows every turn
]

if count_tokens(context) > LIMIT:
    # drop, shorten or summarise the oldest turns`,
  refs: [
    { ref: R.contextEng, why: 'Treats context as a limited attention budget.' },
    { ref: R.windows, why: 'What counts toward the window, in detail.' },
    { ref: R.contextRot, why: 'Measured: quality drops as input grows.' },
    { ref: R.lostMiddle, why: 'Models miss facts placed in the middle.' },
    { ref: R.lcContext, why: 'Four simple strategies: write, select, compress, isolate.' },
  ],
  preview: 3.4,
  param: { label: 'Turns', min: 3, max: 10, step: 1, value: 9 },
  render(s, turns) {
    const FIX = 8;
    const PER = 6;
    const cap = 48;
    const fit = Math.min(turns, Math.floor((cap - FIX) / PER));
    const extra = turns - fit; // turns that force eviction
    const p3 = clamp(s - 2);
    const p4 = clamp(s - 3);
    const added = Math.min(fit, p3 * fit * 1.02);
    const evict = p4 * extra;
    let used = 0;
    const cells: string[] = [];
    for (let i = 0; i < cap; i++) {
      const x = 92 + (i % 12) * 50;
      const y = 118 + Math.floor(i / 12) * 58;
      cells.push(cell(x, y, 40, { stroke: C.faint, dash: true, rx: 6, sw: 1.2 }));
      let fill = '';
      let op = 0;
      if (i < 3) { fill = C.ink; op = k(s, 1, i * 0.06, 0.25 + i * 0.06); }
      else if (i < FIX) { fill = C.slate; op = k(s, 1, 0.35 + (i - 3) * 0.06, 0.6 + (i - 3) * 0.06); }
      else {
        const turn = Math.floor((i - FIX) / PER);
        const j = (i - FIX) % PER;
        if (turn < fit) {
          const local = clamp((added - turn) * 1.4 - j * 0.06);
          op = ease(local);
          const isNewest = clamp(1 - Math.max(0, added - turn - 1) * 2);
          const still = turn === fit - 1 ? 1 - clamp(p4 * extra * 4) * (extra > 0 ? 1 : 0) : isNewest;
          fill = mix('#c9d0db', C.blue, p4 > 0 && extra > 0 ? (turn === fit - 1 ? still : 0) : isNewest);
          // eviction: the slots of old turn e are emptied then reused by a new turn
          for (let e = 0; e < extra; e++) {
            if (e % fit !== turn) continue;
            const q = evict - e;
            if (q > 0) {
              const out = ease(clamp(q * 2.4 - j * 0.05));
              const inn = ease(clamp(q * 2.4 - 1.15 - j * 0.05));
              op = inn > 0 ? inn : Math.min(op, 1 - out);
              if (inn > 0) fill = mix('#c9d0db', C.blue, e === extra - 1 ? 1 : 1 - clamp((evict - e - 1) * 3));
            }
          }
        }
      }
      if (op > 0) { used += op; cells.push(cell(x, y, lerp(34, 40, op), { fill: fill || C.blue, rx: 6, op })); }
    }
    const pct = Math.round((used / cap) * 100);
    const gone = Math.min(extra, Math.floor(evict + 0.6 + (p4 >= 1 ? 1 : 0)) * (p4 > 0 ? 1 : 0));
    const shown = Math.min(gone, extra);
    return [
      heading(72, 58, 'Context window'),
      ...cells,
      vline(716, 48, 360),
      heading(752, 58, 'Tokens used'),
      rect(772, 218, 40, 244, { fill: C.wash, stroke: C.faint, rx: 6 }),
      `<rect x="752" y="${(340 - 2.44 * Math.min(100, pct)).toFixed(1)}" width="40" height="${(2.44 * Math.min(100, pct)).toFixed(1)}" rx="6" fill="${mix(C.slate, C.ink, clamp((pct - 90) / 10))}"/>`,
      text(816, 190, `${pct}%`, { a: 's', size: 30, w: 600 }),
      text(816, 226, 'full', { a: 's', fill: C.muted }),
      text(816, 290, `${shown} ${shown === 1 ? 'turn' : 'turns'}`, { a: 's', w: 600, size: 17, op: k(s, 3, 0.1, 0.3) }),
      text(816, 314, 'truncated', { a: 's', fill: C.muted, op: k(s, 3, 0.1, 0.3) }),
    ].join('');
  },
};

/* ------------------------------------------------------------------ 1.5 */

const wf = [poly([[136, 126], [226, 126]]), poly([[334, 126], [436, 126]]), poly([[544, 126], [646, 126]]), poly([[754, 126], [826, 126]])];
const agIn = poly([[136, 310], [266, 310]]);
const agA = curve(414, 290, 546, 262);
const agB = curve(414, 330, 546, 358);
const agOut = poly([[414, 310], [826, 310]]);

export const workflowVsAgent: Pattern = {
  id: 'workflow-vs-agent',
  fig: '1.5',
  chapter: 'ch-1',
  name: 'Workflows vs. agents',
  idea: 'Workflows orchestrate LLMs through predefined code paths; agents direct their own control flow.',
  legend: [['blue', 'token in flight'], ['ink', 'unhandled edge case']],
  steps: [
    { text: 'Workflow: predefined code path, deterministic hops.', dur: 3.4 },
    { text: 'Agent: model-directed control flow and tool selection.', dur: 4 },
    { text: 'An unhandled edge case breaks the static path.', dur: 2.8 },
    { text: 'The agent re-plans at runtime, paying in turns and latency.', dur: 5.8 },
  ],
  use: 'Workflows for predictable decomposition; agents for open-ended tasks.',
  avoid: 'Autonomy where a single augmented LLM call suffices.',
  code: `# Workflow: your code decides the path
def handle(task):
    return polish(draft(outline(task)))

# Agent: the model decides the path
def handle(task):
    while not done:
        action = llm.next_action(history)
        history.append(run(action))`,
  refs: [
    { ref: R.effectiveAgents, why: 'Where this distinction comes from.' },
    { ref: R.oaiGuide, why: 'A checklist for when an agent is worth it.' },
    { ref: R.lcWorkflows, why: 'Both patterns with runnable code.' },
    { ref: R.factors, why: 'A case for mostly-code agents.' },
  ],
  preview: 2.6,
  render(s) {
    const good = (i: number) => k(s, 0, 0.08 + i * 0.22, 0.28 + i * 0.22);
    const bad = (i: number) => k(s, 2, 0.1 + i * 0.35, 0.4 + i * 0.35);
    const wfDone = k(s, 0, 0.9, 1) * (1 - k(s, 2, 0, 0.1));
    const stuck = k(s, 2, 0.78, 0.95);
    const topDim = lerp(1, 0.35, clamp(pulse(s, 1, 1.1, 1.95, 2.05) + k(s, 3, 0, 0.08)));
    const botOn = clamp(lerp(0.35, 1, k(s, 1, 0, 0.1)) - 0.65 * pulse(s, 2, 2.1, 2.95, 3.05));
    const ag2 = s < 2.5;
    const inP = ag2 ? k(s, 1, 0.1, 0.3) : k(s, 3, 0.04, 0.17);
    const outA = ag2 ? k(s, 1, 0.34, 0.5) : k(s, 3, 0.2, 0.34);
    const backA = ag2 ? k(s, 1, 0.54, 0.7) : k(s, 3, 0.4, 0.54);
    const outB = ag2 ? 0 : k(s, 3, 0.57, 0.7);
    const backB = ag2 ? 0 : k(s, 3, 0.72, 0.85);
    const fin = ag2 ? k(s, 1, 0.74, 0.94) : k(s, 3, 0.87, 0.995);
    const failA = ag2 ? 0 : pulse(s, 3.34, 3.38, 3.98, 4.4);
    const done2 = (ag2 ? k(s, 1, 0.92, 1) : 0) * (1 - k(s, 2, 0, 0.1)) + k(s, 3, 0.96, 1);
    const modelOn = clamp(ag2 ? pulse(s, 1.26, 1.32, 1.4, 1.46) + pulse(s, 1.68, 1.72, 1.78, 1.84) : pulse(s, 3.18, 3.22, 3.26, 3.3) + pulse(s, 3.52, 3.55, 3.58, 3.62) + pulse(s, 3.82, 3.85, 3.88, 3.92));
    const rev = (path: typeof agA, p: number) => send({ ...poly([...path.pts].reverse() as [number, number][], 0) }, p);
    return [
      group(
        topDim,
        heading(64, 58, 'Workflow'),
        ...wf.map((p) => wire(p)),
        ...wf.map((p, i) => (s < 2 ? send(p, good(i)) : i < 2 ? send(p, bad(i), { bad: true }) : '')),
        node(96, 126, 80, 56, 'Input'),
        ...['LLM₁', 'LLM₂', 'LLM₃'].map((l, i) =>
          node(280 + i * 210, 126, 108, 64, l, { on: s < 2 ? pulse(s, 0.24 + i * 0.22, 0.3 + i * 0.22, 0.36 + i * 0.22, 0.42 + i * 0.22) : 0 })),
        node(864, 126, 76, 56, 'Output', { on: wfDone }),
        cross(544, 94, stuck, 13),
      ),
      `<line x1="64" y1="216" x2="904" y2="216" stroke="${C.faint}"/>`,
      group(
        botOn,
        heading(64, 252, 'Agent'),
        wire(agIn), wire(agOut), wire(agA, { arrow: false }), wire(agB, { arrow: false }),
        send(agIn, inP), send(agA, outA), rev(agA, backA), send(agB, outB), rev(agB, backB), send(agOut, fin),
        node(96, 310, 80, 56, 'Input'),
        node(340, 310, 148, 72, 'LLM', { on: modelOn, size: 19 }),
        node(616, 262, 136, 54, 'Search', { on: ag2 ? pulse(s, 1.48, 1.52, 1.56, 1.62) : 0 }),
        node(616, 358, 136, 54, 'Edit', { on: ag2 ? 0 : pulse(s, 3.66, 3.7, 3.74, 3.79) }),
        cross(684, 238, failA, 13),
        node(864, 310, 76, 56, 'Output', { on: done2 }),
      ),
    ].join('');
  },
};
