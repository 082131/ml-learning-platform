import type { ExamDef } from '@/lib/exam/types';
import { tasks } from './handson';
import { questions } from './questions';

export const statsExam: ExamDef = {
  track: 'stats',
  title: 'Statistics and probability certification exam',
  summary:
    'Scenario questions at the level of the SOA Exam P (probability) and the inference half of AP Statistics, extended with the experimentation and Bayesian practice of this track: conditional probability and Bayes’ rule, distributions, sampling and the central limit theorem, intervals and tests, power and sample size, A/B testing and its traps, and Bayesian updating and decisions.',
  certifications: [
    {
      name: 'Exam P (Probability)',
      vendor: 'Society of Actuaries',
      url: 'https://www.soa.org/education/exam-req/edu-exam-p-detail/',
      format:
        'Three-hour multiple-choice exam on general probability (set functions, conditional probability, Bayes’ theorem, independence), univariate random variables and multivariate random variables.',
    },
    {
      name: 'AP Statistics',
      vendor: 'College Board',
      url: 'https://apstudents.collegeboard.org/courses/ap-statistics',
      format:
        'Multiple-choice and free-response exam covering exploring data, collecting data and experimental design, probability and random variables, sampling distributions, and inference for proportions and means.',
    },
  ],
  domains: [
    { id: 'prob', title: 'Probability and conditional probability', count: 16, maps: 'SOA Exam P: general probability · AP Statistics Unit 4' },
    { id: 'dist', title: 'Random variables and distributions', count: 14, maps: 'SOA Exam P: univariate random variables · AP Statistics Unit 4' },
    { id: 'sampling', title: 'Sampling and the central limit theorem', count: 12, maps: 'AP Statistics Units 3 and 5: collecting data, sampling distributions' },
    { id: 'inference', title: 'Confidence intervals and hypothesis tests', count: 18, maps: 'AP Statistics Units 6 and 7: inference for proportions and means' },
    { id: 'power', title: 'Errors, power and sample size', count: 12, maps: 'AP Statistics Units 6 and 7: errors and power' },
    { id: 'ab', title: 'A/B testing in practice', count: 16, maps: 'AP Statistics Unit 3: experimental design · track content: online experiments' },
    { id: 'bayes', title: 'Bayesian inference and decisions', count: 12, maps: 'SOA Exam P: Bayes’ theorem · track content: Beta posteriors, expected loss' },
  ],
  minutes: 150,
  passPercent: 75,
  questions,
  handsOn: { minutes: 120, passPercent: 70, tasks },
};
