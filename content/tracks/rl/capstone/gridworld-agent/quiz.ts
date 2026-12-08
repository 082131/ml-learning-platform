import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'rl-cap-beats-plan',
    type: 'choice',
    prompt: 'Your learned greedy policy scores 0.710 over 2,000 evaluation episodes, while value iteration says the optimal V(start) is 0.705. What is the right conclusion?',
    options: [
      { text: 'Q-learning found a better policy than value iteration, because it learned from real experience', correct: false, explain: 'Value iteration’s 0.705 is exact for this MDP; no policy can beat it in expectation. A higher measurement must be noise.' },
      { text: 'The difference is within the noise of 2,000 episodes (about ±0.01), so the learned policy performs about as well as the optimal one', correct: true, explain: 'Each episode’s return varies (slips, the pit), so an average over 2,000 still wobbles. Report an interval, not a single number.' },
      { text: 'The evaluation has a bug, because measured values can never exceed true values', correct: false, explain: 'A sample average can land above its expectation by chance; that is ordinary sampling noise, not a bug.' },
    ],
  },
  {
    id: 'rl-cap-zero-step',
    type: 'choice',
    prompt: 'With step reward 0 and 1,000 episodes, the explorer says all 9 arrows match the plan, yet the greedy route "goes in circles". How can both be true?',
    options: [
      { text: 'The grading is broken whenever the step reward is 0', correct: false, explain: 'The grading compares values, which is exactly right here. The route trace is what misleads.' },
      { text: 'Q-learning needs more episodes when moves are free', correct: false, explain: 'More episodes do not change it: the arrows are already all rated optimal and the route still loops.' },
      { text: 'With free moves many actions tie for best, including bumping into walls; any of them is optimal, but a deterministic trace that always picks the same tied action can loop, while the real agent’s slips eventually get it out', correct: true, explain: 'Grading by value counts ties as right. The trace ignores slips, so a loop of equally good actions looks like failure without being one.' },
    ],
  },
  {
    id: 'rl-cap-wrong-cell',
    type: 'choice',
    prompt: 'In your 6×6 grid, the learned arrow is wrong in a corner cell far from the start. What evidence best supports the explanation "it is rarely visited"?',
    options: [
      { text: 'The visit count for that cell is a small fraction of the counts on the main route, and more episodes or a higher ε fix the arrow', correct: true, explain: 'Visit counts plus an intervention that changes them (and the arrow with them) is evidence, not a story.' },
      { text: 'The corner is far from the start', correct: false, explain: 'Distance suggests the hypothesis but does not test it. Show the counts.' },
      { text: 'The arrow points into a wall', correct: false, explain: 'That describes the error, not its cause. Near-ties, too little exploration and rare visits can all produce it.' },
    ],
  },
  {
    id: 'rl-cap-pit-optimal',
    type: 'choice',
    prompt: 'With step reward −2, the explorer’s greedy route "walks into the pit" and 8 of 9 arrows match the plan. Is the agent failing?',
    options: [
      { text: 'Yes: an agent that walks into a −1 pit has learned the wrong thing', correct: false, explain: 'With every move costing 2, the plan itself sends the bottom-right cells into the pit (lesson 6). The agent is doing what the reward asks.' },
      { text: 'No: for that reward the optimal policy also ends in the pit from those cells, because ending at −1 beats several more −2 moves', correct: true, explain: 'The ground truth comes from the planner, not from intuition. If the behaviour is wrong, the reward is wrong.' },
      { text: 'It cannot be judged without more episodes', correct: false, explain: 'It can: the planner gives the exact optimal policy for this reward to compare against.' },
    ],
  },
];

export const capstoneExercise: Exercise = {
  id: 'rl-grade-policy',
  prompt:
    'Write `grade(Q, Qstar)` for Q tables stored as `Q[state][action]`. For every state in Qstar, take the learned greedy action (the first highest in dict order of Q[state]) and count it as right if Qstar rates that action within 1e-9 of Qstar’s best value for the state. Return the number of right states.',
  starter: `def grade(Q, Qstar):
    return 0`,
  hints: [
    'a = max(Q[s], key=Q[s].get) gives the learned greedy action, first on ties.',
    'right += Qstar[s][a] >= max(Qstar[s].values()) - 1e-9',
  ],
  solution: `def grade(Q, Qstar):
    right = 0
    for s in Qstar:
        a = max(Q[s], key=Q[s].get)
        if Qstar[s][a] >= max(Qstar[s].values()) - 1e-9:
            right += 1
    return right`,
  explanation:
    'Grading by value rather than by comparing arrows treats every optimal action as correct, which matters whenever the planner has ties, for example on a grid with free moves.',
  tests: `Qstar = {"a": {"up": 1.0, "left": 1.0, "down": 0.2}, "b": {"up": 0.5, "left": 0.9}}
Q = {"a": {"up": 0.1, "left": 0.7, "down": 0.0}, "b": {"up": 0.4, "left": 0.3}}
assert grade(Q, Qstar) == 1, "a: left ties with up and is right; b: up is wrong"
Q2 = {"a": {"up": 0.0, "left": 0.0, "down": 0.0}, "b": {"up": 0.0, "left": 1.0}}
assert grade(Q2, Qstar) == 2, "ties in Q go to the first action"
Q3 = {"a": {"up": 0.0, "left": 0.0, "down": 9.0}, "b": {"up": 9.0, "left": 0.0}}
assert grade(Q3, Qstar) == 0`,
};
