import type { TrackId } from '@/lib/types';
import type { ExamDef } from '@/lib/exam/types';
import { aiExam } from './ai';
import { automationExam } from './automation';
import { cloudExam } from './cloud';
import { dataopsExam } from './dataops';
import { deployExam } from './deploy';
import { finetuneExam } from './finetune';
import { gitExam } from './git';
import { dataExam } from './data';
import { inferenceExam } from './inference';
import { mlExam } from './ml';
import { nlpExam } from './nlp';
import { pythonExam } from './python';
import { sqlExam } from './sql';
import { statsExam } from './stats';
import { rlExam } from './rl';
import { sysdesignExam } from './sysdesign';

/** One certification-style exam per track. */
export const exams: Partial<Record<TrackId, ExamDef>> = {
  ml: mlExam,
  data: dataExam,
  ai: aiExam,
  inference: inferenceExam,
  python: pythonExam,
  dataops: dataopsExam,
  deploy: deployExam,
  git: gitExam,
  automation: automationExam,
  finetune: finetuneExam,
  sql: sqlExam,
  stats: statsExam,
  nlp: nlpExam,
  cloud: cloudExam,
  rl: rlExam,
  sysdesign: sysdesignExam,
};

export const getExam = (track: string): ExamDef | undefined => exams[track as TrackId];
