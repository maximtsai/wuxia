import type { HumanoidRig } from '../HumanoidRig';

export type BurstKind =
  | 'ironShirt'
  | 'dance'
  | 'blessing'
  | 'enrage'
  | 'secondWind'
  | 'steady'
  | 'shield'
  | 'stillWater'
  | 'mend'
  | 'qiVortex'
  | 'heal'
  | 'focus'
  | 'shadowSplit'
  | 'vicious'
  | 'ward'
  | 'cleanse'
  | 'accelerate';

/** What a fighter carries right now, read from the fight each frame. */
export type Aura =
  | { kind: 'ironShirt'; stacks: number }
  | { kind: 'dance'; stacks: number }
  | { kind: 'blessing'; strength: number }
  | { kind: 'enrage'; stacks: number }
  | { kind: 'secondWind'; strength: number }
  | { kind: 'reticle' }
  | { kind: 'aimLine'; at: string }
  | { kind: 'focus' }
  | { kind: 'vicious' }
  | { kind: 'ward'; count: number };

export type Anchors = ReturnType<HumanoidRig['anchors']>;

export type Burst = {
  kind: BurstKind;
  /** Whose effect it is, and whom it reaches (an ally shielded or blessed). */
  actor: string;
  targets: string[];
  start: number;
  age: number;
  spawned: boolean;
};

export type AnchorLookup = (id: string) => Anchors | null;

export const BURST_TIME: Record<BurstKind, number> = {
  ironShirt: 1.0,
  dance: 1.2,
  blessing: 1.1,
  enrage: 1.1,
  secondWind: 1.6,
  steady: 1.0,
  shield: 0.7,
  stillWater: 1.2,
  mend: 1.1,
  qiVortex: 1.1,
  heal: 1.2,
  focus: 0.9,
  shadowSplit: 1.2,
  vicious: 0.8,
  ward: 0.9,
  cleanse: 0.9,
  accelerate: 0.7,
};

/** When in its move each burst begins, so it peaks with the pose. */
export const BURST_LEAD: Partial<Record<BurstKind, number>> = {
  ironShirt: 0.2,
  dance: 0.1,
  enrage: 0.25,
  secondWind: 0.2,
  steady: 0.15,
  qiVortex: 0.1,
  heal: 0.2,
  focus: 0.2,
};

export const bell = (u: number) =>
  Math.sin(Math.PI * Math.min(1, Math.max(0, u)));
export const rand = (a: number, b: number) => a + Math.random() * (b - a);
