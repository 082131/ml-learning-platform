// Code for "Correlation, causation and confounding". The slotted program is linked to the explorer
// (src/lib/causal/foundations.ts computes the same numbers). The runnable simulation was run with CPython 3.13 and
// NumPy 2.5.3 and its output copied; python-outputs.test.ts re-runs it.
import { lineOf, span } from '@/lib/foundations/annotate';
import { confoundExperiment, type ConfoundState } from '@/lib/causal/foundations';
import type { CodeExample } from '@/lib/types';

export const confound = confoundExperiment('causal-confound');

const COUNTS = `users = {"heavy": 3000, "light": 7000}
opt_in = {"heavy": {{heavyOptIn}} / 100, "light": 0.20}
base = {"heavy": 30 + {{heavyGap}}, "light": 30}     # retention in % without notifications
effect = {{effect}}                                 # true effect in points, same for everyone

on = {g: users[g] * opt_in[g] for g in users}       # opted-in users per group
off = {g: users[g] - on[g] for g in users}
ret_on = sum(on[g] * (base[g] + effect) for g in users) / sum(on.values())
ret_off = sum(off[g] * base[g] for g in users) / sum(off.values())
print(f"naive gap: {ret_on - ret_off:+.2f} points")

within = {g: (base[g] + effect) - base[g] for g in users}   # compare like with like
adjusted = sum(users[g] * within[g] for g in users) / sum(users.values())
print(f"within-group gap, averaged: {adjusted:+.2f} points")`;

const st = (s: unknown) => s as ConfoundState;

export const countsCode: CodeExample = {
  id: 'causal-confound-counts',
  language: 'python',
  source: COUNTS,
  slots: {
    heavyOptIn: (s) => String(st(s).heavyOptIn),
    heavyGap: (s) => String(st(s).heavyGap),
    effect: (s) => String(st(s).effect),
  },
  annotations: [
    {
      id: 'opt-in',
      ...span(COUNTS, lineOf(COUNTS, 'opt_in = '), '"heavy": {{heavyOptIn}} / 100'),
      kind: 'variable',
      title: 'Who chooses the treatment',
      what: 'The share of heavy users who turn notifications on. Light users always opt in at 20%.',
      why: 'When heavy users opt in more, the opted-in group is mostly heavy users. That, not the notifications, is what makes the groups different.',
    },
    {
      id: 'base',
      ...span(COUNTS, lineOf(COUNTS, 'base = '), '30 + {{heavyGap}}'),
      kind: 'variable',
      title: 'The confounder’s own effect',
      what: 'Heavy users retain better whether or not they get notifications.',
      why: 'Engagement drives both opt-in and retention. That double role is what makes it a confounder.',
    },
    {
      id: 'naive',
      ...span(COUNTS, lineOf(COUNTS, 'ret_on = '), 'sum(on[g] * (base[g] + effect) for g in users) / sum(on.values())'),
      kind: 'math',
      title: 'Retention of the opted-in group',
      what: 'A weighted average of each group’s retention, weighted by how many opted-in users the group has.',
      why: 'This is all a dashboard can show you. The weights differ between the two sides, which is where the bias comes from.',
    },
    {
      id: 'within',
      ...span(COUNTS, lineOf(COUNTS, 'within = '), '(base[g] + effect) - base[g]'),
      kind: 'math',
      title: 'Like with like',
      what: 'The gap between opted-in and other users inside one engagement group.',
      why: 'Inside a group, engagement is the same on both sides, so it cannot explain the gap. Only the notifications are left.',
    },
  ],
};

const SIM = `import numpy as np

rng = np.random.default_rng(0)
n = 100_000
heavy = rng.random(n) < 0.30                      # 30% heavy users: the confounder
p_opt_in = np.where(heavy, 0.60, 0.20)            # heavy users opt in far more often
notified = rng.random(n) < p_opt_in
p_retain = np.where(heavy, 0.60, 0.30) + 0.02 * notified   # true effect: +2 points
retained = rng.random(n) < p_retain

def gap(mask):
    return retained[mask & notified].mean() - retained[mask & ~notified].mean()

everyone = np.ones(n, dtype=bool)
print(f"naive gap, everyone:  {gap(everyone) * 100:+.1f} points")
print(f"gap among heavy users: {gap(heavy) * 100:+.1f} points")
print(f"gap among light users: {gap(~heavy) * 100:+.1f} points")

# The same users, but a coin decides who gets notifications.
coin = rng.random(n) < 0.5
p_retain_rct = np.where(heavy, 0.60, 0.30) + 0.02 * coin
retained_rct = rng.random(n) < p_retain_rct
print(f"randomized gap:        {(retained_rct[coin].mean() - retained_rct[~coin].mean()) * 100:+.1f} points")`;

export const simRunner: CodeExample = {
  id: 'causal-confound-sim',
  language: 'python',
  run: 'pyodide',
  source: SIM,
  annotations: [
    {
      id: 'opt',
      ...span(SIM, lineOf(SIM, 'p_opt_in = '), 'np.where(heavy, 0.60, 0.20)'),
      kind: 'function',
      title: 'Self-selection',
      what: 'Each user’s chance of opting in depends on whether they are a heavy user.',
      why: 'This one line creates the confounding: the treatment is no longer independent of engagement.',
    },
    {
      id: 'effect',
      ...span(SIM, lineOf(SIM, 'p_retain = '), '0.02 * notified'),
      kind: 'math',
      title: 'The true effect',
      what: 'Notifications add 2 points to anyone’s chance of staying.',
      why: 'We wrote the truth into the simulation, so we can check which comparison recovers it.',
    },
    {
      id: 'coin',
      ...span(SIM, lineOf(SIM, 'coin = '), 'rng.random(n) < 0.5'),
      kind: 'function',
      title: 'Randomization',
      what: 'A coin flip decides who gets notifications, ignoring engagement.',
      why: 'Heavy and light users end up in both groups in the same proportions, so the gap measures only the notifications.',
    },
  ],
  expectedOutput: `naive gap, everyone:  +13.8 points
gap among heavy users: +2.9 points
gap among light users: +1.9 points
randomized gap:        +2.0 points`,
};
