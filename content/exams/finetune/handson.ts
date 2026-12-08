import type { HandsOnTask } from '@/lib/exam/types';

// Hands-on part of the LLM fine-tuning exam: 5 tasks, 100 points. Standard-library Python only, so every task runs in
// the browser. Every solution passes all its checks and every starter fails them (content/exams/exams-python.test.ts).
// The expected numbers match src/lib/finetune (unit-tested) and the lessons.

export const tasks: HandsOnTask[] = [
  {
    id: 'finetune-h1',
    title: 'Loss, perplexity and a cosine learning-rate schedule',
    domain: 'pretraining',
    brief:
      'Implement two small tools every training run relies on, with the standard library only.\n\n`sequence_stats(probs)` takes the probabilities a model gave to the correct token at each position (each in (0, 1]) and returns a dict with `mean_loss` (average of −ln p, in nats), `perplexity` (e raised to the mean loss) and `bits` (mean loss divided by ln 2). An empty list raises `ValueError`.\n\n`lr_at(step, peak, warmup, total, min_ratio=0.1)` returns the learning rate at an optimizer step: a linear warmup from 0 at step 0 to `peak` at step `warmup`, then a cosine decay from `peak` to `peak * min_ratio` at step `total`. Steps after `total` stay at the floor. With `warmup = 0` the schedule starts at the peak.\n\n`effective_tokens(micro, accum, gpus, seq_len)` returns the number of tokens in one optimizer step.',
    starter:
      'import math\n\ndef sequence_stats(probs):\n    raise NotImplementedError\n\ndef lr_at(step, peak, warmup, total, min_ratio=0.1):\n    raise NotImplementedError\n\ndef effective_tokens(micro, accum, gpus, seq_len):\n    raise NotImplementedError\n',
    solution:
      'import math\n\ndef sequence_stats(probs):\n    if not probs:\n        raise ValueError("no positions")\n    mean = sum(-math.log(p) for p in probs) / len(probs)\n    return {"mean_loss": mean, "perplexity": math.exp(mean), "bits": mean / math.log(2)}\n\ndef lr_at(step, peak, warmup, total, min_ratio=0.1):\n    if warmup > 0 and step < warmup:\n        return peak * step / warmup\n    floor = peak * min_ratio\n    if step >= total:\n        return floor\n    progress = (step - warmup) / (total - warmup)\n    return floor + (peak - floor) * 0.5 * (1 + math.cos(math.pi * progress))\n\ndef effective_tokens(micro, accum, gpus, seq_len):\n    return micro * accum * gpus * seq_len\n',
    checks: [
      {
        name: 'Loss, perplexity and bits',
        points: 8,
        tests:
          'import math as _m\n_s = sequence_stats([0.5, 0.25, 1.0])\nassert abs(_s["mean_loss"] - (_m.log(2) + _m.log(4)) / 3) < 1e-12\nassert abs(_s["perplexity"] - 2.0) < 1e-12, "mean loss ln 2 gives perplexity 2"\nassert abs(_s["bits"] - 1.0) < 1e-12\nassert sequence_stats([1.0])["mean_loss"] == 0\ntry:\n    sequence_stats([])\n    raise AssertionError("empty input must raise ValueError")\nexcept ValueError:\n    pass\n',
      },
      {
        name: 'Warmup, cosine decay and the floor',
        points: 8,
        tests:
          'assert lr_at(0, 2e-4, 30, 1000) == 0\nassert abs(lr_at(15, 2e-4, 30, 1000) - 1e-4) < 1e-15\nassert abs(lr_at(30, 2e-4, 30, 1000) - 2e-4) < 1e-15\nassert abs(lr_at(515, 2e-4, 30, 1000) - 1.1e-4) < 1e-12, "halfway through the decay"\nassert abs(lr_at(1000, 2e-4, 30, 1000) - 2e-5) < 1e-15\nassert abs(lr_at(5000, 2e-4, 30, 1000) - 2e-5) < 1e-15\nassert abs(lr_at(0, 1e-3, 0, 100, 0.0) - 1e-3) < 1e-15, "no warmup starts at the peak"\n',
      },
      {
        name: 'Tokens per optimizer step',
        points: 4,
        tests:
          'assert effective_tokens(4, 8, 2, 2048) == 131072\nassert effective_tokens(1, 16, 1, 4096) == 65536\n',
      },
    ],
  },
  {
    id: 'finetune-h2',
    title: 'Labels for assistant-only loss, and packing',
    domain: 'data',
    brief:
      'Build the label row for a ChatML conversation and pack examples into fixed-length rows.\n\n`build_labels(messages)`: each message is a dict with `role` and `tokens` (a list of already tokenized strings). Its rendered tokens are `["<|im_start|>", role, "\\n"] + tokens + ["<|im_end|>", "\\n"]`. Return `(rendered, labels)` where `rendered` is the flat token list and `labels` has one entry per token: the token itself for an assistant message\'s content tokens and its `<|im_end|>`, and `-100` everywhere else (headers, the trailing newline, all system and user tokens).\n\n`pack(lengths, max_len)`: best-fit decreasing. Truncate each length to `max_len`, sort longest first, and place each into the existing row with the least remaining space that still fits it; open a new row only if none fits. Return `(rows, truncated_tokens)` where `rows` is a list of lists of the (truncated) lengths in the order they were placed, and `truncated_tokens` is the total number of tokens cut.\n\n`useful_share(rows, max_len)` returns the fraction of row capacity holding real tokens.',
    starter:
      'def build_labels(messages):\n    raise NotImplementedError\n\ndef pack(lengths, max_len):\n    raise NotImplementedError\n\ndef useful_share(rows, max_len):\n    raise NotImplementedError\n',
    solution:
      'def build_labels(messages):\n    rendered, labels = [], []\n    for m in messages:\n        reply = m["role"] == "assistant"\n        head = ["<|im_start|>", m["role"], "\\n"]\n        body = list(m["tokens"]) + ["<|im_end|>"]\n        rendered += head + body + ["\\n"]\n        labels += [-100] * 3 + [t if reply else -100 for t in body] + [-100]\n    return rendered, labels\n\ndef pack(lengths, max_len):\n    cut = sum(max(0, n - max_len) for n in lengths)\n    rows, free = [], []\n    for n in sorted((min(n, max_len) for n in lengths), reverse=True):\n        best = None\n        for i, f in enumerate(free):\n            if f >= n and (best is None or f < free[best]):\n                best = i\n        if best is None:\n            rows.append([n])\n            free.append(max_len - n)\n        else:\n            rows[best].append(n)\n            free[best] -= n\n    return rows, cut\n\ndef useful_share(rows, max_len):\n    return sum(sum(r) for r in rows) / (len(rows) * max_len)\n',
    checks: [
      {
        name: 'Assistant content and end tokens are trained, nothing else',
        points: 10,
        tests:
          '_r, _l = build_labels([\n    {"role": "system", "tokens": ["Be", "brief", "."]},\n    {"role": "user", "tokens": ["Hi", "?"]},\n    {"role": "assistant", "tokens": ["Hello", "."]},\n])\nassert len(_r) == len(_l) == 22\nassert _r[-7:] == ["<|im_start|>", "assistant", "\\n", "Hello", ".", "<|im_end|>", "\\n"]\nassert [x for x in _l if x != -100] == ["Hello", ".", "<|im_end|>"]\nassert _l[-1] == -100, "the trailing newline is not trained"\n_r2, _l2 = build_labels([{"role": "user", "tokens": ["a"]}, {"role": "assistant", "tokens": ["b"]}, {"role": "user", "tokens": ["c"]}, {"role": "assistant", "tokens": ["d", "e"]}])\nassert [x for x in _l2 if x != -100] == ["b", "<|im_end|>", "d", "e", "<|im_end|>"], "every assistant turn is trained"\n',
      },
      {
        name: 'Best-fit decreasing packing with truncation',
        points: 7,
        tests:
          '_rows, _cut = pack([180, 420, 95, 760, 310, 150, 980, 240, 60, 510, 330, 205], 1024)\nassert len(_rows) == 5 and _cut == 0\nassert all(sum(r) <= 1024 for r in _rows)\nassert sorted(x for r in _rows for x in r) == sorted([180, 420, 95, 760, 310, 150, 980, 240, 60, 510, 330, 205])\nassert _rows[0][0] == 980, "longest first"\n_rows2, _cut2 = pack([2600, 1500, 300], 1024)\nassert _cut2 == 1576+476 and len(_rows2) == 3\nassert pack([600, 500, 400], 1000) == ([[600, 400], [500]], 0), "best fit, not first fit order"\n',
      },
      {
        name: 'Useful share of the compute',
        points: 3,
        tests:
          'assert abs(useful_share([[1000], [24]], 1024) - 1024 / 2048) < 1e-12\n_rows, _ = pack([180, 420, 95, 760, 310, 150, 980, 240, 60, 510, 330, 205], 1024)\nassert abs(useful_share(_rows, 1024) - 4240 / 5120) < 1e-12\n',
      },
    ],
  },
  {
    id: 'finetune-h3',
    title: 'Near-duplicate removal and a contamination check',
    domain: 'data',
    brief:
      'Clean a small instruction dataset before training.\n\n`shingles(text, n)`: lowercase, replace every character that is not a letter, digit or whitespace with a space, split into words, and return the set of n-word shingles joined by single spaces. A text with fewer than `n` words (but at least one) gives one shingle of all its words; an empty text gives an empty set.\n\n`jaccard(a, b)`: shared over all distinct shingles; two empty sets have similarity 1.\n\n`dedup(texts, n, threshold)`: walk through `texts` in order and keep a text only if its Jaccard similarity with every text already kept is below `threshold`. Return the list of kept indices.\n\n`contaminated(train, test, n)`: return the sorted indices of training texts that share at least one n-word shingle with any test text. Only texts with at least `n` words can match.',
    starter:
      'import re\n\ndef shingles(text, n):\n    raise NotImplementedError\n\ndef jaccard(a, b):\n    raise NotImplementedError\n\ndef dedup(texts, n, threshold):\n    raise NotImplementedError\n\ndef contaminated(train, test, n):\n    raise NotImplementedError\n',
    solution:
      'import re\n\ndef shingles(text, n):\n    words = re.sub(r"[^a-z0-9\\s]", " ", text.lower()).split()\n    if not words:\n        return set()\n    if len(words) < n:\n        return {" ".join(words)}\n    return {" ".join(words[i:i + n]) for i in range(len(words) - n + 1)}\n\ndef jaccard(a, b):\n    if not a and not b:\n        return 1.0\n    return len(a & b) / len(a | b)\n\ndef dedup(texts, n, threshold):\n    kept = []\n    for i, t in enumerate(texts):\n        s = shingles(t, n)\n        if all(jaccard(s, shingles(texts[k], n)) < threshold for k in kept):\n            kept.append(i)\n    return kept\n\ndef contaminated(train, test, n):\n    def grams(t):\n        words = re.sub(r"[^a-z0-9\\s]", " ", t.lower()).split()\n        return {" ".join(words[i:i + n]) for i in range(len(words) - n + 1)}\n    test_grams = set()\n    for t in test:\n        test_grams |= grams(t)\n    return [i for i, t in enumerate(train) if grams(t) & test_grams]\n',
    checks: [
      {
        name: 'Normalized shingles and Jaccard similarity',
        points: 6,
        tests:
          'assert shingles("Reset your password!", 2) == {"reset your", "your password"}\nassert shingles("Hi", 3) == {"hi"} and shingles("", 3) == set()\nassert abs(jaccard({"a", "b", "c", "d"}, {"c", "d", "e"}) - 0.4) < 1e-12\nassert jaccard(set(), set()) == 1.0\n',
      },
      {
        name: 'Near-duplicates removed in order',
        points: 7,
        tests:
          '_docs = [\n    "How do I reset my password? Open Settings, choose Security, then click Reset password.",\n    "how do i reset my password open settings choose security then click reset password",\n    "How do I change my billing address? Go to Billing and edit the address on file.",\n    "How do I update my billing address? Go to Billing and edit the address on file.",\n    "How can I export my data? Open Settings, choose Privacy, then click Export data.",\n]\nassert dedup(_docs, 3, 0.5) == [0, 2, 4]\nassert dedup(_docs, 3, 1.0) == [0, 2, 3, 4], "only exact copies after normalizing reach 1.0"\n',
      },
      {
        name: 'Training items that overlap the test set',
        points: 7,
        tests:
          '_train = [\n    "How can I export my data? Open Settings, choose Privacy, then click Export data.",\n    "Why was I charged twice this month on my card?",\n    "Where can I download my invoices for last year?",\n]\n_test = ["how can i export my data open settings choose privacy then click export data"]\nassert contaminated(_train, _test, 8) == [0]\nassert contaminated(_train, ["why was I charged twice"], 8) == [], "short test items cannot match 8-grams"\nassert contaminated(_train, ["why was I charged twice"], 4) == [1]\n',
      },
    ],
  },
  {
    id: 'finetune-h4',
    title: 'LoRA parameter counts and training memory',
    domain: 'peft',
    brief:
      'Estimate what a LoRA or QLoRA run trains and how much GPU memory it needs.\n\nA model is described by a dict with `hidden`, `layers`, `mlp`, `kv_dim` (output width of k and v), `vocab` and `params` (total parameters). Each block has these linear layers (in → out): `q_proj` hidden→hidden, `k_proj` hidden→kv_dim, `v_proj` hidden→kv_dim, `o_proj` hidden→hidden, `gate_proj` hidden→mlp, `up_proj` hidden→mlp, `down_proj` mlp→hidden.\n\n`lora_params(model, r, targets)` returns the trainable LoRA numbers over all layers: r × (in + out) for each targeted matrix. `targets` is a list of names or the string `"all-linear"` (all seven).\n\n`train_memory(model, method, r, seq_len, batch, checkpointing)` returns total bytes as a float: weights + gradients + optimizer + activations + logits, where\n- `"full"`: 16 bytes per parameter;\n- `"lora"`: 2 bytes per frozen parameter plus 16 per adapter parameter (all-linear);\n- `"qlora"`: 4.127 / 8 bytes per frozen parameter plus 16 per adapter parameter (all-linear);\n- activations: 34 × seq_len × batch × hidden bytes per layer, or with checkpointing 2 × seq_len × batch × hidden per layer plus one full layer (34 × …);\n- logits: seq_len × batch × vocab × 4 bytes.',
    starter:
      'def lora_params(model, r, targets):\n    raise NotImplementedError\n\ndef train_memory(model, method, r, seq_len, batch, checkpointing):\n    raise NotImplementedError\n',
    solution:
      'def _linears(m):\n    d = m["hidden"]\n    return {"q_proj": (d, d), "k_proj": (d, m["kv_dim"]), "v_proj": (d, m["kv_dim"]), "o_proj": (d, d),\n            "gate_proj": (d, m["mlp"]), "up_proj": (d, m["mlp"]), "down_proj": (m["mlp"], d)}\n\ndef lora_params(model, r, targets):\n    shapes = _linears(model)\n    names = list(shapes) if targets == "all-linear" else targets\n    return model["layers"] * sum(r * (shapes[n][0] + shapes[n][1]) for n in names)\n\ndef train_memory(model, method, r, seq_len, batch, checkpointing):\n    n, h, L = model["params"], model["hidden"], model["layers"]\n    per_layer = 34 * seq_len * batch * h\n    acts = L * 2 * seq_len * batch * h + per_layer if checkpointing else L * per_layer\n    logits = seq_len * batch * model["vocab"] * 4\n    if method == "full":\n        state = 16 * n\n    else:\n        base = 2 if method == "lora" else 4.127 / 8\n        state = base * n + 16 * lora_params(model, r, "all-linear")\n    return float(state + acts + logits)\n',
    checks: [
      {
        name: 'LoRA parameter counts for an 8B shape',
        points: 8,
        tests:
          '_m8 = {"hidden": 4096, "layers": 32, "mlp": 14336, "kv_dim": 1024, "vocab": 128256, "params": 8.03e9}\nassert lora_params(_m8, 16, "all-linear") == 41943040\nassert lora_params(_m8, 16, ["q_proj", "v_proj"]) == 6815744\nassert lora_params(_m8, 8, ["q_proj"]) == 32 * 8 * 8192\n',
      },
      {
        name: 'Memory for full fine-tuning, LoRA and QLoRA',
        points: 9,
        tests:
          '_m8 = {"hidden": 4096, "layers": 32, "mlp": 14336, "kv_dim": 1024, "vocab": 128256, "params": 8.03e9}\nassert abs(train_memory(_m8, "full", 16, 2048, 1, True) / 1e9 - 130.35) < 0.01\nassert abs(train_memory(_m8, "lora", 16, 2048, 1, True) / 1e9 - 18.60) < 0.01\nassert abs(train_memory(_m8, "qlora", 16, 2048, 1, True) / 1e9 - 6.69) < 0.01\n',
      },
      {
        name: 'Checkpointing and micro batch change only activations and logits',
        points: 3,
        tests:
          '_m8 = {"hidden": 4096, "layers": 32, "mlp": 14336, "kv_dim": 1024, "vocab": 128256, "params": 8.03e9}\nassert abs(train_memory(_m8, "lora", 16, 2048, 1, False) / 1e9 - 26.91) < 0.01\nassert abs(train_memory(_m8, "lora", 16, 2048, 4, True) / 1e9 - 24.22) < 0.01\n',
      },
    ],
  },
  {
    id: 'finetune-h5',
    title: 'DPO loss and a win-rate verdict',
    domain: 'alignment',
    brief:
      'Compute the numbers that decide a preference-tuned release.\n\n`dpo(pol_w, pol_l, ref_w, ref_l, beta)` takes summed log-probabilities of the chosen (w) and rejected (l) answers under the policy and the frozen reference. Return a dict with `reward_w` = β(pol_w − ref_w), `reward_l` = β(pol_l − ref_l), `margin` = reward_w − reward_l, `loss` = −ln σ(margin) computed without overflow for large negative margins, and `weight` = σ(−margin).\n\n`win_rate(wins, losses, ties, z=1.96)` returns `(rate, low, high, verdict)`: rate = (wins + ties/2) / n, the Wilson interval for that many successes out of n, and verdict `"better"` if low > 0.5, `"worse"` if high < 0.5, else `"unclear"`. With n = 0 return `(0.0, 0.0, 1.0, "unclear")`.\n\n`bradley_terry(r_chosen, r_rejected)` returns the probability that the chosen answer is preferred.',
    starter:
      'import math\n\ndef dpo(pol_w, pol_l, ref_w, ref_l, beta):\n    raise NotImplementedError\n\ndef win_rate(wins, losses, ties, z=1.96):\n    raise NotImplementedError\n\ndef bradley_terry(r_chosen, r_rejected):\n    raise NotImplementedError\n',
    solution:
      'import math\n\ndef _log_sigmoid(x):\n    return -math.log1p(math.exp(-x)) if x >= 0 else x - math.log1p(math.exp(x))\n\ndef dpo(pol_w, pol_l, ref_w, ref_l, beta):\n    rw, rl = beta * (pol_w - ref_w), beta * (pol_l - ref_l)\n    m = rw - rl\n    return {"reward_w": rw, "reward_l": rl, "margin": m, "loss": -_log_sigmoid(m), "weight": math.exp(_log_sigmoid(-m))}\n\ndef win_rate(wins, losses, ties, z=1.96):\n    n = wins + losses + ties\n    if n == 0:\n        return 0.0, 0.0, 1.0, "unclear"\n    p = (wins + ties / 2) / n\n    d = 1 + z * z / n\n    c = (p + z * z / (2 * n)) / d\n    h = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d\n    low, high = c - h, c + h\n    verdict = "better" if low > 0.5 else "worse" if high < 0.5 else "unclear"\n    return p, low, high, verdict\n\ndef bradley_terry(r_chosen, r_rejected):\n    return math.exp(_log_sigmoid(r_chosen - r_rejected))\n',
    checks: [
      {
        name: 'DPO rewards, margin, loss and weight',
        points: 8,
        tests:
          'import math as _m\n_d = dpo(-40, -46, -42, -44, 0.1)\nassert abs(_d["reward_w"] - 0.2) < 1e-12 and abs(_d["reward_l"] + 0.2) < 1e-12\nassert abs(_d["margin"] - 0.4) < 1e-12 and abs(_d["loss"] - 0.5130152524) < 1e-9\nassert abs(_d["weight"] - 0.4013123399) < 1e-9\nassert abs(dpo(-42, -44, -42, -44, 0.5)["loss"] - _m.log(2)) < 1e-12, "step 0 loss is ln 2"\n_big = dpo(-100, -20, -20, -100, 10)\nassert abs(_big["loss"] - 1600) < 1e-9, "no overflow for a large negative margin"\n',
      },
      {
        name: 'Win rate with a Wilson interval and a verdict',
        points: 8,
        tests:
          '_r, _lo, _hi, _v = win_rate(58, 32, 10)\nassert abs(_r - 0.63) < 1e-12 and abs(_lo - 0.5322) < 1e-3 and abs(_hi - 0.7182) < 1e-3 and _v == "better"\nassert win_rate(29, 16, 5)[3] == "unclear"\nassert win_rate(10, 40, 0)[3] == "worse"\nassert win_rate(0, 0, 0) == (0.0, 0.0, 1.0, "unclear")\n',
      },
      {
        name: 'Bradley-Terry preference probability',
        points: 4,
        tests:
          'assert abs(bradley_terry(1.5, 0.5) - 0.7310585786) < 1e-9\nassert abs(bradley_terry(11.5, 10.5) - bradley_terry(1.5, 0.5)) < 1e-12, "only the difference matters"\nassert bradley_terry(-800, 0) >= 0.0\n',
      },
    ],
  },
];
