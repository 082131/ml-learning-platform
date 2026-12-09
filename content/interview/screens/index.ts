import type { ScreenDef } from '@/lib/interview/types';
import { aiScreen } from './ai';
import { automationScreen } from './automation';
import { cloudScreen } from './cloud';
import { dataScreen } from './data';
import { dataopsScreen } from './dataops';
import { deployScreen } from './deploy';
import { finetuneScreen } from './finetune';
import { gitScreen } from './git';
import { inferenceScreen } from './inference';
import { mlScreen } from './ml';
import { nlpScreen } from './nlp';
import { pythonScreen } from './python';
import { sqlScreen } from './sql';
import { statsScreen } from './stats';
import { rlScreen } from './rl';
import { sysdesignScreen } from './sysdesign';

/** One timed coding screen per role, in curriculum order. */
export const screens: ScreenDef[] = [
  pythonScreen,
  mlScreen,
  dataScreen,
  aiScreen,
  inferenceScreen,
  dataopsScreen,
  deployScreen,
  gitScreen,
  automationScreen,
  finetuneScreen,
  sqlScreen,
  statsScreen,
  nlpScreen,
  cloudScreen,
  rlScreen,
  sysdesignScreen,
];

export const getScreen = (id: string): ScreenDef | undefined => screens.find((s) => s.id === id);
