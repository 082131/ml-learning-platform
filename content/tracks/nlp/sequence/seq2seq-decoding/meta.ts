import type { LessonMeta } from '@/lib/types';

export default {
  id: 'nlp/sequence/seq2seq-decoding',
  title: 'Seq2seq and decoding: writing text one word at a time',
  level: 'intermediate',
  minutes: 55,
  kind: 'lesson',
  objectives: [
    'Describe the encoder–decoder model and explain the single-vector bottleneck that attention removed',
    'Explain teacher forcing, why it makes training fast, and the exposure-bias mismatch it creates',
    'Run greedy decoding and beam search by hand and explain why greedy can miss the most probable output',
    'Explain why raw beam scores favour short outputs and how length normalization corrects it',
  ],
  prerequisites: ['nlp/sequence/rnns-lstms', 'nlp/classic/ngram-language-models'],
  concepts: ['encoder-decoder', 'teacher-forcing', 'greedy-decoding', 'beam-search', 'length-normalization', 'attention'],
  references: [
    { title: 'Sutskever, Vinyals and Le (2014), Sequence to Sequence Learning with Neural Networks', url: 'https://arxiv.org/abs/1409.3215' },
    { title: 'Bahdanau, Cho and Bengio (2015), Neural Machine Translation by Jointly Learning to Align and Translate', url: 'https://arxiv.org/abs/1409.0473' },
    { title: 'Wu et al. (2016), Google’s Neural Machine Translation System (length normalization)', url: 'https://arxiv.org/abs/1609.08144' },
    { title: 'Holtzman et al. (2020), The Curious Case of Neural Text Degeneration', url: 'https://arxiv.org/abs/1904.09751' },
    { title: 'Hugging Face Transformers: text generation strategies', url: 'https://huggingface.co/docs/transformers/generation_strategies' },
    { title: 'PyTorch: torch.nn.LSTM', url: 'https://docs.pytorch.org/docs/stable/generated/torch.nn.LSTM.html', version: 'torch 2.15.0' },
  ],
} satisfies LessonMeta;
