import { cases } from './questions-cases';
import { estimationData } from './questions-estimation-data';
import { foundations } from './questions-foundations';
import { servingOps } from './questions-serving-ops';

// ML system design certification exam: 100 items in four files, in blueprint order (see ./index.ts).
export const questions = [...foundations, ...estimationData, ...servingOps, ...cases];
