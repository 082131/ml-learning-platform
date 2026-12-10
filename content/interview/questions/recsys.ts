import type { InterviewQuestion } from '@/lib/interview/types';

// Recommender systems: asked in ML engineer loops at feed, e-commerce, streaming and ads companies, usually as
// "explain how you would model this" questions, an evaluation or debugging scenario, and a recommendation system-design
// round. The answers follow the Recommender Systems track (T.17).
export const recsysQuestions: InterviewQuestion[] = [
  {
    id: 'recsys-implicit',
    role: 'recsys',
    kind: 'technical',
    level: 'core',
    topic: 'Implicit feedback',
    prompt: 'You only have click and purchase logs, no ratings. How do you train a recommender, given there are no negative examples?',
    answer: `The core issue is that an empty cell is ambiguous: the person may dislike the item, already own it, or simply never have seen it. So I would not treat every non-click as a 0 with full weight. In a catalog with 1% density, 99 of 100 targets would be zeros, mostly for items the user was never shown, and the model would learn that unseen means disliked.

There are two standard answers. Confidence-weighted matrix factorization (Hu, Koren and Volinsky) keeps every cell but weights interactions far more than absences, for example \`c = 1 + α · count\`, and is trained with ALS. BPR instead samples a non-interacted item for each positive and learns that the positive should outrank it, a pairwise loss that matches what a ranked list needs. Both work; BPR or sampled-softmax variants are the more common starting point for neural models.

I would also think hard about what counts as a positive. A click includes curiosity and regret, so I would test stronger signals such as long watch time, completion, add-to-cart or purchase. And I would evaluate with ranking metrics on a time-based split, against popularity and item-kNN baselines.`,
    covers: [
      'Empty cells mix dislike with never exposed (the one-class problem)',
      'Confidence weighting with ALS, or pairwise BPR with sampled negatives',
      'Negatives must not be the user’s own positives',
      'Choosing a strong positive signal (completion, purchase) over raw clicks',
      'Ranking metrics on a temporal split, against simple baselines',
    ],
    redFlags: ['Treating all unobserved items as negatives at full weight', 'Optimizing RMSE on 0/1 targets and calling it done', 'No baseline comparison'],
    followUps: ['How would you sample negatives on a catalog of 50 million items?', 'What changes if you have both clicks and purchases?'],
  },
  {
    id: 'recsys-content-vs-cf',
    role: 'recsys',
    kind: 'technical',
    level: 'core',
    topic: 'Content-based versus collaborative',
    prompt: 'Compare content-based filtering and collaborative filtering. When would you use each, and how do they combine?',
    answer: `Content-based filtering describes items by their features (genre, text, brand, price) and recommends items similar to what the user liked. It works for a brand-new item from the first minute, it is easy to explain, and it does not need other users. Its weakness is overspecialization: it can only recommend more of the kind of thing the user already has, and it is only as good as the features.

Collaborative filtering ignores the content and learns from co-behaviour: people who liked what you liked also liked this. It finds connections features would never suggest, such as sci-fi fans who love a particular cooking show, and usually wins on accuracy once there is enough data. Its weakness is cold start: an item or user with no interactions has nothing to work with, and popular items dominate.

In practice they are combined. A common way is a model whose item representation comes from both an id embedding and a feature-based part, so new items fall back on features and mature items lean on behaviour, as a two-tower model with feature towers does. Another is to blend scores, or to use content-based candidates only for items below some interaction count. A news site with hours-old articles leans on content; a film catalog with years of ratings leans on collaborative signals.`,
    covers: [
      'Content-based: works for new items, explainable, but overspecializes',
      'Collaborative: learns from co-behaviour, serendipitous, but needs history',
      'Cold start as the main reason to combine them',
      'Hybrid models: id plus feature embeddings, or blending by item age',
    ],
    redFlags: ['Saying one is strictly better', 'Not mentioning cold start', 'Confusing item features with user behaviour'],
    followUps: ['How would you weight the two parts for an item that is one day old?', 'How would you explain a collaborative recommendation to a user?'],
  },
  {
    id: 'recsys-mf',
    role: 'recsys',
    kind: 'technical',
    level: 'core',
    topic: 'Matrix factorization',
    prompt: 'Explain matrix factorization for recommendations: what it learns, how it is trained, and how you would stop it overfitting.',
    answer: `Matrix factorization represents every user and every item by a short vector of k numbers, and predicts a user's score for an item as the dot product, usually plus a global mean and user and item biases: \`r̂ = μ + b_u + b_i + p_u · q_i\`. The vectors are learned only from the known cells, and their products fill in the unknown ones. The dimensions are not named in advance; after training they often line up with something recognisable, like action versus romance, but that is discovered, not designed.

Training minimizes squared error on known ratings plus an L2 penalty on the vectors. With SGD, for each rating you compute the error and move the user vector toward the item vector and vice versa, scaled by the error. ALS instead fixes all item vectors and solves each user vector exactly as a small least-squares problem, then swaps, which parallelizes well and suits weighted implicit data.

Overfitting shows up as training error falling while validation error rises as k grows. The controls are the regularization strength λ, the number of factors, and early stopping on a validation set, ideally a time-based one. Because data per user is tiny, I would also check several seeds: on small data the test error can vary a lot between runs, so a single run is not evidence.`,
    covers: [
      'User and item vectors, prediction as a dot product plus biases',
      'Vectors learned only from known cells',
      'SGD update or ALS alternating solves',
      'L2 regularization, number of factors, early stopping on validation',
      'Several seeds because results vary on sparse data',
    ],
    redFlags: ['Saying factors are chosen by hand', 'Treating missing cells as zeros for explicit ratings', 'Tuning on the test set'],
    followUps: ['How is matrix factorization related to a two-tower model?', 'How would you add item features to it?'],
  },
  {
    id: 'recsys-metrics',
    role: 'recsys',
    kind: 'technical',
    level: 'core',
    topic: 'Ranking metrics',
    prompt: 'Which offline metrics would you use to evaluate a top-10 recommendation list, and how do they differ?',
    answer: `Because users see a short ordered list, I would use ranking metrics at a cut-off that matches the product, not RMSE. For each test user, hide items they went on to engage with, rank everything they have not already interacted with, and keep the top k.

Recall@k asks whether the user's items made the list; with one hidden item per user it equals hit rate. Precision@k asks how much of the list was useful. Both ignore order. MRR looks at the position of the first relevant item, which suits one-click products like autoplay. NDCG@k uses graded relevance, gains like \`2^grade − 1\` discounted by \`log2(position + 1)\`, and divides by the best possible ordering of that user's relevant items, so it rewards putting the best items highest. A worked case: one relevant item at position 3 gives NDCG of 0.5.

These metrics can disagree. A model that gets something into everyone's list but low down wins on recall; one that nails position 1 for most users and misses others wins on NDCG and MRR. So I pick the metric from the product, average per user, report a standard error, and add beyond-accuracy checks such as catalog coverage and diversity, because a model can win on accuracy by showing everyone the same popular items.`,
    covers: [
      'Ranking metrics at a product-matched cut-off',
      'Recall/hit versus precision; both ignore order',
      'MRR for first-hit products; NDCG with gains, discounts and the ideal list',
      'Metrics can disagree; choose by product',
      'Per-user averaging, noise, coverage and diversity',
    ],
    redFlags: ['Using RMSE or accuracy for a ranked list', 'Building the NDCG ideal from retrieved items only', 'Leaving already-seen items in the ranking'],
    followUps: ['Why are sampled metrics with 100 negatives misleading?', 'How would you evaluate the retrieval stage separately?'],
  },
  {
    id: 'recsys-offline-online-gap',
    role: 'recsys',
    kind: 'technical',
    level: 'senior',
    topic: 'Offline versus online',
    prompt: 'Your new recommender improved offline NDCG by 5%, but the A/B test shows no change in engagement. What could explain it, and what would you check?',
    answer: `I would suspect the offline evaluation before the model. First, the split: a random split of interactions lets the model train on interactions from after its test cases, so trends and new hits leak backwards. On a simulated store I have seen popularity score 0.55 recall with a random split and 0.27 with a temporal one. Second, the candidate set: if the offline metric ranks the hidden item against 100 sampled negatives, it inflates scores and can reverse model orderings; production ranks the full catalog. Third, leakage through features computed with future data or recorded after the event.

Then the logging bias. Offline logs only contain reactions to what the old system showed, so the offline test rewards models that agree with the old system, and cannot reward one that surfaces items nobody was shown. A model can also win offline by leaning on popular items, which logged test sets over-represent; I would compare coverage and novelty.

On the online side I would check that the test had the power to detect the expected effect, that the metric matched what the model optimizes, that there was no novelty effect, and segment results for new versus heavy users. If offline and online disagree repeatedly, I would recalibrate the offline protocol against past A/B results, use interleaving for faster, more sensitive online comparisons, and log propensities so off-policy estimates become possible.`,
    covers: [
      'Leaky random splits versus temporal splits',
      'Sampled versus full-catalog ranking',
      'Logging bias: offline only rewards what the old system showed',
      'Popularity-leaning wins visible in coverage and novelty',
      'Test power, metric mismatch, segments; interleaving and logging propensities',
    ],
    redFlags: ['Assuming the A/B test is wrong', 'Not questioning the offline protocol', 'Suggesting to ship anyway because offline improved'],
    followUps: ['How does interleaving work, and why is it more sensitive?', 'How would you estimate a new policy offline from old logs?'],
  },
  {
    id: 'recsys-two-tower',
    role: 'recsys',
    kind: 'technical',
    level: 'senior',
    topic: 'Two-tower retrieval',
    prompt: 'How does a two-tower retrieval model work, how is it trained, and what goes wrong with in-batch negatives?',
    answer: `A two-tower model has a user tower that turns the user and context into a vector and an item tower that turns item features into a vector of the same size; the score is their dot product. Because the item vector does not depend on the user, all item vectors are computed offline and put into an approximate nearest-neighbour index. A request needs one user-tower pass and one index search, which is what makes retrieval over millions of items possible in milliseconds. The cost is that user and item features never interact before the dot product, which is why a ranking model follows.

Training ideally maximizes a softmax over the whole catalog for each logged pair. That is too expensive, so the standard trick is in-batch negatives: in a batch of B pairs, every other row's item is a negative for each row, giving B − 1 negatives for free.

The problem is that batch items are drawn by popularity, so popular items appear as negatives far more often and get pushed down. The logQ correction subtracts \`log q_j\` (the item's sampling probability) from each logit during training, not at serving. In a small experiment, the uncorrected model gave the 6 most popular items 2% of recommendation slots against 15% of real next items, and recall rose from 0.38 to 0.44 with the correction. I would also mask accidental hits, where the same item is a positive in two rows, and often mix in uniformly sampled negatives.`,
    covers: [
      'User and item towers meeting only at a dot product',
      'Precomputed item vectors and an ANN index',
      'In-batch negatives as an approximation of the full softmax',
      'Popularity bias of in-batch negatives and the logQ correction (training only)',
      'Accidental hits and mixed negative sampling',
    ],
    redFlags: ['Running a joint user-item network over the whole catalog per request', 'Applying logQ at serving time', 'Not knowing why popular items are pushed down'],
    followUps: ['How would you evaluate the retrieval stage on its own?', 'How do you choose the ANN index settings?'],
  },
  {
    id: 'recsys-position-bias',
    role: 'recsys',
    kind: 'technical',
    level: 'senior',
    topic: 'Ranking and position bias',
    prompt: 'You are training a CTR ranking model on impression logs. How do you handle the fact that items shown higher get more clicks?',
    answer: `That is position bias: top slots are examined more, so they are clicked more regardless of quality. If I ignore it, the model learns that whatever the old ranker put on top is good and puts it on top again, a feedback loop.

The simplest effective fix is to add position as a feature during training, so its weights absorb the extra clicks that come from a high slot and the other weights describe interest. At serving time, position is set to one fixed value, usually 1, for every candidate, so candidates are compared as if shown in the same place. In a simulated example, this raised AUC from 0.665 to 0.718 and made slot-1 predictions match observed slot-1 rates. A variant is a separate shallow position tower whose output is added to the logit in training and dropped in serving.

A more principled approach is inverse propensity weighting: estimate how likely each slot is to be examined, for example from randomization experiments that swap adjacent results, and weight each click by one over that probability. That is unbiased but higher variance, so weights are often clipped.

I would check the result with calibration by position, not just AUC, because the ranking stage's probabilities are often combined with other predictions or used in auctions.`,
    covers: [
      'Clicks depend on slot, not only interest',
      'Feedback loop if ignored',
      'Position as a training feature, fixed at serving',
      'Inverse propensity weighting with examination estimates',
      'Checking calibration, not only AUC',
    ],
    redFlags: ['Dropping position entirely without correction', 'Using the real future position at serving time', 'Judging only by AUC'],
    followUps: ['How would you estimate examination probabilities?', 'What else besides position biases impression logs?'],
  },
  {
    id: 'recsys-cold-start',
    role: 'recsys',
    kind: 'technical',
    level: 'core',
    topic: 'Cold start',
    prompt: 'How would you recommend new items that have no interactions yet, without wasting too many impressions on bad ones?',
    answer: `I would combine a starting guess from features with deliberate exploration. The guess comes from content: a feature-based item tower, a content-based similarity to items the user liked, or the typical performance of similar items. That gives the new item a sensible prior instead of nothing.

Then exploration, because a greedy ranker that only shows the current best estimates never shows an item whose estimate is low, so the estimate never changes. I would use Thompson sampling: keep a Beta distribution over each item's click rate, starting from the prior (pseudo-clicks and pseudo-skips), draw one plausible rate per item each time and show the highest draw. Uncertain items sometimes draw high and get tried; as views accumulate the distribution narrows and exploration fades on its own. In a simulation with a new item better than all existing ones, greedy had about three times the regret of Thompson sampling, and with a pessimistic prior greedy never showed the item at all.

The prior's strength matters: a wrong prior worth many views takes many real views to overcome. I would fit it from data, using how much existing items in the same group vary (empirical Bayes). In production this usually runs as a small share of slots reserved for exploration, with monitoring of how new items fare.`,
    covers: [
      'Feature-based or similar-item prior',
      'Greedy never revisits a low guess',
      'Thompson sampling with Beta posteriors',
      'Prior strength fitted from data (empirical Bayes)',
      'Reserved exploration slots and monitoring',
    ],
    redFlags: ['Ranking new items by raw click rate after a few views', 'No exploration at all', 'Random exploration with no plan to reduce it'],
    followUps: ['How would you handle a new user instead?', 'How would you extend this to a contextual bandit?'],
  },
  {
    id: 'recsys-feedback-loop',
    role: 'recsys',
    kind: 'technical',
    level: 'senior',
    topic: 'Feedback loops and diversity',
    prompt: 'What is a feedback loop in a recommender, how would you detect it, and what would you do about it?',
    answer: `A recommender trains on clicks its own recommendations produced. What it showed yesterday shapes what it learns today, which shapes what it shows tomorrow. Items that look weak early are not shown, so they never collect the evidence that would correct their estimate, and exposure concentrates on early winners. The logs then confirm the narrow choice, because people can only click what they are shown.

To detect it I would track exposure concentration over time, for example the Gini coefficient of impressions, catalog coverage, the share of impressions going to new items, and how diverse each user's lists are. In a simulation without exploration, which of the truly best items ended up locked out depended on early luck, a clear sign of the loop.

Three tools push back. Exploration: a small share of slots for items the system is unsure about, chosen by Thompson sampling, gives buried items a chance and keeps the logs informative. Diversity re-ranking: MMR picks each next item by relevance minus its similarity to items already chosen, removing near-duplicates at little cost in relevance. And off-policy correction: logging the probability each item had of being shown lets me reweight logs with inverse propensity scoring, both to evaluate new policies and to train with less bias. I would validate any of these online with guardrails, since short-term clicks can fall while long-term retention improves.`,
    covers: [
      'Training on self-generated data concentrates exposure',
      'Metrics: Gini of exposure, coverage, new-item share, list diversity',
      'Exploration with a budget',
      'MMR diversity re-ranking',
      'Logging propensities and IPS for evaluation and training',
    ],
    redFlags: ['Saying more data fixes it automatically', 'Diversifying with random items', 'Not logging propensities'],
    followUps: ['How does IPS work, and what are its limits?', 'How would you choose the exploration budget?'],
  },
  {
    id: 'recsys-design-feed',
    role: 'recsys',
    kind: 'system-design',
    level: 'senior',
    topic: 'System design',
    prompt: 'Design the recommendation system for the home page of a video streaming app with 50 million users and 2 million videos.',
    answer: `I would start by framing the goal: long-term satisfaction, measured online by watch time per user and return visits, with guardrails such as hides, short abandons and unsubscribes. Offline, the proxy is ranking quality on a temporal split for "videos watched to at least half".

The design is a funnel. Retrieval pulls about a thousand candidates from 2 million in a few milliseconds, from several sources merged together: a two-tower model over user history and video features, trained with in-batch negatives and the logQ correction and served from an ANN index; item-to-item neighbours of recently watched videos; trending and fresh content; and continue-watching. Ranking scores those candidates with a deeper model over user, video and context features with crosses, predicting several outcomes (click, watch more than half, like) that are combined into one score, trained with position as a feature to remove slot bias. Re-ranking then applies business rules, removes near-duplicates and balances genres with MMR, and reserves a few slots for exploring new videos with Thompson sampling.

Data: impression logs with slot and propensity, watch events, and features from a feature store so that training and serving compute them the same way. New users get context-filtered popular videos, an onboarding question and a session model that adapts after a few plays. Models retrain daily, retrieval embeddings perhaps more often for fresh items.

Evaluation: offline recall@1000 for retrieval and NDCG@k for ranking, plus coverage and novelty; online, interleaving to compare rankers quickly and A/B tests for launch decisions. I would monitor exposure concentration and new-video performance to catch feedback loops, and latency budgets per stage.`,
    covers: [
      'Goal and online metric with guardrails; offline proxy on a temporal split',
      'Multi-source retrieval: two-tower with ANN, item-to-item, fresh, trending',
      'Multi-objective ranking with crosses and position handling',
      'Re-ranking for diversity, rules and exploration',
      'Logging, feature store, cold start, retraining cadence',
      'Offline metrics per stage, interleaving and A/B tests, loop monitoring',
    ],
    redFlags: ['One model scoring every video per request', 'Optimizing clicks alone', 'No plan for cold start or feedback loops'],
    followUps: ['How would you split the latency budget across stages?', 'How would you combine the multiple predicted outcomes into one score?'],
  },
];
