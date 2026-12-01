import type { Chapter, Pattern, Ref } from '../core/types';
import { contextWindowAnatomy, reactReasoning, simpleAgentLoop, toolCallMechanics, workflowVsAgent } from './foundations';
import { evaluatorOptimizer, promptChaining, routingParallel } from './workflows';
import { agentSkills, codeMode, maskDontRemove, mcpArchitecture, toolDisclosure } from './tools';
import { compaction, kvCache, memoryHierarchy } from './memory';
import { managerHandoffs, orchestratorWorkers, sharedState } from './teams';
import { guardrails, longRunning } from './safety';
import { domainHarness, harnessAnatomy } from './compose';
import { brainHands, harnessAblation, mechanicalEnforcement, plannerGenEval, repoRecord } from './harness';

export const CHAPTERS: Chapter[] = [
  { id: 'ch-1', title: 'Foundations', blurb: 'What an agent is, and what it can see.' },
  { id: 'ch-2', title: 'Workflows', blurb: 'Fixed paths that solve most problems.' },
  { id: 'ch-3', title: 'Tools, MCP & Skills', blurb: 'Giving an agent abilities without clutter.' },
  { id: 'ch-4', title: 'Context & Memory', blurb: 'Keeping the right things in view.' },
  { id: 'ch-5', title: 'Multi-Agent', blurb: 'When more than one agent helps.' },
  { id: 'ch-6', title: 'Guardrails', blurb: 'Defense in depth.' },
  { id: 'ch-7', title: 'Harness', blurb: 'Everything around the model.' },
];

export const PATTERNS: Pattern[] = [
  simpleAgentLoop, reactReasoning, toolCallMechanics, contextWindowAnatomy, workflowVsAgent,
  promptChaining, routingParallel, evaluatorOptimizer,
  mcpArchitecture, agentSkills, toolDisclosure, codeMode, maskDontRemove,
  memoryHierarchy, kvCache, compaction,
  managerHandoffs, orchestratorWorkers, sharedState,
  guardrails,
  harnessAnatomy, domainHarness, repoRecord, mechanicalEnforcement, longRunning, plannerGenEval, brainHands, harnessAblation,
];

export const BY_ID: Record<string, Pattern> = Object.fromEntries(PATTERNS.map((p) => [p.id, p]));

/** Reading list: each source once, with the patterns that use it. */
export function readingList(): { ref: Ref; why: string; used: Pattern[] }[] {
  const map = new Map<string, { ref: Ref; why: string; used: Pattern[] }>();
  for (const p of PATTERNS) {
    for (const { ref, why } of p.refs) {
      const hit = map.get(ref.url);
      if (hit) hit.used.push(p);
      else map.set(ref.url, { ref, why, used: [p] });
    }
  }
  return [...map.values()];
}
