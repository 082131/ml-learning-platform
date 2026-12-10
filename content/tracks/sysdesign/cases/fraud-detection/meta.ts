import type { LessonMeta } from '@/lib/types';

export default {
  id: 'sysdesign/cases/fraud-detection',
  title: 'Case study: card fraud detection',
  level: 'advanced',
  minutes: 50,
  kind: 'lesson',
  objectives: [
    'Walk a fraud detection design from requirements to monitoring in the order an interview expects',
    'Explain why accuracy is meaningless at 1% fraud, and choose thresholds by pricing each kind of mistake',
    'Design a three-way decision (approve, review, block) that respects a fixed manual review capacity',
    'Combine streaming velocity features, rules and a model inside a 100 ms budget, with a safe fallback',
    'Handle delayed chargeback labels and adversarial drift when training, evaluating and monitoring',
  ],
  prerequisites: ['sysdesign/operations/monitoring-retraining', 'sysdesign/data/labels-feedback', 'sysdesign/serving/batch-vs-online'],
  concepts: ['chargeback', 'class-imbalance', 'review-queue', 'precision-recall', 'label-delay', 'streaming-inference'],
  references: [
    { title: 'Stripe documentation: disputes and fraud', url: 'https://docs.stripe.com/disputes' },
    { title: 'Stripe engineering: how we built Radar, machine learning for fraud prevention', url: 'https://stripe.com/blog/how-we-built-it-stripe-radar' },
    { title: 'Elkan (2001). The Foundations of Cost-Sensitive Learning. IJCAI', url: 'https://cseweb.ucsd.edu/~elkan/rescale.pdf' },
    { title: 'Dal Pozzolo et al. (2018). Credit Card Fraud Detection: A Realistic Modeling and a Novel Learning Strategy. IEEE TNNLS', url: 'https://ieeexplore.ieee.org/document/8038008' },
    { title: 'Chip Huyen (2022). Designing Machine Learning Systems, chapter 4: class imbalance', url: 'https://www.oreilly.com/library/view/designing-machine-learning/9781098107956/' },
  ],
} satisfies LessonMeta;
