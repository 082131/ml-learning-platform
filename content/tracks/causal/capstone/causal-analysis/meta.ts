import type { LessonMeta } from '@/lib/types';

export default {
  id: 'causal/capstone/causal-analysis',
  title: 'Capstone: did study reminders cause more active days?',
  level: 'advanced',
  minutes: 90,
  kind: 'capstone',
  objectives: [
    'Turn a vague question into a precise causal question with a treatment, an outcome, a population and an effect (ATE or ATT)',
    'Draw the causal graph, choose controls with the backdoor criterion and estimate the effect with two different estimators',
    'Run refutation checks: a placebo outcome, a placebo treatment and a sensitivity analysis for an unmeasured confounder',
    'Write a decision-ready summary that states the estimate, its interval, its assumptions and how much it would take to overturn it',
  ],
  prerequisites: ['causal/ml/doubly-robust', 'causal/quasi/regression-discontinuity'],
  concepts: ['placebo-test', 'sensitivity-analysis', 'backdoor-criterion', 'doubly-robust', 'causal-graph'],
  references: [
    { title: 'Sharma and Kiciman, DoWhy: an end-to-end library for causal inference (documentation)', url: 'https://www.pywhy.org/dowhy/' },
    { title: 'Cinelli and Hazlett (2020), Making sense of sensitivity: extending omitted variable bias', url: 'https://doi.org/10.1111/rssb.12348' },
    { title: 'VanderWeele and Ding (2017), Sensitivity analysis in observational research: introducing the E-value', url: 'https://doi.org/10.7326/M16-2607' },
  ],
} satisfies LessonMeta;
