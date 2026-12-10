import type { GlossaryTerm } from '@/lib/types';

// Glossary terms for the causal/foundations chapter (merged into the glossary by content/index.ts).
export default [
  {
    id: 'causal-effect',
    term: 'Causal effect',
    short: 'How much an outcome changes when you change one thing and hold everything else as it was. For one person: their outcome with the treatment minus their outcome without it.',
    long: 'A correlation says two things move together in the data; a causal effect says what would happen if you intervened. Causal inference is the set of methods for estimating the second from data.',
    introducedIn: 'causal/foundations/correlation-causation',
    aliases: ['treatment effect', 'effect'],
  },
  {
    id: 'confounding-bias',
    term: 'Confounding bias',
    short: 'The part of a raw difference between treated and untreated groups that comes from a confounder rather than from the treatment.',
    introducedIn: 'causal/foundations/correlation-causation',
    aliases: ['confounding'],
  },
  {
    id: 'potential-outcomes',
    term: 'Potential outcomes',
    short: 'The two outcomes each unit has in principle: Y(1) if treated and Y(0) if not. Only one is ever observed; the other is the counterfactual.',
    introducedIn: 'causal/foundations/potential-outcomes',
    aliases: ['Y(1)', 'Y(0)', 'Rubin causal model'],
  },
  {
    id: 'counterfactual',
    term: 'Counterfactual',
    short: 'What would have happened under the choice that was not made: a treated user’s outcome without the treatment, or an untreated user’s outcome with it. Never observed.',
    introducedIn: 'causal/foundations/potential-outcomes',
  },
  {
    id: 'average-treatment-effect',
    term: 'Average treatment effect (ATE)',
    short: 'The average of Y(1) − Y(0) over everyone: the change in the average outcome if everybody got the treatment compared with nobody.',
    introducedIn: 'causal/foundations/potential-outcomes',
    aliases: ['ATE'],
  },
  {
    id: 'att',
    term: 'Average effect on the treated (ATT)',
    short: 'The average of Y(1) − Y(0) over only the units that were actually treated. Differs from the ATE when the people who choose a treatment benefit more or less than others.',
    introducedIn: 'causal/foundations/potential-outcomes',
    aliases: ['ATT', 'ATET'],
  },
  {
    id: 'selection-bias',
    term: 'Selection bias',
    short: 'In causal inference: the treated group would have had different outcomes than the untreated group even without the treatment, E[Y(0) | treated] − E[Y(0) | untreated]. Naive difference = ATT + selection bias.',
    introducedIn: 'causal/foundations/potential-outcomes',
  },
  {
    id: 'causal-graph',
    term: 'Causal graph (DAG)',
    short: 'A diagram of variables with arrows from causes to effects and no loops (a directed acyclic graph). It writes down your assumptions so you can work out what to control for.',
    introducedIn: 'causal/foundations/causal-graphs',
    aliases: ['causal DAG', 'directed acyclic graph'],
  },
  {
    id: 'backdoor-path',
    term: 'Backdoor path',
    short: 'A path from treatment to outcome that starts with an arrow pointing INTO the treatment (T ← E → Y). Open backdoor paths carry non-causal association and must be blocked.',
    introducedIn: 'causal/foundations/causal-graphs',
  },
  {
    id: 'collider',
    term: 'Collider',
    short: 'A variable on a path where two arrows meet head to head (T → S ← Y). A collider blocks the path by itself; controlling for it, or for anything it causes, opens the path and creates bias.',
    introducedIn: 'causal/foundations/causal-graphs',
  },
  {
    id: 'mediator',
    term: 'Mediator',
    short: 'A variable on a causal path between treatment and outcome (T → D → Y). Controlling for it removes the part of the effect that flows through it.',
    introducedIn: 'causal/foundations/causal-graphs',
  },
  {
    id: 'backdoor-criterion',
    term: 'Backdoor criterion',
    short: 'A set of controls identifies the causal effect if it blocks every backdoor path and contains nothing caused by the treatment.',
    introducedIn: 'causal/foundations/causal-graphs',
    aliases: ['adjustment set'],
  },
] satisfies GlossaryTerm[];
