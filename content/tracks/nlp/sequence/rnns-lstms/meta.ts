import type { LessonMeta } from '@/lib/types';

export default {
  id: 'nlp/sequence/rnns-lstms',
  title: 'RNNs and LSTMs: reading words in order',
  level: 'intermediate',
  minutes: 55,
  kind: 'lesson',
  objectives: [
    'Explain what a hidden state is and trace a one-number RNN over a sentence by hand',
    'Derive why the gradient reaching early words is a product of per-step slopes, and why it vanishes',
    'Explain how the LSTM cell state and forget gate keep a gradient path open over long distances',
    'Build an embedding + LSTM text classifier in PyTorch and read the shape of every tensor',
  ],
  prerequisites: ['nlp/embeddings/word2vec', 'ml/deep/backpropagation', 'ml/deep/pytorch-basics'],
  concepts: ['recurrent-neural-network', 'hidden-state', 'vanishing-gradient', 'lstm', 'forget-gate', 'tanh'],
  references: [
    { title: 'Hochreiter and Schmidhuber (1997), Long Short-Term Memory', url: 'https://www.bioinf.jku.at/publications/older/2604.pdf' },
    { title: 'Bengio, Simard and Frasconi (1994), Learning long-term dependencies with gradient descent is difficult', url: 'https://doi.org/10.1109/72.279181' },
    { title: 'Pascanu, Mikolov and Bengio (2013), On the difficulty of training recurrent neural networks', url: 'https://arxiv.org/abs/1211.5063' },
    { title: 'Jozefowicz, Zaremba and Sutskever (2015), An Empirical Exploration of Recurrent Network Architectures (forget-gate bias)', url: 'https://proceedings.mlr.press/v37/jozefowicz15.html' },
    { title: 'PyTorch: torch.nn.LSTM', url: 'https://docs.pytorch.org/docs/stable/generated/torch.nn.LSTM.html', version: 'torch 2.15.0' },
    { title: 'Olah (2015), Understanding LSTM Networks', url: 'https://colah.github.io/posts/2015-08-Understanding-LSTMs/' },
  ],
} satisfies LessonMeta;
