import type { Exercise, QuizQuestion } from '@/lib/types';

export const questions: QuizQuestion[] = [
  {
    id: 'shapes',
    type: 'order',
    prompt: 'Order these from "controlling for it removes bias" to "controlling for it creates bias" when estimating the total effect of T on Y.',
    items: [
      'A confounder (T ← E → Y)',
      'A variable that only causes T (P → T)',
      'A mediator (T → D → Y)',
      'A collider (T → S ← Y)',
    ],
    explain: 'Controlling for a confounder blocks a backdoor path (removes bias). A cause of T only is harmless for bias (it just costs precision). A mediator blocks part of the effect you want (bias towards the direct effect). A collider opens a path that was closed, creating association out of nothing.',
  },
  {
    id: 'mediator',
    type: 'choice',
    prompt: 'Controlling for engagement and downloads gives 1.0 instead of 1.5. What did adding downloads do?',
    options: [
      { text: 'It removed remaining confounding, so 1.0 is more accurate', correct: false, explain: 'Downloads are caused by the plan; they are not a confounder. There was no confounding left after controlling for engagement.' },
      { text: 'It held fixed part of the plan’s effect: among users with the same downloads, the 1.0 × 0.5 = 0.5 that flows through downloads cannot show up', correct: true, explain: 'Controlling for a mediator answers a different question (the direct effect, 1.0) and leaves out the indirect effect (0.5). For "what does premium do to watch hours?" you want the total, 1.5.' },
      { text: 'It made no difference; 1.0 and 1.5 are within noise', correct: false, explain: 'The explorer computes exact values on infinite data; there is no noise. The difference is systematic.' },
    ],
  },
  {
    id: 'collider',
    type: 'choice',
    prompt: 'An analyst only has data on users who filed at least one support ticket (S). Why can that bias the estimate of the plan’s effect on watch hours, even though nobody "controlled for" anything?',
    options: [
      { text: 'Selecting on S is controlling for S: within ticket-filers, premium users needed fewer watch hours to file a ticket, so a negative link between T and Y appears', correct: true, explain: 'Filtering on a collider (or its consequence) opens the path T → S ← Y. This is collider bias, also called selection bias in the sampling sense.' },
      { text: 'Fewer users means more noise, but no bias', correct: false, explain: 'It is worse than noise: the sample is selected on a common effect of T and Y, which creates a systematic association.' },
      { text: 'Support tickets are a confounder that was left out', correct: false, explain: 'Tickets are caused by T and Y; they come after both and cannot confound.' },
    ],
  },
  {
    id: 'promo',
    type: 'choice',
    prompt: 'Controlling for engagement alone gives 1.5, and adding the promo email (P → T only) still gives 1.5. Is there any downside to adding P?',
    options: [
      { text: 'No bias, but less precision: P explains part of T, so less of T’s variation is left to learn from', correct: true, explain: 'P blocks no path and opens none, so the estimate stays unbiased. But holding P fixed removes the part of T it explains, which widens the confidence interval. (In lesson 9, a variable like P becomes an instrument.)' },
      { text: 'Yes: it creates collider bias', correct: false, explain: 'P is not a collider on any path from T to Y; arrows do not meet head to head at P.' },
      { text: 'Yes: it blocks part of the effect', correct: false, explain: 'P is not on a causal path from T to Y, so it cannot block any of the effect.' },
    ],
  },
  {
    id: 'more-controls',
    type: 'choice',
    prompt: 'A teammate says: "Throw every variable we have into the regression; more controls can only reduce bias." Using the graph, what is the best reply?',
    options: [
      { text: 'Agreed, as long as the sample is large', correct: false, explain: 'Sample size does not fix bias from controlling for mediators or colliders: on infinite data the explorer still shows 1.0 or 0.724 instead of 1.5.' },
      { text: 'Only pre-treatment variables that block backdoor paths belong in; variables caused by the treatment (mediators, colliders and their consequences) create bias', correct: true, explain: 'That is the backdoor criterion. "Control for everything" fails because some variables are consequences of the treatment.' },
      { text: 'Use no controls at all, to be safe', correct: false, explain: 'Without controls the backdoor path through engagement stays open: 2.063 instead of 1.5.' },
    ],
  },
];

export const graphExercise: Exercise = {
  id: 'backdoor-check',
  prompt:
    'Write `is_valid_adjustment(edges, controls, t="T", y="Y")`. `edges` is a list of (parent, child) pairs of a causal graph and `controls` a set of variable names. Return True when the set satisfies the backdoor criterion: it contains no descendant of t, and it blocks every path from t to y that starts with an arrow into t. Use the blocking rules from the lesson (a controlled non-collider blocks a path; a collider blocks it unless the collider or one of its descendants is controlled).',
  starter: `def is_valid_adjustment(edges, controls, t="T", y="Y"):
    return True`,
  hints: [
    'Descendants: start from a node and follow edges parent → child; collect everything you reach.',
    'Enumerate simple paths from t to y ignoring direction, remembering for each step whether the edge pointed forward. A node in the middle is a collider when the edge before it points into it and the edge after it points back into it too.',
  ],
  solution: `def is_valid_adjustment(edges, controls, t="T", y="Y"):
    children = {}
    for a, b in edges:
        children.setdefault(a, []).append(b)

    def descendants(v):
        out, stack = set(), [v]
        while stack:
            for c in children.get(stack.pop(), []):
                if c not in out:
                    out.add(c)
                    stack.append(c)
        return out

    if descendants(t) & set(controls):
        return False

    def paths(at, seen, steps):
        if at == y:
            yield steps
            return
        for a, b in edges:
            nxt, fwd = (b, True) if a == at else (a, False) if b == at else (None, None)
            if nxt is not None and nxt not in seen:
                yield from paths(nxt, seen | {nxt}, steps + [(nxt, fwd)])

    def blocked(steps):
        for i in range(len(steps) - 1):
            v = steps[i][0]
            collider = steps[i][1] and not steps[i + 1][1]
            if collider:
                if v not in controls and not (descendants(v) & set(controls)):
                    return True
            elif v in controls:
                return True
        return False

    return all(blocked(p) for p in paths(t, {t}, []) if not p[0][1])`,
  tests: `_g = [("P", "T"), ("E", "T"), ("E", "Y"), ("T", "D"), ("D", "Y"), ("T", "Y"), ("T", "S"), ("Y", "S")]
assert is_valid_adjustment(_g, {"E"})
assert is_valid_adjustment(_g, {"E", "P"})
assert not is_valid_adjustment(_g, set())
assert not is_valid_adjustment(_g, {"E", "D"})
assert not is_valid_adjustment(_g, {"E", "S"})
_m = [("A", "T"), ("A", "M"), ("B", "M"), ("B", "Y"), ("T", "Y")]
assert is_valid_adjustment(_m, set()), "the path T <- A -> M <- B -> Y is blocked at the collider M"
assert not is_valid_adjustment(_m, {"M"}), "controlling for the collider M opens it"
assert is_valid_adjustment(_m, {"M", "A"})`,
  explanation:
    'This is what tools like DAGitty and DoWhy do for you. The second test graph is the "M-bias" pattern: M looks like a confounder (it is related to both T and Y) but it is a collider of two separate causes, so controlling for it alone creates bias. Pre-treatment does not automatically mean safe.',
};
