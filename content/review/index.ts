import type { QuizQuestion } from '@/lib/types';
import { quizCards, recallCards, type RecallCardSource, type ReviewCard } from '@/lib/review/deck';

// Every review card on the site. Loaded only by the Review page.
//
// Two sources:
// 1. Each lesson's knowledge check (content/tracks/**/quiz.ts). A new lesson's questions become
//    cards with no extra work. The `?review` query gives the Review page its own copy of these
//    modules, so lessons keep loading only their own questions and the build stays one chunk here.
// 2. Connection cards (content/review/<track>.ts): free-recall questions that link two or more
//    lessons, answered in your head and graded by you.

const quizzes = import.meta.glob<QuizQuestion[]>('../tracks/**/quiz.ts', {
  eager: true,
  import: 'questions',
  query: '?review',
});

const connections = import.meta.glob<RecallCardSource[]>(['./*.ts', '!./index.ts', '!./*.test.ts'], {
  eager: true,
  import: 'default',
});

const QUIZ_PATH = /^\.\.\/tracks\/(.+)\/quiz\.ts/;
const TRACK_PATH = /^\.\/(.+)\.ts$/;

export const connectionSources: Record<string, RecallCardSource[]> = Object.fromEntries(
  Object.entries(connections).map(([path, cards]) => [TRACK_PATH.exec(path)?.[1] ?? path, cards]),
);

export const allCards: ReviewCard[] = [
  ...Object.entries(quizzes).flatMap(([path, questions]) => {
    const lessonId = QUIZ_PATH.exec(path)?.[1];
    return lessonId && Array.isArray(questions) ? quizCards(lessonId, questions) : [];
  }),
  ...Object.entries(connectionSources).flatMap(([track, cards]) => recallCards(track, cards)),
];
