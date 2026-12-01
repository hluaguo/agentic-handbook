import type { Pattern } from '../core/types';
import { C, at, clamp, cross, group, heading, hline, k, lerp, mix, node, poly, pulse, rect, text, tick, wire } from '../core/kit';
import { R } from './refs';

/* ------------------------------------------------------------------ 6.1 */

const GX = [258, 570, 758];
const RY = 206;

export const guardrails: Pattern = {
  id: 'layered-guardrails',
  fig: '6.1',
  chapter: 'ch-6',
  name: 'Layered guardrails & HITL',
  idea: 'Input tripwires, human-in-the-loop approval and output checks as defense in depth.',
  legend: [['blue', 'allowed'], ['ink', 'tripwire'], ['light', 'pending']],
  steps: [
    { text: 'Defense in depth: input, action and output guardrails.', dur: 2.4 },
    { text: 'Input tripwire blocks a prompt injection pre-inference.', dur: 3.2 },
    { text: 'A high-risk tool call pauses for HITL approval.', dur: 4 },
    { text: 'Approved; the output guardrail checks PII and releases.', dur: 4 },
  ],
  use: 'Untrusted input or irreversible side effects.',
  avoid: 'Approval fatigue, and combining the lethal trifecta in one agent.',
  code: `if input_check(message).blocked:        # check 1
    return "Sorry, I can't help with that."

for call in agent.run(message):
    if call.tool.is_risky:              # check 2
        if not await ask_human(call):
            continue
    run(call)

return output_check(reply)              # check 3`,
  refs: [
    { ref: R.oaiGuide, why: 'The guardrail chapter is the clearest intro.' },
    { ref: R.trifecta, why: 'The three things you should never combine.' },
    { ref: R.oaiInject, why: 'How tricks work and how to limit the damage.' },
    { ref: R.ruleOfTwo, why: 'A simple rule for how much an agent may do.' },
    { ref: R.oaiGuard, why: 'Guardrails in code.' },
    { ref: R.oaiHitl, why: 'Pausing for approval in code.' },
    { ref: R.autoMode, why: 'Fewer approval pop-ups without losing safety.' },
    { ref: R.camel, why: 'Paper: safety by design, not by prompt.' },
  ],
  preview: 2.95,
  render(s) {
    const blocked = k(s, 1, 0.5, 0.68);
    const pt = (): string => {
      let x = -1, y = RY, op = 0, bad = false;
      if (s > 1 && s < 2) {
        bad = true;
        const p = k(s, 1, 0.1, 0.52);
        x = lerp(120, 232, p);
        const d = k(s, 1, 0.62, 0.95);
        y = RY + d * 70;
        x -= d * 30;
        op = clamp(p * 5) * (1 - k(s, 1, 0.82, 0.98));
      } else if (s >= 2 && s < 3) {
        const p1 = k(s, 2, 0.06, 0.4);
        const p2 = k(s, 2, 0.52, 0.8);
        x = p2 > 0 ? lerp(414, 544, p2) : lerp(120, 414, p1);
        op = p2 > 0 ? 1 : clamp(p1 * 6);
      } else if (s >= 3) {
        const p1 = k(s, 3, 0.34, 0.52);
        const p2 = k(s, 3, 0.62, 0.9);
        x = p2 > 0 ? lerp(700, 846, p2) : lerp(544, 700, p1);
        op = 1 - k(s, 3, 0.86, 0.94);
      }
      return op < 0.01 ? '' : `<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="11" fill="${bad ? C.ink : C.blue}" opacity="${op.toFixed(3)}"/>`;
    };
    const o1 = k(s, 2, 0.04, 0.18) * (1 - k(s, 2, 0.34, 0.5));
    const o2 = k(s, 3, 0.2, 0.36) * (1 - k(s, 3, 0.55, 0.68));
    const o3 = k(s, 3, 0.6, 0.72) * (1 - k(s, 3, 0.86, 0.98));
    const gate = (x: number, open: number, hot: number) =>
      rect(x, RY - 30 - open * 26, 12, 56, { fill: mix(C.slate, hot > 0 ? C.ink : C.blue, Math.max(hot, open)), rx: 4 }) +
      rect(x, RY + 30 + open * 26, 12, 56, { fill: mix(C.slate, hot > 0 ? C.ink : C.blue, Math.max(hot, open)), rx: 4 });
    const intro = (i: number) => k(s, 0, 0.1 + i * 0.25, 0.35 + i * 0.25);
    const wait = pulse(s, 2.8, 2.9, 3.2, 3.3);
    const ask = k(s, 3, 0.02, 0.28);
    const reading = pulse(s, 2.36, 2.42, 2.54, 2.62);
    const ring = 2 * Math.PI * 22;
    return [
      hline(120, RY, GX[0] - 10), hline(GX[0] + 10, RY, 340), hline(488, RY, GX[1] - 10), hline(GX[1] + 10, RY, GX[2] - 10), hline(GX[2] + 10, RY, 834),
      ...[0, 1, 2].map((i) => group(lerp(0.3, 1, intro(i)), gate(GX[i], [o1, o2, o3][i], i === 0 ? pulse(s, 1.48, 1.56, 1.9, 2.02) : 0))),
      pt(),
      node(80, RY, 80, 60, 'Input'),
      node(414, RY, 148, 84, 'Agent', { on: reading, size: 19 }),
      node(874, RY, 80, 60, 'Output', { on: k(s, 3, 0.86, 0.97) }),
      ...['L1 · Input', 'L2 · HITL', 'L3 · Output'].map((l, i) => text(GX[i], 84, l, { w: 600, size: 17, op: lerp(0.35, 1, intro(i)) })),
      cross(GX[0], 318, blocked * (1 - k(s, 2, 0, 0.1))), text(GX[0], 366, 'tripwire', { w: 600, op: blocked * (1 - k(s, 2, 0, 0.1)) }),
      tick(GX[0], 318, k(s, 2, 0.12, 0.26)), text(GX[0], 366, 'pass', { fill: C.blue, w: 600, op: k(s, 2, 0.14, 0.28) }),
      group(clamp(wait + (s > 3 ? 1 - k(s, 3, 0.28, 0.36) : 0)), `<circle cx="${GX[1]}" cy="318" r="22" fill="none" stroke="${C.faint}" stroke-width="5"/><circle cx="${GX[1]}" cy="318" r="22" fill="none" stroke="${C.blue}" stroke-width="5" stroke-dasharray="${(ring * ask).toFixed(2)} ${ring.toFixed(2)}" transform="rotate(-90 ${GX[1]} 318)"/>`),
      text(GX[1], 366, 'refund($850)', { w: 600, op: clamp(wait + (s > 3 ? 1 - k(s, 3, 0.24, 0.32) : 0)) }),
      tick(GX[1], 318, k(s, 3, 0.36, 0.48)), text(GX[1], 366, 'approved', { w: 600, fill: C.blue, op: k(s, 3, 0.36, 0.5) }),
      tick(GX[2], 318, k(s, 3, 0.66, 0.8)), text(GX[2], 366, 'no PII', { w: 600, fill: C.blue, op: k(s, 3, 0.66, 0.8) }),
    ].join('');
  },
};

