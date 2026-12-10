import type { ExamDef } from '@/lib/exam/types';
import { tasks } from './handson';
import { questions } from './questions';

export const causalExam: ExamDef = {
  track: 'causal',
  title: 'Causal inference certification exam',
  summary:
    'Scenario and calculation questions at the level of the University of Pennsylvania’s Crash Course in Causality and HarvardX’s Causal Diagrams course, extended with this track’s product-analytics practice: potential outcomes and confounding, causal graphs and the backdoor criterion, randomized experiments and their failures, stratification, regression and propensity scores, difference-in-differences, instruments and discontinuities, uplift and doubly robust estimation, and refutation and sensitivity checks.',
  certifications: [
    {
      name: 'A Crash Course in Causality: Inferring Causal Effects from Observational Data',
      vendor: 'University of Pennsylvania (Coursera)',
      url: 'https://www.coursera.org/learn/crash-course-in-causality',
      format:
        'Online course with graded quizzes and a certificate of completion: potential outcomes and causal effects, confounding and causal graphs, matching and propensity scores, inverse probability weighting and doubly robust estimators, and instrumental variables with compliance classes.',
    },
    {
      name: 'Causal Diagrams: Draw Your Assumptions Before Your Conclusions (PH559x)',
      vendor: 'HarvardX (edX)',
      url: 'https://www.edx.org/learn/data-analysis/harvard-university-causal-diagrams-draw-your-assumptions-before-your-conclusions',
      format:
        'Online course with graded exercises and an optional verified certificate on using directed acyclic graphs to represent causal assumptions: confounding, selection bias, colliders and choosing adjustment sets.',
    },
  ],
  domains: [
    {
      id: 'foundations',
      title: 'Correlation, confounding and potential outcomes',
      count: 14,
      maps: 'Penn course: potential outcomes, causal effects, confounding',
    },
    {
      id: 'graphs',
      title: 'Causal graphs and choosing controls',
      count: 14,
      maps: 'HarvardX PH559x: DAGs, confounding, colliders, selection bias · Penn course: backdoor criterion',
    },
    {
      id: 'experiments',
      title: 'Randomized experiments and their failures',
      count: 12,
      maps: 'Track content: randomization, interference, noncompliance · Penn course: compliance classes',
    },
    {
      id: 'adjustment',
      title: 'Stratification, regression and propensity scores',
      count: 18,
      maps: 'Penn course: matching, propensity scores, inverse probability weighting',
    },
    {
      id: 'quasi',
      title: 'Difference-in-differences, instruments and discontinuities',
      count: 18,
      maps: 'Penn course: instrumental variables · track content: DiD, event studies, regression discontinuity',
    },
    {
      id: 'ml',
      title: 'Heterogeneous effects, uplift and doubly robust estimation',
      count: 14,
      maps: 'Penn course: doubly robust estimators · track content: CATE, meta-learners, uplift curves, double ML',
    },
    {
      id: 'practice',
      title: 'Refutation, sensitivity and reporting',
      count: 10,
      maps: 'Track content: placebo tests, sensitivity analysis, decision-ready reports',
    },
  ],
  minutes: 150,
  passPercent: 75,
  questions,
  handsOn: { minutes: 120, passPercent: 70, tasks },
};
