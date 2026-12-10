import type { InterviewQuestion } from '@/lib/interview/types';

// ML system design: the open-ended design round in ML engineer, applied scientist and ML platform loops ("design the
// fraud detection for...", "design a feed for..."), plus the follow-ups interviewers use to probe metrics, labels,
// serving, launch and monitoring.
export const sysdesignQuestions: InterviewQuestion[] = [
  {
    id: 'sysdesign-fraud',
    role: 'sysdesign',
    kind: 'system-design',
    level: 'senior',
    topic: 'Design card fraud detection',
    prompt: 'Design a fraud detection system for card payments on an online store.',
    answer: `I would start by clarifying the requirements, because they decide the skeleton. Each purchase must be scored during authorization, so online, within about 100 ms, at a few thousand requests a second at peak. Fraud is around 1% of purchases. A missed fraud costs the amount plus a chargeback fee, say $150; blocking a genuine customer costs perhaps $10. There is an analyst team that can review a fixed number of cases a day, and labels arrive mostly as chargebacks, weeks later.

That shapes the metrics. Accuracy is useless at 1%, because approving everything is 99% accurate. I would price the errors and choose thresholds by daily cost, reporting recall and precision at the operating point. With calibrated probabilities the break-even is 10 ÷ 160, about 6%: it is worth blocking a purchase that is 94% likely to be genuine. Raw scores are not probabilities, so I would set thresholds on the measured fraud rate of each score range.

For data, I would train only on purchases older than a maturity window, perhaps 60 days, so their chargebacks have arrived, and add faster labels from analyst verdicts and customer reports. Blocked purchases never get labels, so I would approve a tiny random sample of would-be blocks with low limits to keep an unbiased view.

Features are mostly behaviour over time: velocity counters (purchases by this card in the last hour) computed by a stream job into an online feature store, amounts relative to the card's normal, device and merchant reputation. The model is gradient-boosted trees, a few milliseconds, behind a layer of rules that analysts can change within hours.

The score feeds three doors: block above a high threshold, send the middle band to review, approve the rest, with both thresholds chosen together under review capacity, because overflow silently becomes approval. If the model or feature store is down, rules only, with limits on large amounts.

I would launch in shadow, then canary, monitor block rate, queue length and score drift in hours, recall on matured labels in weeks, and retrain weekly. Fraudsters adapt, so rules and fresh features cover the gap between retrains.`,
    covers: [
      'Clarifies latency, scale, error costs, review capacity and label delay first',
      'Rejects accuracy; prices errors and computes a break-even threshold',
      'Maturity window for chargebacks plus fast partial labels; the blocked-purchase feedback loop',
      'Streaming velocity features, rules beside a gradient-boosted model, a fallback',
      'Approve / review / block thresholds chosen under analyst capacity',
      'Shadow and canary launch, layered monitoring, adversarial drift',
    ],
    redFlags: [
      'Reporting accuracy or using a 0.5 threshold by default',
      'Training on the most recent purchases without a label window',
      'Jumping to a deep sequence model before requirements and labels',
      'No plan for when the model is unavailable',
    ],
    followUps: [
      'Your review team halves. What changes in the thresholds?',
      'A new card-testing attack starts tonight. What responds first?',
      'How would you evaluate a new model when labels take 60 days?',
    ],
  },
  {
    id: 'sysdesign-feed',
    role: 'sysdesign',
    kind: 'system-design',
    level: 'senior',
    topic: 'Design a video feed',
    prompt: 'Design the recommendation system for a short-video feed with 50 million daily users.',
    answer: `First the requirements. 50 million daily users loading the feed about 20 times is a billion requests a day, roughly 10,000 a second on average and 30,000 at peak. Answers are needed within about 200 ms, from a catalog of perhaps 10 million videos with thousands uploaded every hour. Labels (clicks, watch time, likes, hides) arrive within seconds. If the ranker is down, a cached popular-in-region list is the fallback.

The goal is people who enjoy the app and come back, so the north star is something like 7-day return rate. Clicks alone are a proxy that rewards clickbait, so I would rank by a combined score: probability of a click times probability of a real watch given a click, minus a weighted probability of a hide. The weight is tuned with A/B tests, with hides, reports and long-term retention as guardrails.

Ten million items is too many to score per request, so I would use a funnel. Retrieval merges several sources into about a thousand candidates: a two-tower model with an approximate nearest-neighbour index, videos from followed creators, and a fresh-videos source for items with no interactions yet. A multi-task neural ranker with heads for click, long watch, like and hide scores those thousand in about 60 ms. A re-ranking step shapes the page: limits on repeats from one creator, a topic mix, and a few exploration slots.

The training data is the impression log: every shown video with its position, model version and an exploration flag. Logging position lets me correct position bias. The bigger risk is the feedback loop: the system only learns about what it shows, so a great new video can stay invisible forever. A small exploration budget fixes this cheaply: moving 2% of impressions to uncertain items costs a few clicks a day and can find items worth hundreds a day. A bandit can concentrate exploration where uncertainty is highest.

I would retrain daily or continuously, test rankers with interleaving and A/B tests, and monitor the share of impressions going to new items, creator diversity and long-term retention alongside clicks.`,
    covers: [
      'Scale and latency estimate, fallback list',
      'Objective that combines click, watch and hide, with long-term guardrails',
      'Multi-source retrieval, multi-task ranking, page-level re-ranking',
      'Impression logging with position; position bias',
      'Feedback loop and an exploration budget; item cold start',
    ],
    redFlags: [
      'Ranking by click probability alone',
      'Scoring the whole catalog with one heavy model',
      'No path for new items',
      'Training on clicked items only, without impressions or position',
    ],
    followUps: [
      'How would you size the exploration share?',
      'How do you handle a brand-new user with no history?',
      'Clicks went up 5% but 7-day retention fell. What do you do?',
    ],
  },
  {
    id: 'sysdesign-search',
    role: 'sysdesign',
    kind: 'system-design',
    level: 'senior',
    topic: 'Design product search ranking',
    prompt: 'Design the ranking for product search on a large online store, and explain how you would measure it.',
    answer: `I would clarify scale and goal first: tens of millions of products, a few thousand queries a second at peak, results within about 300 ms, and a goal of users finding and buying what they searched for. Useful signals are purchases after a search, reformulated queries and searches abandoned without a click. The fallback is keyword order.

The pipeline starts with query understanding: spelling correction, language, and intent, because a product code needs exact matching while "how to choose running shoes" wants articles. Retrieval is hybrid: a BM25 keyword index for exact words, codes and rare names, and an embedding index for meaning, since "low arches" shares no words with "flat feet". Their candidates are merged, about a thousand. A learning-to-rank model, typically gradient-boosted trees with a LambdaMART loss, orders them using features such as the BM25 score, embedding similarity, title match, product quality, freshness and position-debiased click-through for this query. If budget allows, a cross-encoder re-scores the top twenty.

To measure an ordering I would use NDCG@k with graded human judgments. Each result's grade becomes a gain of 2 to the grade minus 1, discounted by log2 of its position plus one, summed over the top k, and divided by the same sum for the ideal order so that queries can be averaged. I would set k to what users see, for example three on mobile. Reciprocal rank fits navigational queries with one right answer; precision@k ignores order and grades.

Two traps matter. If the ideal order is built only from retrieved candidates, documents retrieval missed do not lower the score, so I would report retrieval recall separately. And clicks as labels carry position bias, so I would correct them with propensities estimated from occasional result swaps.

Offline NDCG picks candidates; interleaving compares rankers online with little traffic; an A/B test on purchases confirms. I would monitor zero-click rate, reformulation rate and a hand-checked list of head queries after each launch.`,
    covers: [
      'Query understanding before retrieval',
      'Hybrid keyword and embedding retrieval; learning to rank on top',
      'NDCG explained: gain, position discount, normalization; choosing k',
      'Retrieval recall versus ranking quality; the ideal-order trap',
      'Human grades and debiased clicks; interleaving then A/B',
    ],
    redFlags: [
      'Only embeddings, losing exact matches',
      'Measuring with precision or click-through alone',
      'Training on raw clicks without position correction',
    ],
    followUps: [
      'Compute NDCG@3 for grades [1, 3, 0].',
      'How would you get relevance labels for a new language market?',
      'Offline NDCG rose but purchases did not. Why might that be?',
    ],
  },
  {
    id: 'sysdesign-estimate',
    role: 'sysdesign',
    kind: 'technical',
    level: 'core',
    topic: 'Back-of-envelope capacity',
    prompt: 'Estimate how many model replicas you need for 10 million daily users making 20 requests each, if one request takes 20 ms.',
    answer: `I would work from traffic to machines. 10 million users times 20 requests is 200 million requests a day. A day is 86,400 seconds; rounding to 100,000 makes the arithmetic easy, about 2,000 a second on average, 2,315 exactly.

Traffic is not flat, so I size for the peak. A peak factor of 2 to 3 is common for consumer apps; with 3, the peak is about 6,900 requests a second.

Next, what one replica can do. Little's law says throughput equals requests in flight divided by time per request. If a replica handles 4 requests at once at 20 ms each, it serves 4 ÷ 0.02 = 200 a second. If it handles one at a time, only 50.

Then headroom. Running at 100% at the estimated peak means any burst or a failed replica causes queueing and timeouts, so I plan for about 60% utilization: 6,944 ÷ (200 × 0.6) ≈ 58 replicas, plus one or two spare.

I would also note the levers: a model twice as slow doubles the replicas; doubling concurrency through batching halves them. And I would estimate storage for logs while I am at it: at 2 KB per request, 200 million requests is 400 GB a day, 36 TB over 90 days. The point of the estimate is that these numbers drive decisions such as caching, batching or a cheaper model, so I state assumptions clearly and keep it to one or two significant figures.`,
    covers: ['Requests per day to average QPS with the 100,000-second shortcut', 'Peak factor', 'Little’s law for per-replica throughput', 'Target utilization for headroom', 'Which levers change the answer'],
    redFlags: ['Sizing for the average', 'Running replicas at 100% at peak', 'Precise arithmetic with no stated assumptions'],
    followUps: ['The model moves to a GPU that batches 32 requests in 30 ms. How many replicas now?', 'How would you size the feature store reads?'],
  },
  {
    id: 'sysdesign-label-delay',
    role: 'sysdesign',
    kind: 'technical',
    level: 'core',
    topic: 'Label delay',
    prompt: 'Your labels arrive weeks after the prediction. How does that affect how you build the training set and evaluate the model?',
    answer: `Delayed labels mean that recent examples look negative only because their outcome has not been reported yet. In fraud, a purchase from yesterday has almost no chance of having its chargeback in already. If I train on the last 30 days, a large share of the fraud is labeled genuine, and the model learns that the newest fraud patterns are safe, which is the worst possible lesson.

The standard fix is a label maturity window: only train on examples old enough that their labels are nearly complete. I would measure the delay distribution from history and pick the window from it. In the track's example, waiting 30 days gave about 88% completeness and 60 days about 97%, after which the curve flattens. Adding more old data without a window does not help, because the immature recent month is still in the set.

The cost is staleness: with a 60-day window, the newest training example is two months old, and retraining more often cannot remove that floor. So I would add faster partial labels: analyst verdicts within hours, customer reports within days, cards closed by the issuer. They can be used as extra training signal or as early monitoring.

Evaluation follows the same rule. Offline, I evaluate on a time-based holdout whose labels have matured. Online, I monitor label-free signals (input drift, score distribution, block rate) in hours, proxy labels in days, and true quality on matured labels later. And I watch for the feedback loop: blocked purchases never get labels, so I keep a small random sample of unblocked would-be blocks.`,
    covers: ['Immature examples are mislabeled as negative', 'Label maturity window chosen from the delay distribution', 'Staleness floor; faster partial labels', 'Time-based holdout on matured labels; label-free monitors'],
    redFlags: ['Treating unlabeled recent examples as negatives', 'Retraining more often to fix the delay', 'Random train/test splits across time'],
    followUps: ['How do you choose between a 30-day and a 60-day window?', 'What is a good fast proxy label for loan default?'],
  },
  {
    id: 'sysdesign-batch-online',
    role: 'sysdesign',
    kind: 'technical',
    level: 'core',
    topic: 'Batch versus online predictions',
    prompt: 'When would you precompute predictions in batch, and when would you compute them online at request time?',
    answer: `I decide from three questions. When is the answer needed relative to when its inputs exist? How many of the precomputed answers will be used? And how fresh must they be?

Batch works when inputs are known ahead and the answer can wait: a nightly churn-risk list, a weekly email, homepage recommendations for returning users. Precomputed answers are cheap to serve, a key-value lookup in a few milliseconds, and the model can be as heavy as the batch window allows. The costs are staleness, since what the user did a minute ago is invisible until the next run, waste, because everyone is scored including people who never show up, and no answer for new users.

Online is needed when the input exists only at request time or must be fresh: fraud scoring of this purchase, search for this query, delivery-time estimates for this basket. It scores only what is requested and uses the latest context, but each request pays model latency and needs serving capacity sized for peak.

The waste argument can flip the decision. In the track's example, nightly batch for 10 million users cost $20 a day while online scoring cost $100, but if only 3% of users visit daily, online drops below batch. Running batch more often to get fresher lists multiplies its cost.

Often the answer is hybrid: batch candidates for known users, online re-ranking with fresh context, and online scoring for new users. In an interview I would state which requirement forces the choice rather than defaulting to one.`,
    covers: ['Deadline versus when inputs exist', 'Batch: cheap lookups, staleness, waste, no new users', 'Online: request-time inputs, latency and capacity', 'Cost crossover with low daily active share', 'Hybrid designs'],
    redFlags: ['Choosing online by default without cost reasoning', 'Ignoring new users in a batch design', 'Running batch hourly to fake freshness'],
    followUps: ['Your batch job takes 14 hours. What are your options?', 'How would you add real-time context to batch recommendations?'],
  },
  {
    id: 'sysdesign-offline-online',
    role: 'sysdesign',
    kind: 'technical',
    level: 'senior',
    topic: 'Offline gains that do not show online',
    prompt: 'Your new ranking model improves offline NDCG by 3%, but the A/B test shows no change in purchases. How do you investigate?',
    answer: `First I would check the test itself. Was it powered to detect the effect we expected? A 3% offline gain might translate into a 0.2% purchase change, which needs far more traffic than a week provides. I would check sample ratio mismatch, that both arms really served the intended models, and that latency did not rise, because a slower page can cancel a better ranking.

Then the offline metric. NDCG on human grades measures topical relevance; purchases also depend on price, stock and delivery time. If the gain comes from queries that are rare, or from positions below the first screen, users barely see it. I would slice the offline gain by query frequency and by position, and compute NDCG at the cutoff users actually see.

Next, data differences. Offline evaluation may use a different candidate set than production retrieval, stale features, or a period that no longer matches live traffic. If the offline ideal order was built only from retrieved candidates, retrieval misses were invisible. Training-serving skew in a feature can make a model look good offline and behave differently live.

Finally, the online metric itself. Purchases may be the right north star but too noisy for a short test; interleaving can detect ranking differences with much less traffic, and add-to-cart or successful-search rate may move first as leading indicators.

The outcome is either a corrected test, a better offline metric that predicts online results, or a conclusion that the gain is real but small. I would record which, so the next model is judged better.`,
    covers: ['Power, sample ratio mismatch, latency guardrail', 'Offline metric validity: what it measures, cutoff, slices', 'Data differences: candidates, features, time, skew', 'Interleaving and leading indicators', 'Closing the loop on the offline metric'],
    redFlags: ['Concluding the model is bad without checking power', 'Running the test longer until it is significant', 'Ignoring latency'],
    followUps: ['How would you build an offline metric that predicts purchases better?', 'How does interleaving work, and what are its limits?'],
  },
  {
    id: 'sysdesign-rollout',
    role: 'sysdesign',
    kind: 'technical',
    level: 'core',
    topic: 'Launching a new model safely',
    prompt: 'Walk me through how you would launch a new model that replaces one in production.',
    answer: `Before any traffic, an offline gate: the new model must beat the current one on a time-based holdout, not only on average but on important slices such as new users, small countries or high-value customers, and meet latency and memory limits.

Then shadow mode. The new model receives a copy of live traffic and its answers are logged but not used. This catches crashes, timeouts, missing features and training-serving skew with zero user impact, and lets me compare its decisions with the old model's.

Then a canary: a small share, say 1%, of real users get the new model. I watch guardrails such as error rate, latency, complaints or opt-outs, and stop automatically if they cross thresholds. The value of the canary depends on how fast the metrics arrive. In the track's example, a quality bug that took six hours to show produced 302,500 bad answers in a big-bang launch and 5,500 at a 1% canary.

If the canary is clean, an A/B test at a larger share measures the main metric with enough power, with guardrails beside it. Then a ramp to 100%, keeping a small long-term holdback to measure effects such as retention that a two-week test cannot see.

Throughout, rollback must be one step: the old model stays deployed and routing can switch back immediately. The cost of all this is time: a good model may take one or two days to reach everyone. That is the price of limiting the damage of a bad one.`,
    covers: ['Offline gate on a time-based holdout and slices', 'Shadow traffic for crashes and skew', 'Canary with automatic guardrail stops', 'A/B test, ramp and long-term holdback', 'Instant rollback'],
    redFlags: ['Launching to everyone after offline evaluation', 'No guardrail metrics', 'No rollback plan'],
    followUps: ['What can shadow mode not tell you?', 'Your metrics take a day to arrive. How does that change the plan?'],
  },
  {
    id: 'sysdesign-monitoring',
    role: 'sysdesign',
    kind: 'technical',
    level: 'senior',
    topic: 'Monitoring and retraining',
    prompt: 'How would you monitor a model in production, and how often would you retrain it?',
    answer: `A model usually fails quietly: it keeps answering quickly while its answers get worse. So I monitor in layers, from fast to slow.

Service health in minutes: error rate, latency percentiles, and how often the fallback answered. Inputs in hours: missing values, ranges and distribution shift per important feature, for example with the population stability index, where above about 0.2 is a significant shift, plus feature freshness. Outputs in hours: score distribution and decision rates, such as the share of purchases blocked. Quality on labels in days or weeks, once labels mature: recall, precision, NDCG or calibration. And business metrics weekly.

When a drift monitor fires, I find the cause before retraining. A unit change upstream needs a pipeline fix, not a new model; retraining on broken data bakes the bug in. Data drift (inputs change) may be harmless; concept drift (the relationship between inputs and labels changes) almost always hurts.

For cadence, I balance two costs. Each retrain costs something fixed, say $2,000 in compute, evaluation and rollout; each day of age costs value as accuracy decays. The total per day is cost ÷ T plus value × decay × T ÷ 2, which is lowest at T = √(2 × cost ÷ (value × decay)). With 0.2 points a day at $500 a point, that is about 6 days, so weekly. The curve is flat near the optimum, so rounding to a calendar unit is fine. If labels are delayed, the model is always at least that old, and only faster labels shrink that floor.

On top of the schedule I add triggers for sudden changes, and every retrained model passes the same gate and rollout as a new one.`,
    covers: ['Layered monitors: service, inputs, outputs, quality, business', 'Investigate drift before retraining; data versus concept drift', 'Square-root rule for cadence', 'Label delay as a staleness floor', 'Triggers plus gates'],
    redFlags: ['Only monitoring accuracy', 'Retraining automatically on any drift alert', 'Choosing a cadence by habit with no cost reasoning'],
    followUps: ['Decay doubles. How does the best interval change?', 'What is the difference between PSI on inputs and on scores?'],
  },
  {
    id: 'sysdesign-eta',
    role: 'sysdesign',
    kind: 'system-design',
    level: 'senior',
    topic: 'Design delivery-time prediction',
    prompt: 'Design the system that shows an estimated delivery time for food orders before checkout.',
    answer: `I would begin with requirements. The estimate is shown on the checkout page, so it is computed online for this basket, this address and this moment, within about 100 ms, at peak dinner traffic of perhaps a few thousand requests a second. The label, the actual delivery time, arrives within an hour, which is fast. Fallback: a distance-based rule per city.

The metric needs care. Mean absolute error is a reasonable offline start, but errors are asymmetric: arriving later than promised hurts trust and causes support contacts far more than arriving early. So I would either predict a quantile, such as the 80th percentile, or penalize lateness more, and track the share of orders delivered later than the promise as a guardrail, alongside conversion, because a pessimistic estimate loses orders.

The delivery time is a chain of stages: the restaurant prepares the food, a courier is assigned and travels to the restaurant, then to the customer. I would model stages separately where data allows, because each has different features: kitchen load and dish types for preparation; courier supply nearby for assignment; route distance, traffic and weather for travel. Several of these need fresh features from streams, such as orders in the restaurant's queue in the last 15 minutes and available couriers in the zone.

Gradient-boosted trees are a strong baseline. Training uses completed orders with point-in-time features. One feedback loop to watch: the estimate changes customer behaviour and dispatch decisions, so I would log the shown estimate.

I would launch with shadow predictions compared with actual times, then an A/B test on conversion and late-delivery rate, monitor error by city and hour, and retrain often, because patterns shift with seasons, promotions and new restaurants.`,
    covers: ['Online scoring with a fallback', 'Asymmetric errors: quantiles or lateness penalty; conversion as a counterweight', 'Decomposing into stages with different features', 'Fresh streaming features and point-in-time training', 'Shadow, A/B on conversion and lateness, per-segment monitoring'],
    redFlags: ['Optimizing mean error only', 'Ignoring that late is worse than early', 'Using features not available at checkout time'],
    followUps: ['How would you handle a brand-new restaurant?', 'The estimate is accurate on average but late on rainy evenings. What do you do?'],
  },
];
