import type { LessonMeta } from '@/lib/types';

export default {
  id: 'recsys/similarity/collaborative-filtering',
  title: 'Collaborative filtering with neighbours',
  level: 'beginner',
  minutes: 50,
  kind: 'lesson',
  objectives: [
    'Explain the idea of collaborative filtering and why it needs no item features',
    'Measure how similar two people (or two items) are over their co-rated items, and explain why mean-centering matters',
    'Predict a rating with user-based and item-based k-nearest neighbours, and trace one prediction by hand',
    'Explain the weaknesses of neighbourhood methods: tiny overlaps, sparsity, out-of-range predictions and cost',
  ],
  prerequisites: ['recsys/similarity/content-based'],
  concepts: ['collaborative-filtering', 'user-based-cf', 'item-based-cf', 'co-rated-items', 'mean-centering', 'pearson-correlation', 'k-nearest-neighbours'],
  references: [
    { title: 'Resnick et al. (1994): GroupLens: An Open Architecture for Collaborative Filtering of Netnews', url: 'https://doi.org/10.1145/192844.192905' },
    { title: 'Sarwar, Karypis, Konstan and Riedl (2001): Item-Based Collaborative Filtering Recommendation Algorithms', url: 'https://doi.org/10.1145/371920.372071' },
    { title: 'Linden, Smith and York (2003): Amazon.com Recommendations: Item-to-Item Collaborative Filtering', url: 'https://doi.org/10.1109/MIC.2003.1167344' },
    { title: 'Desrosiers and Karypis (2011): A Comprehensive Survey of Neighborhood-based Recommendation Methods', url: 'https://doi.org/10.1007/978-0-387-85820-3_4' },
  ],
} satisfies LessonMeta;
