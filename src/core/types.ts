export type RefKind = 'Article' | 'Docs' | 'Paper' | 'Guide' | 'Code';

export interface Ref {
  title: string;
  org: string;
  kind: RefKind;
  url: string;
}

export interface Step {
  /** One short sentence: the caption. */
  text: string;
  /** Seconds of motion; the figure then holds still long enough to read. */
  dur: number;
}

export interface Param {
  label: string;
  min: number;
  max: number;
  step: number;
  value: number;
  format?: (v: number) => string;
}

export type LegendKind = 'blue' | 'grey' | 'light' | 'dash' | 'ink';

export interface Pattern {
  id: string;
  fig: string;
  chapter: string;
  name: string;
  /** One plain sentence, used for Markdown and screen readers. */
  idea: string;
  legend: [LegendKind, string][];
  steps: Step[];
  use: string;
  avoid: string;
  code: string;
  /** First entry is the recommended starting point. `why` says what you get from it. */
  refs: { ref: Ref; why: string }[];
  /** Step time used for the still gallery thumbnail. */
  preview: number;
  param?: Param;
  /** s is step time: step i animates over [i, i+1]. Returns SVG children for a 960×420 canvas. */
  render: (s: number, param: number) => string;
}

export interface Chapter {
  id: string;
  title: string;
  blurb: string;
}
