import { BigramView, NbExplain, PreprocessSteps, RulesTable, TfidfMatrix } from './Classic';
import { BeamView, HeadView, RnnGradient, W2vView } from './Neural';
import { AlignView, NerView, OverlapView } from './Tasks';

/** Registers the NLP track visualizations for lessons (picked up by src/mdx-components.tsx). */
export default {
  RulesTable,
  PreprocessSteps,
  TfidfMatrix,
  BigramView,
  NbExplain,
  W2vView,
  RnnGradient,
  BeamView,
  HeadView,
  NerView,
  AlignView,
  OverlapView,
};
