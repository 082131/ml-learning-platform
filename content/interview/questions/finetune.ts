import type { InterviewQuestion } from '@/lib/interview/types';

// LLM fine-tuning and training: asked in applied-scientist, ML engineer (LLM) and GenAI platform loops, as "when would
// you fine-tune" judgment questions, training-debugging scenarios, and a fine-tuning pipeline design round.
export const finetuneQuestions: InterviewQuestion[] = [
  {
    id: 'ft-when',
    role: 'finetune',
    kind: 'technical',
    level: 'core',
    topic: 'When to fine-tune',
    prompt:
      'A product team says "the model doesn’t know our domain, let’s fine-tune it." How do you decide whether fine-tuning is the right tool?',
    answer: `I first ask what "doesn’t know" means, because the fix depends on whether the gap is knowledge or behaviour.

If the model lacks facts, such as product details, policies or prices, and those facts change, retrieval is the better tool. Facts learned into weights go stale, are recalled unreliably and can’t be cited. Retrieval puts the current source in the prompt.

If the gap is behaviour, such as a required output format, a tone, following a procedure, or doing a narrow task consistently, fine-tuning is a good fit. So is cost: if a 1,500-token instruction prompt is sent on every request, a fine-tune that internalizes it can pay for itself. At 20,000 requests a day and $3 per million input tokens that is about $2,700 a month, so a few thousand dollars of one-time work pays back in a couple of months.

Before any of that, I want a measured baseline: the best prompt we can write, and retrieval if facts are involved, scored on a held-out evaluation set. If prompting already meets the bar, we’re done. If not, and we have at least a few hundred to a few thousand good examples, I’d try LoRA first because it’s cheap, then compare against the baseline on the same set.`,
    covers: [
      'Separates knowledge gaps (retrieval) from behaviour gaps (fine-tuning)',
      'Measured prompting and retrieval baseline first',
      'Cost argument: shorter prompts, payback in months',
      'Data requirement and LoRA as the cheap first attempt',
    ],
    redFlags: [
      'Fine-tuning to add frequently changing facts',
      'No baseline before training',
      'Ignoring serving and maintenance cost of a custom model',
    ],
    followUps: [
      'How many examples would you need?',
      'What would make you combine retrieval and fine-tuning?',
    ],
  },
  {
    id: 'ft-masking',
    role: 'finetune',
    kind: 'technical',
    level: 'core',
    topic: 'Chat templates and loss masking',
    prompt:
      'After supervised fine-tuning, the model gives correct answers but then keeps generating a fake user turn. What do you check?',
    answer: `This is almost always a data-formatting bug, so I’d start by printing one rendered training example and its labels.

The first suspect is the end-of-turn token. With assistant-only loss, the labels should be the token ids for the answer content and for the assistant’s closing token, like \`<|im_end|>\` in ChatML, and −100 everywhere else. If the closing token was masked too, the model was never graded on producing it, so it never learned to stop, and at inference it continues with the most likely text: another turn.

The second suspect is the template itself. If training used a hand-written format but serving uses the model’s official chat template, or vice versa, the stop token the server waits for may never appear. The fix is to store data as role-tagged messages and render with \`tokenizer.apply_chat_template\` in both training and serving.

Third, I’d check truncation: if long answers were cut at max_length, the end token is cut with them, which also teaches the model not to stop. Measuring the token-length distribution tells me whether that happened.

Finally, I’d confirm the server’s stop tokens match the template. But fixing the labels and retraining is usually the real fix.`,
    covers: [
      'Print a rendered example and its label row',
      'End-of-turn token must be trained',
      'Same chat template in training and serving',
      'Truncation can remove the end token',
    ],
    redFlags: [
      'Patching it only with a max_tokens limit',
      'Never looking at the actual training rows',
      'Blaming the learning rate',
    ],
    followUps: [
      'Which tokens of the assistant header should be trained?',
      'How does packing interact with the labels?',
    ],
  },
  {
    id: 'ft-overfit',
    role: 'finetune',
    kind: 'technical',
    level: 'core',
    topic: 'Overfitting and checkpoint selection',
    prompt:
      'You fine-tune for 5 epochs on 2,000 examples. Training loss falls the whole time; validation loss is lowest at epoch 2 and then rises. What do you do?',
    answer: `The rising validation loss with falling training loss means the model started memorizing the training examples after about epoch 2. The improvements on the training set after that point don’t transfer to new inputs.

So the immediate answer is to keep the epoch-2 checkpoint, not the last one. In practice I’d set the trainer to evaluate several times per epoch, save at the same steps, use \`load_best_model_at_end\` and early stopping with a patience of two or three evaluations. Then the number of epochs becomes an upper limit rather than a guess.

I’d also ask why it overfit so quickly. With 2,000 examples, each epoch repeats the same answers, so memorizing becomes the cheapest way to lower the loss. More diverse data, deduplication (duplicates overfit even faster), a lower learning rate or LoRA would all push the best point later and lower.

And I wouldn’t judge the result by validation loss alone. I’d score the chosen checkpoint on the task evaluation and on general benchmarks compared with the base model, because the later epochs usually also cost general skills: catastrophic forgetting doesn’t show up in the task’s validation loss.`,
    covers: [
      'Identifies overfitting from the two curves',
      'Keep the best checkpoint; evaluate often; early stopping',
      'Small data and duplicates speed up memorization',
      'Check forgetting with general benchmarks',
    ],
    redFlags: [
      'Shipping the last checkpoint',
      'Judging by training loss',
      'Evaluating only once per epoch on a tiny dataset',
    ],
    followUps: ['How would you choose the patience?', 'What if validation loss is still falling at the end?'],
  },
  {
    id: 'ft-lora',
    role: 'finetune',
    kind: 'technical',
    level: 'core',
    topic: 'LoRA',
    prompt: 'Explain how LoRA works and how you would choose its rank, alpha and target modules.',
    answer: `LoRA freezes the pretrained weight matrix W and learns a low-rank update next to it: W plus (alpha over r) times B times A. A is r by the input width and B is the output width by r, so the update can only change the layer along r directions, but it trains r times (in plus out) numbers instead of in times out. For a 4,096 by 4,096 projection at rank 16 that’s 131 thousand numbers instead of 16.8 million. Across all linear layers of an 8B model it’s about 42 million, half a percent.

B is initialized to zero, so the adapted model starts identical to the base. Because the adapter is small and starts at zero, LoRA usually wants a learning rate about ten times higher than full fine-tuning, around 2e-4.

Rank sets how many directions the update has; 8 to 64 is typical, and 16 is a good default. Alpha scales the update; dividing by r keeps the size stable, and a common convention is alpha equal to 2r. If you sweep rank, you have to adjust alpha too, or use rsLoRA, otherwise larger ranks silently get a smaller effective step.

For targets I’d use all linear layers, attention and MLP. Adapting only q and v was the original setup, but the MLP holds most of the weights and later work found all-linear matches full fine-tuning much more closely.`,
    covers: [
      'W + (alpha/r)·B·A, frozen base, rank-r update',
      'Parameter count r·(in + out) with a concrete number',
      'B = 0 init and higher learning rate',
      'Rank and alpha interact; all-linear targets',
    ],
    redFlags: [
      'Thinking LoRA makes each step 100× faster',
      'Changing r without considering alpha',
      'Using the full fine-tuning learning rate',
    ],
    followUps: ['When would you merge the adapter?', 'Where does LoRA fall short of full fine-tuning?'],
  },
  {
    id: 'ft-memory',
    role: 'finetune',
    kind: 'technical',
    level: 'senior',
    topic: 'GPU memory and QLoRA',
    prompt:
      'Estimate the GPU memory to fine-tune an 8B model with full fine-tuning, LoRA and QLoRA. What would you do if it doesn’t fit?',
    answer: `I split memory into five items: weights, gradients, optimizer state, activations and logits.

Full fine-tuning with mixed precision and AdamW costs about 16 bytes per parameter: 2 for BF16 weights, 2 for gradients, 4 for an FP32 master copy and 8 for Adam’s two moments. For 8B that’s about 128 GB before activations, so several 80 GB GPUs with sharded state.

LoRA freezes the base, so frozen weights cost only their 2-byte copy, about 16 GB, plus 16 bytes for each of roughly 42 million adapter parameters, about 0.7 GB. QLoRA stores the frozen base in 4-bit NF4, about 4.1 bits per weight with double quantization, so roughly 4 GB, while computation and adapters stay in 16 bit.

Activations depend on tokens in flight. Roughly 34 times sequence times batch times hidden bytes per layer: at 2,048 tokens and batch 1 that’s about 9 GB for 32 layers. Activation checkpointing keeps only layer inputs, under 1 GB, for about 20 to 30 percent more compute. Logits with a 128k vocabulary add about 1 GB per 2,048-token sequence.

So roughly 130 GB full, 19 GB LoRA and 7 GB QLoRA with checkpointing. If it doesn’t fit: checkpointing first, micro batch 1 with gradient accumulation, then LoRA, then QLoRA, and only then shorter sequences, because truncation changes what the model learns.`,
    covers: [
      '16 bytes per parameter breakdown for full fine-tuning',
      'LoRA and QLoRA: what is frozen and what is quantized',
      'Activations scale with sequence × batch; checkpointing trade-off',
      'An ordered list of fixes, truncation last',
    ],
    redFlags: [
      'Counting only the weights',
      'Thinking QLoRA computes in 4 bits',
      'Shortening sequences as the first fix',
    ],
    followUps: ['Why keep an FP32 master copy?', 'When would you pick LoRA over QLoRA if both fit?'],
  },
  {
    id: 'ft-data-quality',
    role: 'finetune',
    kind: 'technical',
    level: 'core',
    topic: 'Dataset quality and contamination',
    prompt:
      'Your fine-tune jumped from 71% to 97% on the held-out set after you added a scraped FAQ to the training data. What do you think, and what do you do?',
    answer: `My first assumption is contamination, not a breakthrough. A 26-point jump from adding one data source is the classic signature of evaluation items leaking into training, and it’s plausible here because the evaluation questions may well have been written from the same public FAQ.

I’d check n-gram overlap between every training source and the evaluation set: collect the evaluation set’s n-grams, with n around 8 to 13 depending on how long the examples are, and flag training examples that share any. I’d also look for near-duplicates with shingles and Jaccard similarity, because a lightly reworded copy is nearly as easy to recall as the exact text.

If I find overlap, I remove the overlapping items from the training side, never from the evaluation set, retrain and re-evaluate. I’d also score the model on a small set of fresh questions written after training, which can’t have leaked: if the gain disappears there, that settles it.

For the future, two process rules: deduplicate before splitting so near-duplicate clusters can’t straddle train and test, and run the contamination check on every new data source, including synthetic data whose generation prompts might have contained test items.`,
    covers: [
      'Treats a too-good jump as contamination until proven otherwise',
      'N-gram overlap and near-duplicate checks',
      'Clean the training side; fresh post-training questions',
      'Dedup before split; check every source including synthetic',
    ],
    redFlags: [
      'Shipping because the set was "held out"',
      'Editing the evaluation set to pass the check',
      'Only checking exact string matches',
    ],
    followUps: [
      'How would you choose n for the overlap check?',
      'How does MinHash scale this to millions of examples?',
    ],
  },
  {
    id: 'ft-rlhf',
    role: 'finetune',
    kind: 'technical',
    level: 'senior',
    topic: 'RLHF and reward hacking',
    prompt: 'Walk me through RLHF. What is the KL penalty for, and what is reward hacking?',
    answer: `RLHF learns from comparisons instead of demonstrations. People see two answers to a prompt and pick the better one, because relative judgments are more consistent than absolute scores and judging is easier than writing the ideal answer.

Step one trains a reward model on those pairs with the Bradley-Terry loss: the probability that the chosen answer wins is the sigmoid of the reward difference, and the loss is minus the log of that. Only differences matter, so the scores are relative.

Step two optimizes the SFT model, the policy, to maximize expected reward minus beta times the KL divergence from a frozen reference copy of the SFT model. The KL term is not just caution: the reward model was trained on answers that look like the SFT model’s, so it’s only reliable near them. The optimum is the reference distribution tilted by exp of reward over beta, so a small beta piles probability onto whatever the reward model scores highest.

Reward hacking is when the policy finds answers the reward model overrates: longer, more flattering, more confident, or gaming a checker. The proxy score keeps rising while true quality peaks and falls, as Gao et al. measured. Defences are a sensible beta, choosing checkpoints by an independent evaluation instead of the reward score, explicit penalties for known biases like length, and refreshing the reward model on the policy’s new answers. PPO was the original optimizer; GRPO drops the value model by comparing each answer with the mean of a group sampled for the same prompt.`,
    covers: [
      'Preference pairs and the Bradley-Terry reward model',
      'Objective: reward − β·KL to a frozen reference, and why',
      'Reward hacking and over-optimization, with defences',
      'PPO versus GRPO',
    ],
    redFlags: [
      'Choosing checkpoints by the reward score',
      'Treating the reward model as ground truth',
      'Not knowing what the reference model is',
    ],
    followUps: [
      'How would you detect length hacking?',
      'When are rule-based rewards better than a learned reward model?',
    ],
  },
  {
    id: 'ft-dpo',
    role: 'finetune',
    kind: 'technical',
    level: 'senior',
    topic: 'DPO',
    prompt: 'How does DPO get rid of the reward model and the RL loop, and what can go wrong with it?',
    answer: `DPO starts from the RLHF optimum: the best policy is the reference policy times exp of reward over beta, divided by a normalizer. Rearranged, any policy defines an implicit reward, beta times the log ratio of the policy to the reference, plus a term that depends only on the prompt.

Plug that implicit reward into the Bradley-Terry loss. Both answers share the prompt, so the prompt-only term cancels, and you get a loss that needs only four numbers per pair: the log-probabilities of the chosen and rejected answers under the policy and under the frozen reference. The loss is minus log sigmoid of beta times the difference of the two log ratios. Training the policy this way is training a reward model and solving the RLHF objective at once, with no sampling.

At step zero the policy equals the reference, so every margin is zero and the loss is ln 2, about 0.693. That’s a good sanity check. Beta plays the same leash role as in RLHF.

What goes wrong: the loss rewards the gap, so both chosen and rejected log-probabilities can fall as long as the rejected falls faster, and probability flows to other, possibly worse, answers. Too high a learning rate or too many epochs over-fit the pairs, so I use around 5e-7 to 1e-6 for full fine-tuning, one epoch, and watch chosen log-probabilities. And DPO is offline: it only learns from fixed pairs, so on-policy pairs sampled from the SFT model work much better than pairs from a different model.`,
    covers: [
      'Derivation: implicit reward, normalizer cancels',
      'Loss from four log-probabilities; ln 2 at step 0',
      'β as the leash',
      'Failure modes: both probabilities falling, over-fitting, offline data',
    ],
    redFlags: [
      'Thinking DPO needs no reference model',
      'Using SFT-level learning rates',
      'Judging success by DPO loss or reward accuracy alone',
    ],
    followUps: [
      'How would you build the preference pairs?',
      'When would you still choose online RL over DPO?',
    ],
  },
  {
    id: 'ft-eval',
    role: 'finetune',
    kind: 'technical',
    level: 'core',
    topic: 'Evaluating a fine-tune',
    prompt:
      'How do you decide whether a fine-tuned model is actually better than the base model before shipping it?',
    answer: `I fix the evaluation before training, because every training metric, the loss, the reward score, DPO’s margins, measures the thing being optimized.

There are three sets: a held-out target-task set deduplicated against the training data, a regression suite of general benchmarks such as MMLU, GSM8K and IFEval plus our format checks, and a safety set with harmful requests to refuse and harmless ones not to refuse. All three are run on the base model with identical settings.

For open-ended answers I use pairwise comparison: base versus fine-tune on the same prompt. The win rate counts ties as half, and I report it with a Wilson confidence interval. 63% from 50 comparisons has an interval that still includes 50%, so it’s not a result; the same 63% from 100 is. For ±5 points you need about 385 comparisons, so I size the set from the margin I care about.

If an LLM judges, I handle its biases: judge both orders and count only consistent verdicts to cancel position bias, watch answer lengths because judges favour longer answers, and check agreement with human labels on a sample.

Finally a release gate, written in advance: a required gain on the task and tolerated drops elsewhere. A big task gain doesn’t excuse a maths or safety regression. And any jump that looks too good gets a contamination check first.`,
    covers: [
      'Three evaluation sets fixed before training, run on the base too',
      'Win rate with a confidence interval and sample size',
      'LLM-judge biases: position, length; human agreement',
      'A pre-written regression gate; too-good results checked',
    ],
    redFlags: [
      'Reporting a win rate without n or an interval',
      'Evaluating only the target task',
      'Changing the gate after seeing results',
    ],
    followUps: ['How would you pick the tolerances?', 'What if the judge and humans disagree?'],
  },
  {
    id: 'ft-design-pipeline',
    role: 'finetune',
    kind: 'system-design',
    level: 'senior',
    topic: 'Fine-tuning pipeline design',
    prompt:
      'Design a pipeline that fine-tunes a company’s support assistant every month from new conversations and only ships models that are better.',
    answer: `I’d frame it first: the goal is better resolution and policy-following on support questions without regressions, the baseline is the currently deployed model, and each month’s output is either a new adapter or a documented decision to keep the old one.

Data. Export the month’s conversations, filter to resolved ones with good ratings, scrub personal data, and convert them to role-tagged messages rendered with the base model’s chat template, assistant-only loss. Then normalize, deduplicate with MinHash against the whole corpus, split by cluster, and decontaminate against every evaluation set. A data report logs what was removed and why.

Training. LoRA on a fixed base model so adapters are small, cheap and swappable; QLoRA if the memory estimate says so. SFT with evaluation several times per epoch and best-checkpoint selection, then DPO on on-policy pairs: answers sampled from the new SFT model, ranked by agents’ edits or a calibrated judge. Every run’s config, data version and curves are tracked.

Evaluation and gate. The candidate is compared with the deployed model: pairwise win rate with an interval on a held-out task set and on fresh recent questions, order-swapped judging with a human-agreement sample, a regression suite and a safety set. The gate, versioned with the pipeline, requires a minimum gain and bounds every drop; large jumps trigger a contamination review.

Release. Shadow traffic, then a canary with online metrics like resolution and escalation rate, with automatic rollback. Serving keeps the base model loaded and swaps adapters, so rollback is instant.

Risks I’d call out: feedback loops where the model trains on its own outputs, drifting policies that need retrieval rather than retraining, and judge drift, so the judge’s agreement with humans is re-checked monthly.`,
    covers: [
      'Framing: baseline is the deployed model, decision as output',
      'Data pipeline: template, masking, dedup, cluster split, decontamination',
      'LoRA/QLoRA SFT then on-policy DPO with tracked runs',
      'Gate with intervals, regressions, safety; shadow and canary release',
      'Risks: feedback loops, policy drift, judge drift',
    ],
    redFlags: [
      'Retraining on all new data without filtering or dedup',
      'Shipping on training metrics',
      'No rollback path',
    ],
    followUps: ['How would you get preference labels cheaply?', 'What would you do if a month’s gate fails?'],
  },
];
