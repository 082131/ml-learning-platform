import {
  EASY_BONUS,
  GRADUATING_INTERVAL,
  HARD_FACTOR,
  LAPSE_FACTOR,
  LEARNING_STEPS_MIN,
  MIN_EASE,
  START_EASE,
} from '@/lib/review/schedule';
import s from './Review.module.css';

/** Plain-language explanation of why spaced review works and exactly how this page schedules cards. */
export function HowItWorks() {
  return (
    <section className={s.how} aria-labelledby="how-title">
      <h2 id="how-title" className={s.h2}>
        How spaced review works
      </h2>

      <h3 className={s.h3}>The problem it solves</h3>
      <p>
        When you finish a lesson you understand it, but memory fades fast. Without any reminder, most of the
        details are gone within a few weeks. Rereading the whole lesson fixes that, but it costs an hour, and
        most of that hour goes on things you still remember. What you actually need is a short reminder of each
        idea at the moment you are about to lose it.
      </p>

      <h3 className={s.h3}>The simple idea</h3>
      <p>
        Every time you pull an idea back out of memory, the memory gets stronger and fades more slowly. So the
        best time to review is not “often”: it is “just before you would forget”. Right after a lesson that
        moment comes quickly, so the first gaps are short. Each successful recall pushes the next one further
        away: one day, then a few days, then weeks, then months. A card you keep remembering costs you a few
        seconds a month. A card you forget comes back soon, because that is where the work is needed.
      </p>
      <p>
        Two details make this work. First, you have to <em>retrieve</em> the answer, not just reread it. That is
        why every card asks you to answer before you see anything. Second, the cards are mixed across tracks.
        Switching subjects feels harder than doing ten questions on one topic, and that extra effort is exactly
        what makes the memory last.
      </p>

      <h3 className={s.h3}>Where the cards come from</h3>
      <p>
        <strong>Lesson questions</strong> are the knowledge-check questions from the lessons you have studied.
        A lesson counts as studied once you mark it complete or answer any of its questions. Questions that only
        make sense next to the lesson’s lab or chart (“in the explorer above…”) are left out. The site grades
        these for you, and the choices are shuffled each time so you recall the idea, not the position.
      </p>
      <p>
        <strong>Connection cards</strong> ask how two or more lessons fit together, for example why a technique
        from one lesson is needed to fix a problem from another. A connection card only joins your deck once you
        have studied every lesson it connects. You answer it in your head, compare with the model answer, and
        grade yourself honestly. These are the cards that build the “Ohhh, that’s why” links.
      </p>

      <h3 className={s.h3}>What the four buttons do</h3>
      <p>
        After each card you say how well you remembered it. That answer is the only input the scheduler has, so
        it pays to be honest: grading a lucky guess as Good just means you see the card again later, when you have
        forgotten it.
      </p>
      <ul>
        <li>
          <strong>Again</strong>: you missed it. A wrong answer on a lesson question is always Again. The card goes
          back to short steps today, and its growth rate drops a little so future gaps grow more slowly.
        </li>
        <li>
          <strong>Hard</strong>: you got there, but it took real effort. The gap grows only a little (×{HARD_FACTOR}) and the growth rate drops slightly.
        </li>
        <li>
          <strong>Good</strong>: you remembered it. The gap is multiplied by the card’s growth rate.
        </li>
        <li>
          <strong>Easy</strong>: you knew it instantly. The gap grows by an extra ×{EASY_BONUS}, and the growth rate
          rises so future gaps grow faster too.
        </li>
      </ul>
      <p>Each button shows when the card will come back, so you can see the effect before you choose.</p>

      <h3 className={s.h3}>The numbers, worked through</h3>
      <p>
        A new card first goes through short steps on the same day: you see it again after {LEARNING_STEPS_MIN[0]}{' '}
        minute, then after {LEARNING_STEPS_MIN[1]} minutes. Each Good moves it one step on. After the last step it
        “graduates” with a gap of {GRADUATING_INTERVAL} day. This is why a session can show you the same card two
        or three times: the first recall after a minute is easy, the one after ten minutes is harder, and that
        second, harder recall is what fixes it for tomorrow.
      </p>
      <p>
        From then on, every card has a <strong>growth rate</strong> (Anki calls it “ease”) that starts at{' '}
        {START_EASE}. Answering Good multiplies the gap by it. So a card answered Good every time goes 1 day →
        about 3 days → about 8 days → about 20 days → about 50 days. Five short reviews, a minute each, keep it for
        almost three months. Each Easy adds 0.15 to the growth rate and each Hard takes 0.15 off; it never falls below{' '}
        {MIN_EASE}, so even a difficult card keeps spreading out.
      </p>
      <p>
        If you forget a card that had a 20-day gap, it is not thrown back to the beginning. You did know it for
        a while, so after one 10-minute refresh it returns with half its old gap (×{LAPSE_FACTOR}, here 10 days),
        and its growth rate drops by 0.2. That way a forgotten card is shown more often until it is solid again,
        without losing everything it had earned.
      </p>

      <h3 className={s.h3}>Daily limits, and how this relates to completing lessons</h3>
      <p>
        If you have already finished many lessons, hundreds of cards are waiting. Starting them all at once would
        bury you in reviews a few days later, because every new card brings its own short steps and early gaps.
        So only a set number of new cards start each day (you choose it above). Cards that are already due always
        come first: keeping what you know is worth more than adding more.
      </p>
      <p>
        Completing a lesson and reviewing it measure different things. “Complete” means you worked through the
        lesson once. The review schedule tracks whether you still remember it today. A lesson can be complete
        and still have cards you keep missing; those are the ones worth rereading.
      </p>

      <h3 className={s.h3}>In short</h3>
      <p>
        You study a lesson, its cards join your deck, and you see each card a few times on day one. Every time
        you remember it, the next gap multiplies, so well-known cards fade into the background. Every time you
        forget, the gap shrinks and the card comes back soon. A few minutes a day keeps everything you have
        learned within reach.
      </p>
    </section>
  );
}
