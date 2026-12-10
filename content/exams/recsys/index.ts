import type { ExamDef } from '@/lib/exam/types';
import { tasks } from './handson';
import { questions } from './questions';

export const recsysExam: ExamDef = {
  track: 'recsys',
  title: 'Recommender Systems certification exam',
  summary:
    'Scenario and calculation questions at the level of the University of Minnesota Recommender Systems Specialization and Google’s Recommendation Systems course, extended with this track’s evaluation and production practice: feedback data and baselines, content-based and collaborative filtering, matrix factorization and BPR, ranking metrics and honest splits, two-tower retrieval, CTR ranking, sequence models, cold start with bandits, feedback loops, diversity and off-policy evaluation.',
  certifications: [
    {
      name: 'Recommender Systems Specialization',
      vendor: 'University of Minnesota (Coursera)',
      url: 'https://www.coursera.org/specializations/recommender-systems',
      format:
        'Five courses: non-personalized and content-based recommenders, nearest-neighbour collaborative filtering, evaluation and metrics, matrix factorization and advanced techniques, and a capstone. Graded quizzes and assignments, with a certificate on completion.',
    },
    {
      name: 'Recommendation Systems course (Machine Learning Education)',
      vendor: 'Google for Developers',
      url: 'https://developers.google.com/machine-learning/recommendation',
      format:
        'Free self-study course: candidate generation, content-based and collaborative filtering, matrix factorization, softmax (deep) retrieval models, scoring and re-ranking, with programming exercises on MovieLens. No certificate; this exam adds graded questions at the same level.',
    },
  ],
  domains: [
    { id: 'foundations', title: 'Feedback data and baselines', count: 12, maps: 'Minnesota course 1: non-personalized recommenders, damped means · Google: overview and terminology' },
    { id: 'similarity', title: 'Content-based and collaborative filtering', count: 14, maps: 'Minnesota courses 1 and 2: content-based filtering, user-user and item-item CF · Google: content-based and collaborative filtering' },
    { id: 'factorization', title: 'Matrix factorization and implicit feedback', count: 16, maps: 'Minnesota course 4: matrix factorization, implicit data · Google: matrix factorization, WALS' },
    { id: 'evaluation', title: 'Ranking metrics and evaluation', count: 18, maps: 'Minnesota course 3: evaluation and metrics · Track content: splits, sampled metrics, A/B tests and interleaving' },
    { id: 'deep', title: 'Retrieval, ranking and sequence models', count: 18, maps: 'Google: candidate generation, softmax retrieval, scoring and re-ranking · Track content: logQ correction, CTR models, sequence models' },
    { id: 'production', title: 'Cold start, bandits and feedback loops', count: 14, maps: 'Track content: Thompson sampling, empirical Bayes priors, feedback loops, MMR, inverse propensity scoring' },
    { id: 'practice', title: 'Building and judging recommenders', count: 8, maps: 'Minnesota capstone · Track capstone: honest comparison, leakage, group recommendation' },
  ],
  minutes: 150,
  passPercent: 75,
  questions,
  handsOn: { minutes: 120, passPercent: 70, tasks },
};
