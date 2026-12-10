import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'recsys-idf-why',
    type: 'choice',
    prompt: 'With binary genre weights, liking Orbit Nine and Deep Time puts Pixel Pets first. With IDF weights, Iron Harbor and Midnight Chase move above it. Why does IDF change the order?',
    options: [
      { text: 'IDF lowers the weight of sci-fi (in 4 films) and raises documentary (in 1), so the profile leans less on the common genre Pixel Pets shares', correct: true, explain: 'Pixel Pets matches through sci-fi, the most common genre. IDF says a common genre is weak evidence, so that match counts less, and action (shared with the two thrillers) counts relatively more.' },
      { text: 'IDF removes animation from the vocabulary', correct: false, explain: 'Animation gets the highest IDF here (one film). Nothing is removed; weights change.' },
      { text: 'IDF makes every vector the same length, so the number of genres no longer matters', correct: false, explain: 'That is what cosine similarity does, with either weighting. IDF changes the direction of the vectors by weighting genres differently.' },
    ],
  },
  {
    id: 'recsys-cosine-numeric',
    type: 'numeric',
    prompt: 'Binary genre vectors over (sci-fi, action, comedy): a profile [1, 1, 0] and a film [1, 0, 1]. What is their cosine similarity? (Two decimals.)',
    answer: 0.5,
    tolerance: 0.005,
    hint: 'dot / (|a|·|b|). Both lengths are √2.',
    explain: 'dot = 1·1 + 1·0 + 0·1 = 1; |a| = |b| = √2; cosine = 1 / 2 = 0.5. They share one of two genres each.',
  },
  {
    id: 'recsys-content-new-item',
    type: 'choice',
    prompt: 'A brand-new film is added today with genres sci-fi and thriller, and nobody has watched it yet. Which statement is true?',
    options: [
      { text: 'A content-based recommender can rank it for people immediately, because it only needs the film’s features', correct: true, explain: 'Content-based scoring compares the profile with item features, which exist from day one. This is its biggest advantage over collaborative filtering, which needs interactions.' },
      { text: 'No recommender can rank it until someone rates it', correct: false, explain: 'Methods that use item features can. Pure collaborative methods cannot, which is the item cold-start problem of lesson 12.' },
      { text: 'A content-based recommender will rank it last because it has no ratings', correct: false, explain: 'Content-based scores do not use other people’s ratings at all.' },
    ],
  },
  {
    id: 'recsys-content-quality',
    type: 'choice',
    prompt: 'Two sci-fi documentaries have identical genre vectors. One is excellent, one is dull. How does a genre-based content recommender rank them for a sci-fi fan?',
    options: [
      { text: 'Equally: features describe what a film is, not how good it is, so it cannot tell them apart', correct: true, explain: 'Quality and appeal show up in how people react, which content features do not capture. Combining content with behaviour (collaborative signals or a popularity term) fixes this.' },
      { text: 'The excellent one first, because cosine similarity rewards quality', correct: false, explain: 'Cosine only compares vectors; identical vectors get identical scores.' },
      { text: 'The dull one first, because it is more typical of the genre', correct: false, explain: 'Identical vectors, identical scores. Typicality is not modelled.' },
    ],
  },
  {
    id: 'recsys-overspecialization',
    type: 'choice',
    prompt: 'Ana liked only sci-fi films. Her content-based recommendations will never include Kitchen Wars (comedy only). What is this limitation called, and what is its root cause?',
    options: [
      { text: 'Overspecialization: the profile only has weight on genres she already showed, so a film with no shared feature scores 0', correct: true, explain: 'Cosine with a profile that is zero on comedy gives Kitchen Wars exactly 0. Content-based methods cannot learn that sci-fi fans often also enjoy some comedy; that pattern lives in other people’s behaviour.' },
      { text: 'Sparsity: there are not enough comedy films', correct: false, explain: 'Even with thousands of comedies the score would still be 0 for every one of them.' },
      { text: 'The long tail: Kitchen Wars is not popular', correct: false, explain: 'Content-based scores ignore popularity entirely.' },
    ],
  },
];

export const profileExercise: Exercise = {
  id: 'recsys-profile-exercise',
  prompt:
    'Write `recommend(vectors, feedback, n)`. `vectors` maps item → feature list (all the same length); `feedback` maps rated item → weight (+1 liked, −1 disliked). Build the profile as the weighted sum of rated vectors divided by the number of rated items, score every unrated item by cosine similarity (0 if either vector is all zeros), and return the n best item names, highest score first, ties broken alphabetically.',
  starter: `import math

def recommend(vectors, feedback, n):
    return []`,
  hints: [
    'profile[j] = sum(w * vectors[i][j] for i, w in feedback.items()) / len(feedback).',
    'sorted(candidates, key=lambda i: (-score[i], i))[:n].',
  ],
  solution: `import math

def recommend(vectors, feedback, n):
    dim = len(next(iter(vectors.values())))
    profile = [sum(w * vectors[i][j] for i, w in feedback.items()) / len(feedback) for j in range(dim)]
    def cos(a, b):
        na = math.sqrt(sum(x * x for x in a))
        nb = math.sqrt(sum(x * x for x in b))
        return 0.0 if na == 0 or nb == 0 else sum(x * y for x, y in zip(a, b)) / (na * nb)
    score = {i: cos(profile, v) for i, v in vectors.items() if i not in feedback}
    return sorted(score, key=lambda i: (-score[i], i))[:n]`,
  explanation:
    'The profile lives in the same space as the items, so one similarity function ranks everything. Disliked items push the profile away from their features, which lowers the scores of similar items.',
  tests: `V = {"a": [1, 0, 0], "b": [1, 1, 0], "c": [0, 1, 0], "d": [0, 0, 1], "e": [0, 0, 0]}
assert recommend(V, {"a": 1}, 2) == ["b", "c"], recommend(V, {"a": 1}, 2)
assert recommend(V, {"b": 1, "c": -1}, 1) == ["a"], "the dislike cancels the shared feature"
assert recommend(V, {"d": 1}, 4) == ["a", "b", "c", "e"], "all scores 0: alphabetical"`,
};
