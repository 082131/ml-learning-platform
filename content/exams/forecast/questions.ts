import { decisions } from './questions-decisions';
import { foundations } from './questions-foundations';
import { models } from './questions-models';

// Time Series and Forecasting certification exam: 100 items in three files, in blueprint order (see ./index.ts).
export const questions = [...foundations, ...models, ...decisions];
