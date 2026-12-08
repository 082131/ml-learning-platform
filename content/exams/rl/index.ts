import type { ExamDef } from '@/lib/exam/types';
import { tasks } from './handson';
import { questions } from './questions';

export const rlExam: ExamDef = {
  track: 'rl',
  title: 'Reinforcement Learning Basics certification exam',
  summary:
    'Scenario and calculation questions at the level of the University of Alberta Reinforcement Learning Specialization and the Hugging Face Deep RL Course, extended with this track’s RL-for-language-models and evaluation practice: rewards and returns, bandits, MDPs and planning, Monte Carlo and TD, Q-learning and SARSA, policy gradients, DQN and PPO, RLHF, DPO and GRPO.',
  certifications: [
    {
      name: 'Reinforcement Learning Specialization',
      vendor: 'University of Alberta and Alberta Machine Intelligence Institute (Coursera)',
      url: 'https://www.coursera.org/specializations/reinforcement-learning',
      format:
        'Four graded courses following Sutton and Barto: fundamentals (bandits, MDPs, dynamic programming), sample-based learning (Monte Carlo, TD, Q-learning, SARSA, Dyna), prediction and control with function approximation, and a capstone. Graded quizzes and programming assignments.',
    },
    {
      name: 'Hugging Face Deep Reinforcement Learning Course',
      vendor: 'Hugging Face',
      url: 'https://huggingface.co/learn/deep-rl-course/',
      format:
        'Free course with a certificate of completion for passing hands-on assignments: Q-learning, DQN, policy gradients, actor–critic and PPO, trained with Gymnasium and Stable-Baselines3 and evaluated on the course leaderboard.',
    },
  ],
  domains: [
    { id: 'foundations', title: 'Agents, rewards and returns', count: 14, maps: 'Alberta course 1: the RL problem, returns and discounting' },
    { id: 'bandits', title: 'Bandits and exploration', count: 12, maps: 'Alberta course 1: k-armed bandits, ε-greedy, optimism, UCB' },
    { id: 'mdp', title: 'MDPs, Bellman equations and planning', count: 18, maps: 'Alberta course 1: MDPs, value functions, dynamic programming' },
    { id: 'tabular', title: 'Model-free learning: MC, TD, Q-learning, SARSA', count: 20, maps: 'Alberta course 2 · Hugging Face units 2 (Q-learning)' },
    { id: 'deep', title: 'Policy gradients and deep RL', count: 18, maps: 'Alberta courses 3 and 4 · Hugging Face units 3, 4, 6 and 8 (DQN, policy gradient, actor–critic, PPO)' },
    { id: 'llm', title: 'RL for language models', count: 12, maps: 'Track content: RLHF, Bradley–Terry, KL penalty, DPO, GRPO, verifiable rewards' },
    { id: 'practice', title: 'Experiments and evaluation practice', count: 6, maps: 'Track content: seeds, greedy evaluation, truncation, on- versus off-policy choice' },
  ],
  minutes: 150,
  passPercent: 75,
  questions,
  handsOn: { minutes: 120, passPercent: 70, tasks },
};
