import type { LessonMeta } from '@/lib/types';

export default {
  id: 'sysdesign/data/labels-feedback',
  title: 'Labels: where they come from and when they arrive',
  level: 'intermediate',
  minutes: 45,
  kind: 'lesson',
  objectives: [
    'Name the four sources of labels (natural outcomes, implicit feedback, explicit feedback, human annotation) and the bias each brings',
    'Explain label delay and choose a label maturity window from the label arrival curve, trading label completeness against data freshness',
    'Recognise feedback loops (blocked purchases get no labels, unshown items get no clicks) and the holdouts and logging that break them',
    'Correct implicit feedback for position bias by logging what was shown and where',
  ],
  prerequisites: ['sysdesign/foundations/back-of-envelope', 'dataops/pipelines/retraining-triggers'],
  concepts: ['implicit-feedback', 'label-delay', 'label-maturity-window', 'feedback-loop', 'ranking-position-bias', 'chargeback'],
  references: [
    { title: 'Chip Huyen (2022). Designing Machine Learning Systems, chapter 4: Training data (natural labels, feedback loop length)', url: 'https://www.oreilly.com/library/view/designing-machine-learning/9781098107956/' },
    { title: 'Joachims, Swaminathan and Schnabel (2017). Unbiased Learning-to-Rank with Biased Feedback. WSDM', url: 'https://arxiv.org/abs/1608.04468' },
    { title: 'Stripe documentation: Disputes and chargebacks (how and when they arrive)', url: 'https://docs.stripe.com/disputes' },
    { title: 'Chen et al. (2019). Top-K Off-Policy Correction for a REINFORCE Recommender System. WSDM', url: 'https://arxiv.org/abs/1812.02353' },
    { title: 'Google: Rules of Machine Learning, rule 36: avoid feedback loops with positional features', url: 'https://developers.google.com/machine-learning/guides/rules-of-ml' },
  ],
} satisfies LessonMeta;
