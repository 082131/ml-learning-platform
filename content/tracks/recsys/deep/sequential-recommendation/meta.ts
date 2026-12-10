import type { LessonMeta } from '@/lib/types';

export default {
  id: 'recsys/deep/sequential-recommendation',
  title: 'Sequential recommendation: what comes next',
  level: 'advanced',
  minutes: 50,
  kind: 'lesson',
  objectives: [
    'Explain why the order of recent actions carries information that a set of past interactions does not',
    'Build and compare popularity, a Markov chain and a whole-session model for next-item prediction',
    'Describe how RNN (GRU4Rec) and self-attention (SASRec, BERT4Rec) models read a history, including the causal mask',
    'Evaluate next-item models fairly, and know why simple session baselines are hard to beat',
  ],
  prerequisites: ['recsys/deep/ranking-models'],
  concepts: ['sequential-recommendation', 'session-based-recommendation', 'markov-chain-recommender', 'markov-property', 'session-knn', 'recurrent-neural-network', 'attention', 'sasrec', 'causal-mask', 'positional-encoding'],
  references: [
    { title: 'Rendle, Freudenthaler and Schmidt-Thieme (2010): Factorizing personalized Markov chains for next-basket recommendation', url: 'https://doi.org/10.1145/1772690.1772773' },
    { title: 'Hidasi et al. (2016): Session-based Recommendations with Recurrent Neural Networks (GRU4Rec)', url: 'https://arxiv.org/abs/1511.06939' },
    { title: 'Kang and McAuley (2018): Self-Attentive Sequential Recommendation (SASRec)', url: 'https://arxiv.org/abs/1808.09781' },
    { title: 'Sun et al. (2019): BERT4Rec: Sequential Recommendation with Bidirectional Encoder Representations from Transformer', url: 'https://arxiv.org/abs/1904.06690' },
    { title: 'Ludewig and Jannach (2018): Evaluation of session-based recommendation algorithms', url: 'https://arxiv.org/abs/1803.09587' },
  ],
} satisfies LessonMeta;
