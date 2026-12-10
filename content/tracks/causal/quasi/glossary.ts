import type { GlossaryTerm } from '@/lib/types';

// Glossary terms for the causal/quasi chapter (merged into the glossary by content/index.ts).
export default [
  {
    id: 'difference-in-differences',
    term: 'Difference-in-differences',
    short:
      'An estimate of an effect as (change over time in the treated group) minus (change over the same time in a comparison group). The second change removes whatever would have happened anyway; fixed gaps between the groups cancel too.',
    introducedIn: 'causal/quasi/difference-in-differences',
    aliases: ['DiD', 'diff-in-diff', 'DD'],
  },
  {
    id: 'parallel-trends',
    term: 'Parallel trends',
    short:
      'The assumption behind difference-in-differences: without the treatment, the treated group’s outcome would have changed by the same amount as the comparison group’s. It cannot be proven, but diverging trends before the treatment are a warning.',
    introducedIn: 'causal/quasi/difference-in-differences',
    aliases: ['common trends', 'parallel trends assumption'],
  },
  {
    id: 'event-study',
    term: 'Event study',
    short:
      'A chart of the treated-minus-comparison gap in each period relative to the treatment start. Pre-treatment points near zero support parallel trends; post-treatment points show how the effect develops over time.',
    introducedIn: 'causal/quasi/difference-in-differences',
    aliases: ['event-study plot', 'dynamic DiD'],
  },
  {
    id: 'instrumental-variable',
    term: 'Instrumental variable',
    short:
      'Something that pushes people towards a treatment but affects the outcome only through that treatment, such as a randomized encouragement. Dividing its effect on the outcome by its effect on the treatment gives the treatment’s effect.',
    introducedIn: 'causal/quasi/instrumental-variables',
    aliases: ['instrument', 'IV', 'Wald estimator', 'two-stage least squares', '2SLS'],
  },
  {
    id: 'exclusion-restriction',
    term: 'Exclusion restriction',
    short:
      'The IV assumption that the instrument changes the outcome only by changing the treatment, with no side path. It cannot be tested from the data and must be argued from how the instrument works.',
    introducedIn: 'causal/quasi/instrumental-variables',
    aliases: ['exclusion assumption'],
  },
  {
    id: 'late',
    term: 'Local average treatment effect (LATE)',
    short:
      'The effect an instrument identifies: the average effect for compliers, the people who take the treatment because of the instrument and would not otherwise. It may differ from the effect for everyone.',
    introducedIn: 'causal/quasi/instrumental-variables',
    aliases: ['LATE', 'complier average causal effect', 'CACE', 'compliers'],
  },
  {
    id: 'weak-instrument',
    term: 'Weak instrument',
    short:
      'An instrument that barely moves the treatment. The IV estimate divides by that small first-stage effect, so it becomes very noisy and biased towards the naive estimate. A first-stage F statistic below about 10 is the usual warning.',
    introducedIn: 'causal/quasi/instrumental-variables',
    aliases: ['first-stage F', 'weak instruments'],
  },
  {
    id: 'regression-discontinuity',
    term: 'Regression discontinuity',
    short:
      'A design for treatments given by a cutoff on a score: units just above and just below the cutoff are nearly identical, so the jump in the outcome at the cutoff estimates the effect for units near it.',
    introducedIn: 'causal/quasi/regression-discontinuity',
    aliases: ['RDD', 'RD design', 'regression discontinuity design'],
  },
  {
    id: 'running-variable',
    term: 'Running variable',
    short:
      'The score whose cutoff decides treatment in a regression discontinuity, such as an exam score or a risk score. Also called the forcing variable.',
    introducedIn: 'causal/quasi/regression-discontinuity',
    aliases: ['forcing variable', 'assignment variable'],
  },
  {
    id: 'bandwidth',
    term: 'Bandwidth',
    short:
      'How far from the cutoff a regression discontinuity uses data. Narrow keeps only very similar units (less bias, more noise); wide uses more units but relies more on the fitted lines’ shape (less noise, more bias).',
    introducedIn: 'causal/quasi/regression-discontinuity',
    aliases: ['window'],
  },
] satisfies GlossaryTerm[];