/* ------------------------------------------------------------------ 6.2 */

const SX = [170, 376, 582, 788];

export const longRunning: Pattern = {
  id: 'long-running-harness',
  fig: '7.5',
  chapter: 'ch-7',
  name: 'Long-running agent harness',
  idea: 'An initializer plus coding sessions hand off through durable artifacts and verified commits.',
  legend: [['blue', 'E2E verified'], ['ink', 'initializer'], ['dash', 'failing']],
  steps: [
    { text: 'Initializer: writes feature_list.json and init.sh.', dur: 3 },
    { text: 'Coding session: one feature, E2E test, git commit.', dur: 4 },
    { text: 'A fresh context rehydrates from durable artifacts.', dur: 4 },
    { text: 'Incremental progress until every feature passes.', dur: 4 },
  ],
  use: 'Multi-hour tasks spanning many context windows.',
  avoid: 'Missing E2E verification, or one-shotting the whole spec.',
  code: `# every session starts with an empty memory
read("progress.md")
read("feature_list.json")
run("git log --oneline -10")

feature = next_not_done()
build(feature)

if end_to_end_test(feature).passed:
    mark_done(feature)
    run("git commit")
    append("progress.md", what_i_did)`,
  refs: [
    { ref: R.harness, why: 'The setup-then-build pattern shown here.' },
    { ref: R.harnessApps, why: '2026 update: planner, builder and evaluator.' },
    { ref: R.managed, why: 'Separating the agent, its session and its sandbox.' },
    { ref: R.oaiHarness, why: 'A team that let agents write nearly everything.' },
    { ref: R.compiler, why: 'Many agents on one big project for weeks.' },
    { ref: R.sdk, why: 'Build your own harness.' },
  ],
  preview: 3.3,
  render(s) {
    const st = (i: number) => (i === 0 ? k(s, 0, 0.05, 0.3) : i === 1 ? k(s, 1, 0.02, 0.2) : i === 2 ? k(s, 2, 0.15, 0.35) : k(s, 3, 0.04, 0.22));
    const active = (i: number) =>
      i === 0 ? pulse(s, 0.1, 0.3, 0.95, 1.05) : i === 1 ? pulse(s, 1.05, 1.2, 2.0, 2.12) : i === 2 ? pulse(s, 2.2, 2.35, 3, 3.08) : pulse(s, 3.08, 3.2, 3.9, 3.98);
    const ended = (i: number) => (i === 0 ? k(s, 1, 0, 0.12) : i === 1 ? k(s, 2, 0, 0.12) : i === 2 ? k(s, 3, 0, 0.1) : k(s, 3, 0.9, 1));
    const readP = (i: number) => (i === 1 ? k(s, 1, 0.16, 0.4) : i === 2 ? k(s, 2, 0.32, 0.54) : i === 3 ? k(s, 3, 0.2, 0.36) : 0);
    const saveP = (i: number) => (i === 0 ? k(s, 0, 0.35, 0.62) : i === 1 ? k(s, 1, 0.58, 0.82) : i === 2 ? k(s, 2, 0.66, 0.86) : k(s, 3, 0.5, 0.68));
    const done = [k(s, 1, 0.8, 0.96), k(s, 2, 0.84, 0.97), k(s, 3, 0.66, 0.8), k(s, 3, 0.74, 0.88)];
    const listP = (i: number) => k(s, 0, 0.6 + i * 0.07, 0.74 + i * 0.07);
    const parts: string[] = [];
    for (let i = 0; i < 4; i++) {
      const dn = poly([[SX[i] + 28, 152], [SX[i] + 28, 218]]);
      const up = poly([[SX[i] - 28, 218], [SX[i] - 28, 152]]);
      const a = active(i);
      parts.push(wire(dn, { op: st(i) * lerp(1, 0.4, ended(i)) }), i > 0 ? wire(up, { op: st(i) * lerp(1, 0.4, ended(i)) }) : '');
      const dot = (p: typeof dn, v: number) => { if (v <= 0.001 || v >= 0.999) return ''; const [x, y] = at(p, v); return `<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="8" fill="${C.blue}" opacity="${clamp(Math.min(v, 1 - v) * 10).toFixed(3)}"/>`; };
      parts.push(dot(dn, saveP(i)), i > 0 ? dot(up, readP(i)) : '');
      parts.push(rect(SX[i], 112, 176, 78, { stroke: C.faint, dash: true, sw: 1.2, op: 1 - st(i) }));
      parts.push(group(st(i) * lerp(1, 0.5, ended(i)), rect(SX[i], 112, 176, 78, { fill: mix(C.bg, C.blueWash, a), stroke: mix(i === 0 ? C.ink : C.line, C.blue, i === 0 ? 0 : a), sw: lerp(1.5, 2.2, Math.max(a, i === 0 ? 0.6 : 0)) }),
        text(SX[i], 100, `Session ${i}`, { w: 600, size: 17 }), text(SX[i], 125, ['initializer', 'feature 1', 'feature 2', 'features 3, 4'][i], { size: 15, fill: C.muted })));
    }
    return [
      heading(82, 48, 'Context windows'),
      ...parts,
      rect(479, 246, 794, 48, { fill: C.wash, stroke: C.line, rx: 8 }),
      text(479, 246, 'progress.txt · feature_list.json · git', { w: 600 }),
      heading(82, 310, 'feature_list.json'),
      ...[0, 1, 2, 3].map((i) => group(lerp(0.0, 1, listP(i)),
        rect(SX[i], 362, 176, 54, { dash: done[i] < 0.5, fill: mix(C.bg, C.blueWash, done[i]), stroke: mix(C.line, C.blue, done[i]), rx: 8 }),
        text(SX[i] - 12, 362, `Feature ${i + 1}`, { w: 600, size: 16, fill: mix(C.ink, C.blue, done[i]) }), tick(SX[i] + 60, 362, done[i], 11))),
    ].join('');
  },
};
