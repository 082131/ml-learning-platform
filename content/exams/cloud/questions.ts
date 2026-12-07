import { computeManaged } from './questions-compute-managed';
import { foundations } from './questions-foundations';
import { networkStorage } from './questions-network-storage';
import { ops } from './questions-ops';

// Cloud for ML certification exam: 100 items in four files, in blueprint order (see ./index.ts).
export const questions = [...foundations, ...networkStorage, ...computeManaged, ...ops];
