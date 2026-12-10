import { RecsysBiases, RecsysDamped, RecsysMatrix, RecsysTail } from './Basics';
import { RecsysMetrics, RecsysPipeline, RecsysSplit } from './Eval';
import { RecsysBpr, RecsysMf, RecsysTower } from './Factor';
import { RecsysCold, RecsysCtr, RecsysLoop, RecsysMmr, RecsysSeq } from './Production';
import { RecsysContent, RecsysKnn } from './Similarity';

/** Registers the Recommender Systems track visualizations for lessons (picked up by src/mdx-components.tsx). */
export default {
  RecsysMatrix,
  RecsysTail,
  RecsysDamped,
  RecsysBiases,
  RecsysContent,
  RecsysKnn,
  RecsysMf,
  RecsysBpr,
  RecsysMetrics,
  RecsysSplit,
  RecsysTower,
  RecsysCtr,
  RecsysSeq,
  RecsysCold,
  RecsysMmr,
  RecsysLoop,
  RecsysPipeline,
};
