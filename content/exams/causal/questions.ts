import { adjust } from './questions-adjust';
import { designs } from './questions-designs';
import { foundations } from './questions-foundations';

// Causal inference certification exam: 100 items in three files, in blueprint order (see ./index.ts).
export const questions = [...foundations, ...adjust, ...designs];
