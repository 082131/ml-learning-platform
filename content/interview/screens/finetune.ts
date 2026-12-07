import type { ScreenDef } from '@/lib/interview/types';

// Fine-tuning rounds ask for the bookkeeping and maths around training: steps and early stopping, MinHash
// deduplication, and the KL-regularized policy behind RLHF and DPO.
export const finetuneScreen: ScreenDef = {
  id: 'finetune',
  role: 'finetune',
  title: 'LLM fine-tuning coding screen',
  summary:
    'Three pieces of fine-tuning practice, implemented exactly: run planning with early stopping, MinHash similarity for deduplication, and the closed-form RLHF policy with KL and the DPO margin.',
  minutes: 45,
  passPercent: 70,
  tasks: [
    {
      id: 'scr-ft-early-stop',
      title: 'Plan a run and pick the checkpoint with early stopping',
      domain: 'finetune',
      brief:
        'Interviewers often ask for the bookkeeping around a fine-tuning run.\n\n`steps_per_epoch(examples, micro, accum, gpus)` returns the optimizer steps in one epoch: examples divided by the effective batch (micro × accum × gpus), rounded up.\n\n`early_stop(val_losses, patience, min_delta=0.0)` walks through validation losses in order. A loss counts as an improvement only if it is lower than the best so far by more than `min_delta`; an improvement becomes the new best and resets a counter. Every other evaluation after the first adds 1 to the counter, and training stops at the evaluation where the counter reaches `patience`. Return `(best_index, stop_index)`; if training never stops, `stop_index` is the last index. An empty list raises `ValueError`.',
      starter:
        'import math\n\ndef steps_per_epoch(examples, micro, accum, gpus):\n    raise NotImplementedError\n\ndef early_stop(val_losses, patience, min_delta=0.0):\n    raise NotImplementedError\n',
      solution:
        'import math\n\ndef steps_per_epoch(examples, micro, accum, gpus):\n    return math.ceil(examples / (micro * accum * gpus))\n\ndef early_stop(val_losses, patience, min_delta=0.0):\n    if not val_losses:\n        raise ValueError("no evaluations")\n    best, waited = 0, 0\n    for k in range(1, len(val_losses)):\n        if val_losses[k] < val_losses[best] - min_delta:\n            best, waited = k, 0\n        else:\n            waited += 1\n            if waited == patience:\n                return best, k\n    return best, len(val_losses) - 1\n',
      checks: [
        {
          name: 'Steps per epoch round up',
          points: 10,
          tests:
            'assert steps_per_epoch(2000, 4, 4, 1) == 125\nassert steps_per_epoch(6000, 8, 4, 1) == 188\nassert steps_per_epoch(100, 4, 4, 2) == 4\n',
        },
        {
          name: 'Best checkpoint and stopping point',
          points: 15,
          tests:
            'assert early_stop([2.0, 1.62, 1.41, 1.31, 1.27, 1.26, 1.27, 1.30, 1.34], 2) == (5, 7)\nassert early_stop([2.0, 1.5, 1.2, 1.0], 2) == (3, 3)\nassert early_stop([1.0, 1.1, 1.2, 0.9], 2) == (0, 2)\nassert early_stop([3.0], 2) == (0, 0)\ntry:\n    early_stop([], 2)\n    raise AssertionError("empty input must raise ValueError")\nexcept ValueError:\n    pass\n',
        },
        {
          name: 'Tiny improvements do not reset patience',
          points: 9,
          tests:
            'assert early_stop([1.30, 1.299, 1.298, 1.297], 2, min_delta=0.01) == (0, 2)\nassert early_stop([1.30, 1.25, 1.249, 1.20], 2, min_delta=0.01) == (3, 3)\n',
        },
      ],
    },
    {
      id: 'scr-ft-minhash',
      title: 'Estimate text similarity with MinHash',
      domain: 'finetune',
      brief:
        'Deduplicating millions of training examples needs MinHash. Implement it with a reproducible hash.\n\n`shingles(text, n)`: lowercase, replace characters that are not letters, digits or whitespace with spaces, split into words, and return the set of n-word shingles (fewer than `n` words gives one shingle of all of them; no words gives an empty set).\n\n`signature(shingle_set, k)`: for each seed 0 … k−1, the minimum over the set of `int(hashlib.md5(f"{seed}:{s}".encode()).hexdigest()[:8], 16)`. Return the list of k minimums. An empty set raises `ValueError`.\n\n`estimate(sig_a, sig_b)`: the share of positions where the two signatures are equal. Signatures of different lengths raise `ValueError`.\n\n`jaccard(a, b)`: the exact similarity, for comparison (two empty sets give 1.0).',
      starter:
        'import hashlib\nimport re\n\ndef shingles(text, n):\n    raise NotImplementedError\n\ndef signature(shingle_set, k):\n    raise NotImplementedError\n\ndef estimate(sig_a, sig_b):\n    raise NotImplementedError\n\ndef jaccard(a, b):\n    raise NotImplementedError\n',
      solution:
        'import hashlib\nimport re\n\ndef shingles(text, n):\n    words = re.sub(r"[^a-z0-9\\s]", " ", text.lower()).split()\n    if not words:\n        return set()\n    if len(words) < n:\n        return {" ".join(words)}\n    return {" ".join(words[i:i + n]) for i in range(len(words) - n + 1)}\n\ndef signature(shingle_set, k):\n    if not shingle_set:\n        raise ValueError("empty set")\n    return [min(int(hashlib.md5(f"{seed}:{s}".encode()).hexdigest()[:8], 16) for s in shingle_set) for seed in range(k)]\n\ndef estimate(sig_a, sig_b):\n    if len(sig_a) != len(sig_b):\n        raise ValueError("signature lengths differ")\n    return sum(x == y for x, y in zip(sig_a, sig_b)) / len(sig_a)\n\ndef jaccard(a, b):\n    if not a and not b:\n        return 1.0\n    return len(a & b) / len(a | b)\n',
      checks: [
        {
          name: 'Shingles and exact Jaccard',
          points: 8,
          tests:
            '_a = shingles("How do I reset my password? Open Settings, choose Security, then click Reset password.", 3)\n_b = shingles("How can I reset my password? Open Settings, pick Security, then click Reset password.", 3)\nassert "reset my password" in _a and len(_a) == 12\nassert abs(jaccard(_a, _b) - 7 / 17) < 1e-12\nassert shingles("Hi!", 3) == {"hi"} and jaccard(set(), set()) == 1.0\n',
        },
        {
          name: 'Signatures are reproducible minimums',
          points: 12,
          tests:
            'import hashlib as _h\n_s = {"a b c", "b c d"}\n_sig = signature(_s, 4)\nassert len(_sig) == 4\nassert _sig[0] == min(int(_h.md5(f"0:{x}".encode()).hexdigest()[:8], 16) for x in _s)\nassert signature(_s, 4) == _sig and signature({"b c d", "a b c"}, 4) == _sig\ntry:\n    signature(set(), 4)\n    raise AssertionError("empty set must raise ValueError")\nexcept ValueError:\n    pass\n',
        },
        {
          name: 'The estimate tracks Jaccard similarity',
          points: 13,
          tests:
            '_a = shingles("How do I reset my password? Open Settings, choose Security, then click Reset password.", 3)\n_b = shingles("How can I reset my password? Open Settings, pick Security, then click Reset password.", 3)\n_c = shingles("How do I change my billing address? Go to Billing and edit the address on file.", 3)\nassert abs(estimate(signature(_a, 128), signature(_b, 128)) - 0.40) < 0.005\nassert estimate(signature(_a, 64), signature(_a, 64)) == 1.0\nassert estimate(signature(_a, 128), signature(_c, 128)) < 0.1\ntry:\n    estimate([1, 2], [1])\n    raise AssertionError("different lengths must raise ValueError")\nexcept ValueError:\n    pass\n',
        },
      ],
    },
    {
      id: 'scr-ft-kl',
      title: 'The KL-regularized policy behind RLHF and DPO',
      domain: 'finetune',
      brief:
        'For a fixed set of candidate answers, RLHF\'s objective "expected reward − β·KL(π ‖ π_ref)" has a closed-form optimum. Implement it and the quantities around it.\n\n`optimal_policy(ref, rewards, beta)`: weight each answer by ref[i] · exp(rewards[i] / beta) and normalize. Subtract the largest reward inside the exponent so that small β does not overflow.\n\n`kl(p, q)`: KL divergence in nats, Σ p_i ln(p_i / q_i), skipping terms with p_i = 0.\n\n`objective(policy, ref, rewards, beta)`: expected reward under `policy` minus beta × kl(policy, ref).\n\n`dpo_margin(pol_w, pol_l, ref_w, ref_l, beta)`: β(pol_w − ref_w) − β(pol_l − ref_l) for summed log-probabilities.',
      starter:
        'import math\n\ndef optimal_policy(ref, rewards, beta):\n    raise NotImplementedError\n\ndef kl(p, q):\n    raise NotImplementedError\n\ndef objective(policy, ref, rewards, beta):\n    raise NotImplementedError\n\ndef dpo_margin(pol_w, pol_l, ref_w, ref_l, beta):\n    raise NotImplementedError\n',
      solution:
        'import math\n\ndef optimal_policy(ref, rewards, beta):\n    top = max(rewards)\n    w = [p * math.exp((r - top) / beta) for p, r in zip(ref, rewards)]\n    z = sum(w)\n    return [x / z for x in w]\n\ndef kl(p, q):\n    return sum(pi * math.log(pi / qi) for pi, qi in zip(p, q) if pi > 0)\n\ndef objective(policy, ref, rewards, beta):\n    return sum(p * r for p, r in zip(policy, rewards)) - beta * kl(policy, ref)\n\ndef dpo_margin(pol_w, pol_l, ref_w, ref_l, beta):\n    return beta * (pol_w - ref_w) - beta * (pol_l - ref_l)\n',
      checks: [
        {
          name: 'Optimal policy for several β',
          points: 12,
          tests:
            '_ref, _rw = [0.3, 0.4, 0.1, 0.2], [2.0, 1.0, 2.6, -1.5]\nassert [round(x, 3) for x in optimal_policy(_ref, _rw, 1)] == [0.472, 0.232, 0.287, 0.01]\nassert optimal_policy(_ref, _rw, 0.1)[2] > 0.99, "small beta piles onto the top reward"\nassert abs(optimal_policy(_ref, _rw, 1000)[1] - 0.4) < 1e-3, "large beta stays at the reference"\nassert optimal_policy([0.5, 0.5], [0.0, 900.0], 0.001)[1] == 1.0\n',
        },
        {
          name: 'KL divergence and the objective',
          points: 13,
          tests:
            'import math as _m\n_ref, _rw = [0.3, 0.4, 0.1, 0.2], [2.0, 1.0, 2.6, -1.5]\nassert kl(_ref, _ref) == 0\nassert abs(kl([1.0, 0.0], [0.5, 0.5]) - _m.log(2)) < 1e-12\n_p = optimal_policy(_ref, _rw, 1)\nassert abs(kl(_p, _ref) - 0.36) < 0.01\nassert objective(_p, _ref, _rw, 1) >= objective(_ref, _ref, _rw, 1), "the optimum beats staying at the reference"\nassert objective(_p, _ref, _rw, 1) >= objective([0, 0, 1, 0], _ref, _rw, 1), "and beats chasing the top reward"\n',
        },
        {
          name: 'DPO margin from four log-probabilities',
          points: 8,
          tests:
            'assert abs(dpo_margin(-40, -46, -42, -44, 0.1) - 0.4) < 1e-12\nassert dpo_margin(-42, -44, -42, -44, 0.5) == 0\nassert abs(dpo_margin(-50, -58, -42, -44, 0.1) - 0.6) < 1e-12\n',
        },
      ],
    },
  ],
};
