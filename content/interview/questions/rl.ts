import type { InterviewQuestion } from '@/lib/interview/types';

// Reinforcement learning: asked in ML research-engineer, robotics, recommendation and LLM post-training loops, usually
// as "explain from first principles" questions, a debugging scenario, and an RLHF or bandit system-design round.
export const rlQuestions: InterviewQuestion[] = [
  {
    id: 'rl-vs-supervised',
    role: 'rl',
    kind: 'technical',
    level: 'core',
    topic: 'Framing',
    prompt: 'How is reinforcement learning different from supervised learning, and when would you reach for it?',
    answer: `In supervised learning every example comes with the right answer, and the model is graded on matching it. In RL nobody tells the agent the right action. It acts, the environment returns a reward, and the agent has to work out which actions led to good outcomes. Three things follow from that.

First, the data depends on the agent: what it does decides what it sees next, so a bad policy collects bad data. Second, rewards are often delayed, so credit has to be assigned back over many steps. Third, the agent must explore, deliberately trying actions that look worse, or it will never find out whether they are better.

I reach for RL when the problem is a sequence of decisions whose consequences unfold over time and I can define a reward but not a correct action: game playing, robot control, ad bidding over a session, and tuning language models from preferences. I avoid it when I have labels, because supervised learning is far more sample-efficient and easier to debug. For a single decision with immediate feedback, such as choosing which of a few banners to show, a bandit is usually enough, without the full machinery of RL.`,
    covers: [
      'Reward signal instead of labelled correct actions',
      'Agent’s actions change its own data distribution',
      'Delayed reward and credit assignment',
      'Exploration versus exploitation',
      'Prefer supervised learning or bandits when they fit',
    ],
    redFlags: ['Describing RL as supervised learning with a different loss', 'Choosing RL for a problem with plentiful labels', 'Not mentioning exploration'],
    followUps: ['What is a bandit, and when is it enough?', 'Why is RL usually so sample-inefficient?'],
  },
  {
    id: 'rl-bellman',
    role: 'rl',
    kind: 'technical',
    level: 'core',
    topic: 'Bellman equations',
    prompt: 'Explain the Bellman equation for V^π and the Bellman optimality equation. What is the single difference?',
    answer: `A state's value under a policy is the expected return from that state if you follow the policy. The Bellman expectation equation writes that recursively: the value of a state is the expected reward of the next step plus the discounted value of where you land. Formally \`V(s) = Σ_a π(a|s) Σ_s' P(s'|s,a) [r + γ V(s')]\`. The inner sum averages over where the environment might send you; the outer sum averages over what the policy might choose.

The optimality equation describes the best possible values. The environment's randomness is still averaged, because you cannot choose where you land, but the average over the policy's choices becomes a max over actions: \`V*(s) = max_a Σ_s' P(s'|s,a) [r + γ V*(s')]\`. That one change, average to max over actions, is the whole difference, and it is also the difference between policy evaluation and value iteration.

A common mistake is to put the max over next states instead; that assumes the agent always lands on its favourite cell and makes risky states look great. The recursion is what makes everything else work: dynamic programming sweeps it with a model, TD learning samples it, and Q-learning samples the optimality version.`,
    covers: [
      'Value as expected return under a policy',
      'Expectation equation: average over actions and next states',
      'Optimality equation: max over actions, still average over next states',
      'Link to policy evaluation, value iteration, TD and Q-learning',
    ],
    redFlags: ['Maximising over next states', 'Confusing reward with value', 'Not knowing why the equation is recursive'],
    followUps: ['Why does iterating the optimality backup converge?', 'How would you solve it without knowing P?'],
  },
  {
    id: 'rl-mc-vs-td',
    role: 'rl',
    kind: 'technical',
    level: 'core',
    topic: 'Monte Carlo and TD',
    prompt: 'Compare Monte Carlo and temporal-difference learning. Which would you use, and why?',
    answer: `Both estimate values from experience without a model; they differ in the target they move toward. Monte Carlo waits until the episode ends and moves each visited state toward the return that actually followed. That target is unbiased, because it is real experience, but it is noisy, because it sums every random event to the end of the episode.

TD(0) updates after a single step, moving V(s) toward \`r + γ V(s')\`: one real reward plus the current estimate of the next state. Using an estimate is bootstrapping. The target is biased while the estimates are wrong, but its variance is much lower because it depends on one step of randomness, so in practice TD usually learns faster. It also works on tasks that never end, and it can learn online during an episode.

I would default to TD-style methods, and in practice something in between, such as n-step returns or GAE, which let you trade bias for variance. I would prefer Monte Carlo when the observed state is not really Markov, because then the next state's estimate is a misleading summary of the future while a real return is still real, or when episodes are short and I want the simplest unbiased estimate.`,
    covers: [
      'MC target: actual return, unbiased, high variance, needs episode end',
      'TD target: r + γV(s′), bootstrapping, biased, lower variance',
      'TD works online and on continuing tasks',
      'n-step returns or GAE as the middle ground',
      'MC is more robust to non-Markov state',
    ],
    redFlags: ['Saying TD is unbiased', 'Not knowing what bootstrapping means', 'Claiming one is always better'],
    followUps: ['What is the TD error and what does it measure?', 'How does GAE combine the two?'],
  },
  {
    id: 'rl-q-vs-sarsa',
    role: 'rl',
    kind: 'technical',
    level: 'core',
    topic: 'On- and off-policy control',
    prompt: 'What is the difference between Q-learning and SARSA? Give a situation where the difference matters.',
    answer: `Both learn action values with TD updates; they differ in one term. Q-learning's target is \`r + γ max_a Q(s', a)\`: the value of the best next action, whatever the agent actually does next. SARSA's target is \`r + γ Q(s', a')\`, where a' is the next action really chosen by the exploring policy.

That makes Q-learning off-policy: it learns the values of the greedy policy while behaving ε-greedily, so it can also learn from logged data produced by other policies. SARSA is on-policy: it learns the values of the behaviour it actually follows, random steps included.

The textbook case is a cliff walk. The shortest route runs along the cliff edge. Q-learning learns that route, because it assumes perfect play. But while it still explores with ε = 0.1, its random steps sometimes go over the edge, so it earns less during training. SARSA's values include the cost of its own random steps, so it learns a route a couple of rows away from the edge and earns more while learning. With ε decaying to zero both converge to the same optimal policy.

In practice: if training happens in a simulator and I deploy the greedy policy, Q-learning's answer is what I want. If the agent learns on real hardware where mistakes during learning are costly, SARSA-style caution is worth it.`,
    covers: [
      'Q-learning uses max over next actions; SARSA uses the next action taken',
      'Off-policy versus on-policy',
      'Cliff-walking example: route versus reward during training',
      'Both agree when exploration goes to zero',
      'Choice depends on whether training mistakes are costly',
    ],
    redFlags: ['Saying SARSA is just slower Q-learning', 'Not being able to name the target difference', 'Thinking off-policy means no exploration'],
    followUps: ['What is Expected SARSA?', 'Why can DQN use a replay buffer but on-policy methods cannot?'],
  },
  {
    id: 'rl-exploration',
    role: 'rl',
    kind: 'technical',
    level: 'core',
    topic: 'Exploration',
    prompt: 'Your agent converges quickly to a mediocre policy. How do you think about exploration, and what would you try?',
    answer: `Early convergence to something mediocre usually means the agent stopped trying alternatives before it learned their real value. Each action value only improves when that action is taken, so if a better action looked bad once and was never retried, its estimate stays wrong forever.

I would first check the basics: what ε or entropy coefficient is used, whether it decays too fast, and whether the Q values are initialised in a way that makes untried actions look bad, for example zeros when rewards are mostly positive. Then I would look at visit counts or action frequencies: if some states or actions are almost never visited, that confirms the diagnosis.

The fixes depend on the setting. For tabular or small problems: slower ε decay, optimistic initial values, or UCB-style bonuses that explore what is still uncertain rather than exploring uniformly. For policy-gradient methods: an entropy bonus in the loss so the policy does not collapse to deterministic too soon. For sparse-reward problems: reward shaping that preserves the optimal policy, curiosity or count-based bonuses, or starting episodes from more diverse states. And I would always compare several seeds, because a single run converging early might just be bad luck.`,
    covers: [
      'Estimates only improve for actions that are tried',
      'Check ε schedule, entropy and initialisation',
      'Visit counts as diagnosis',
      'Optimism, UCB, entropy bonus, curiosity or count bonuses',
      'Several seeds before concluding',
    ],
    redFlags: ['Only suggesting "train longer"', 'Setting ε to 1 without a plan to reduce it', 'Ignoring sparse rewards as the cause'],
    followUps: ['How does UCB differ from ε-greedy?', 'What can go wrong with reward shaping?'],
  },
  {
    id: 'rl-policy-gradient',
    role: 'rl',
    kind: 'technical',
    level: 'senior',
    topic: 'Policy gradients',
    prompt: 'Derive the REINFORCE gradient at a high level and explain why baselines and critics are used.',
    answer: `The goal is the expected return J(θ) of a parameterised policy. Its gradient is a sum over trajectories of the return times the gradient of the trajectory's probability, which we cannot sample directly. The log-derivative trick, \`∇π = π ∇log π\`, turns it into an expectation under the policy itself: \`∇J = E[G ∇log π(a|s)]\`. Because the environment's transition probabilities do not depend on θ, they drop out of \`∇log\` of the trajectory, so we never need a model. One sampled episode gives an unbiased estimate: push up the log-probability of each action in proportion to the return that followed it.

The problem is variance. If all returns are positive, every sampled action gets pushed up, and the useful signal is the small difference between them. Subtracting a baseline b(s) fixes this without adding bias, because \`E[b ∇log π] = b ∇Σπ = 0\` as long as b does not depend on the action. The best practical baseline is a learned state value V(s), which turns \`G − V(s)\` into an advantage: how much better this action did than usual from here.

Actor–critic goes one step further and replaces the full return with a bootstrapped estimate, such as the TD error \`r + γV(s') − V(s)\` or GAE, trading a little bias for much lower variance. PPO then adds a clipped probability ratio so that several epochs on the same batch cannot move the policy too far.`,
    covers: [
      'Log-derivative trick turns the gradient into an expectation under π',
      'Dynamics drop out, so it is model-free',
      'Baseline reduces variance without bias; proof sketch',
      'Advantage with a learned value function',
      'Actor–critic and GAE trade bias for variance; PPO limits step size',
    ],
    redFlags: ['Claiming the baseline changes the expected gradient', 'Using total episode reward for every action without mentioning reward-to-go', 'Not knowing why variance is the problem'],
    followUps: ['Why must the baseline not depend on the action?', 'How does GAE’s λ trade bias and variance?'],
  },
  {
    id: 'rl-dqn-stability',
    role: 'rl',
    kind: 'technical',
    level: 'senior',
    topic: 'Deep Q-learning',
    prompt: 'Why is naive Q-learning with a neural network unstable, and what did DQN change?',
    answer: `With a table, updating Q(s, a) changes one number. With a network, every gradient step changes shared weights, so it also changes the values of other states, including the next state used in the target \`r + γ max Q(s', ·)\`. The label moves as you chase it. On top of that, consecutive transitions are strongly correlated, which breaks the roughly independent samples that gradient descent assumes, and the max over noisy estimates is biased upward. Function approximation, bootstrapping and off-policy learning together are known to be able to diverge.

DQN added two stabilisers. Experience replay stores transitions in a large buffer and trains on random minibatches, which decorrelates the data and reuses each transition many times; it is possible because Q-learning is off-policy. A target network is a frozen copy of the weights used only to compute the targets, refreshed every few thousand steps, so the labels hold still long enough to be fitted. Practical details matter too: the target is computed without gradients, rewards were clipped in the Atari work, and a Huber loss limits the effect of large errors.

Later fixes address the overestimation directly: Double DQN selects the next action with the online network but scores it with the target network.`,
    covers: [
      'Shared weights make targets move with every update',
      'Correlated consecutive samples',
      'Overestimation from max over noisy estimates',
      'Experience replay, possible because off-policy',
      'Target network; Double DQN for overestimation',
    ],
    redFlags: ['Describing replay as a way to save memory', 'Letting gradients flow into the target', 'Not knowing why off-policy matters for replay'],
    followUps: ['How would you detect overestimation in practice?', 'Why does PPO not use a replay buffer?'],
  },
  {
    id: 'rl-ppo',
    role: 'rl',
    kind: 'technical',
    level: 'senior',
    topic: 'PPO',
    prompt: 'Walk me through PPO’s clipped objective. What problem does it solve, and how would you monitor a PPO run?',
    answer: `Policy gradients are only valid near the current policy. In RL a bad step is worse than in supervised learning, because the damaged policy collects the next batch of data, so one oversized update can send training into a spiral. PPO wants to reuse each expensive batch for several epochs without that risk.

It works with the probability ratio \`ρ = π_new(a|s) / π_old(a|s)\` for each sampled action and the advantage A. The surrogate is \`min(ρA, clip(ρ, 1−ε, 1+ε)A)\` with ε around 0.2. For a good action (A > 0) the objective grows with ρ until 1 + ε, then goes flat, so that sample stops pushing once the action is 20% more likely. For a bad action it stops below 1 − ε. The min makes it pessimistic: if an update moved a probability the wrong way, the clip does not hide that, and the full gradient pulls it back.

The clip is not a hard trust region, so I monitor the approximate KL between old and new policies per update and the fraction of samples that are clipped; many implementations stop the epoch early when KL passes a target. I also watch entropy (collapsing too fast means exploration died), the value loss and explained variance of the critic, advantage normalisation, and of course episode returns over several seeds.`,
    covers: [
      'Why step size matters more in RL: the policy generates its data',
      'Probability ratio and clipped surrogate with min',
      'Flat regions for A > 0 above 1 + ε and A < 0 below 1 − ε',
      'Clip is not a hard constraint; monitor KL and clip fraction',
      'Entropy, value loss, multiple seeds',
    ],
    redFlags: ['Saying the ratio can never leave [1 − ε, 1 + ε]', 'Not knowing what the min is for', 'Monitoring only the reward curve'],
    followUps: ['How does PPO relate to TRPO?', 'What changes when PPO is used for RLHF on a language model?'],
  },
  {
    id: 'rl-rlhf-dpo',
    role: 'rl',
    kind: 'technical',
    level: 'senior',
    topic: 'RL for language models',
    prompt: 'Explain RLHF, the role of the KL penalty, and how DPO and GRPO differ from PPO-based RLHF.',
    answer: `RLHF treats a language model as a policy over tokens. People compare pairs of answers; a reward model is trained on those comparisons with the Bradley–Terry likelihood, \`P(a ≻ b) = σ(r_a − r_b)\`, which only needs relative judgments. Then the policy is optimised to maximise the reward model's score minus β times the KL divergence from a frozen reference model, classically with PPO, a critic and per-token KL terms.

The KL penalty exists because the reward model is a learned approximation that is only trustworthy near the data it was trained on. Optimised hard enough, the policy finds its blind spots: longer, flattering or confidently wrong answers that score well. That is reward hacking, and the reward model's own score keeps going up while real quality falls. β sets how far the policy may move; it is tuned on held-out human or independent evaluations, not on the reward score.

DPO starts from the fact that the KL-penalised optimum has a closed form, π* ∝ π_ref · exp(r/β). Inverting it expresses the reward through policy log-ratios, so the preference loss can be minimised directly: no reward model, no sampling loop, but also no online exploration beyond the dataset. GRPO keeps online sampling and PPO-style clipping but drops the critic: it samples a group of answers per prompt and uses the group's mean and standard deviation as the baseline. With verifiable rewards, such as unit tests or exact maths answers, it needs no reward model either, which is how recent reasoning models were trained.`,
    covers: [
      'Reward model from pairwise preferences with Bradley–Terry',
      'KL-penalised objective against a frozen reference',
      'Reward hacking and tuning β on independent evaluation',
      'DPO from the closed-form optimum; offline',
      'GRPO: group baseline, no critic; verifiable rewards',
    ],
    redFlags: ['Thinking the reward model score measures quality', 'Saying DPO has no reference model', 'Not knowing why the KL term exists'],
    followUps: ['What happens to GRPO when every answer in a group gets the same reward?', 'How would you detect reward hacking during training?'],
  },
  {
    id: 'rl-design-recsys',
    role: 'rl',
    kind: 'system-design',
    level: 'senior',
    topic: 'System design',
    prompt: 'Design a system that learns which push notifications to send each user to increase long-term engagement without annoying them.',
    answer: `I would start by framing it. The decision is per user per day: send one of several notification types, or nothing. The business goal is long-term engagement, so the reward cannot just be clicks, or the system learns to spam: I would use a delayed reward such as sessions over the next week, with explicit penalties for opt-outs and uninstalls, and guardrail metrics that can veto a policy regardless of reward.

Then pick the simplest method that fits. I would begin with a contextual bandit: user and context features in, a choice among a few arms, reward observed within a window. It handles exploration (Thompson sampling or UCB-style bonuses) and is much easier to evaluate and debug than full RL. Only if notifications clearly affect future state, for example fatigue building up, would I add state such as recent notification count and move to a longer-horizon method, with conservative updates.

Data and evaluation matter most. Every decision is logged with its propensity, the probability the policy gave that action, so new policies can be evaluated offline with inverse propensity scoring or doubly robust estimators before they touch users. Exploration is capped, for example a few percent of traffic, and new users get extra safety. Online, I would A/B test a candidate policy against the current one on long-term metrics, with automatic rollback on opt-out spikes.

Finally, operations: a feature pipeline shared by training and serving, daily retraining from the logs, monitoring of the action distribution and reward drift, and a rule layer for hard limits such as quiet hours and a maximum number of notifications per week.`,
    covers: [
      'Reward design tied to long-term goals, with penalties and guardrails',
      'Start with a contextual bandit; justify moving to full RL',
      'Logged propensities and off-policy evaluation (IPS, doubly robust)',
      'Capped exploration and safe rollout with A/B tests',
      'Monitoring, retraining and hard business rules',
    ],
    redFlags: ['Optimising clicks directly', 'Deploying deep RL first with no offline evaluation', 'No logging of action probabilities'],
    followUps: ['How exactly does inverse propensity scoring work, and when does it fail?', 'How would you handle a brand-new notification type?'],
  },
];
