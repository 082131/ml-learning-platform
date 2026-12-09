import type { LessonMeta } from '@/lib/types';

export default {
  id: 'causal/foundations/causal-graphs',
  title: 'Causal graphs: drawing your assumptions',
  level: 'beginner',
  minutes: 50,
  kind: 'lesson',
  objectives: [
    'Draw a causal graph (DAG) for a product question and read the three basic shapes: fork, chain and collider',
    'List the paths between treatment and outcome and say which carry the causal effect and which carry bias',
    'Choose controls with the backdoor criterion: block every backdoor path, never control for something the treatment causes',
    'Explain why controlling for a mediator or a collider gives a wrong answer even though "more controls" sounds safer',
  ],
  prerequisites: ['causal/foundations/potential-outcomes'],
  concepts: ['causal-graph', 'confounder', 'backdoor-path', 'mediator', 'collider', 'backdoor-criterion'],
  references: [
    { title: 'Pearl, Glymour and Jewell, Causal Inference in Statistics: A Primer (Wiley, 2016), chapters 2 and 3', url: 'http://bayes.cs.ucla.edu/PRIMER/' },
    { title: 'Cinelli, Forney and Pearl (2022), A Crash Course in Good and Bad Controls', url: 'https://doi.org/10.1177/00491241221099552' },
    { title: 'DAGitty: draw and analyze causal diagrams', url: 'https://www.dagitty.net/' },
    { title: 'NumPy docs: numpy.linalg.lstsq', url: 'https://numpy.org/doc/2.5/reference/generated/numpy.linalg.lstsq.html', version: '2.5' },
  ],
} satisfies LessonMeta;
