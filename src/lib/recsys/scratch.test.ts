import { it } from 'vitest';
import * as E from './experiments';
it('s', () => {
  const d = E.mfExperiment('x');
  for (const k of [2, 4]) console.log('MF', k, [1,2,3,4,5].map(seed => d.compute({ factors: k, lambda: 0.2, epochs: 150, biases: false, seed }).testRmse.at(-1)!.toFixed(3)).join(' '));
  console.log('MEAN', E.MF_MEAN_RMSE);
});
