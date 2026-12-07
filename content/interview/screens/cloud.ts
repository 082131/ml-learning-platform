import type { ScreenDef } from '@/lib/interview/types';

// Cloud rounds ask for small, exact pieces of cloud plumbing: a multipart upload planner, a target-tracking
// autoscaler and a lifecycle-rule simulator, each with the real service limits or behaviour.
export const cloudScreen: ScreenDef = {
  id: 'cloud',
  role: 'cloud',
  title: 'Cloud for ML coding screen',
  summary:
    'Three pieces of cloud plumbing an ML platform engineer writes or debugs: a multipart upload planner within S3’s part limits, a target-tracking autoscaler with cooldowns, and a bucket lifecycle-rule simulator that prices the result.',
  minutes: 45,
  passPercent: 70,
  tasks: [
    {
      id: 'scr-cloud-multipart',
      title: "Plan a multipart upload of a checkpoint",
      domain: 'cloud',
      brief: `Large checkpoints go to object storage in parts. S3's limits: every part except the last is at least 5 MiB and at most 5 GiB, and an upload has at most 10,000 parts (MiB = 1024 × 1024 bytes).

\`part_size(total_bytes, preferred=8 * MIB)\` returns the part size to use: start from \`max(5 MiB, preferred)\` and double it until the object needs at most 10,000 parts, never above 5 GiB. Raise \`ValueError\` if the object is larger than 10,000 parts of 5 GiB.

\`plan_parts(total_bytes, preferred=8 * MIB)\` returns a list of \`(part_number, first_byte, last_byte)\` with part numbers from 1 and inclusive byte ranges covering the object exactly. Raise \`ValueError\` for an empty object.

\`resume(parts, uploaded)\` returns the parts whose numbers are not in \`uploaded\`, in order, so an interrupted upload continues where it stopped.`,
      starter: `MIB = 1024 * 1024

def part_size(total_bytes, preferred=8 * MIB):
    return preferred

def plan_parts(total_bytes, preferred=8 * MIB):
    return [(1, 0, total_bytes - 1)]

def resume(parts, uploaded):
    return parts
`,
      solution: `MIB = 1024 * 1024
MIN_PART, MAX_PART, MAX_PARTS = 5 * MIB, 5 * 1024 * MIB, 10_000

def part_size(total_bytes, preferred=8 * MIB):
    if total_bytes > MAX_PART * MAX_PARTS:
        raise ValueError("object too large for a multipart upload")
    size = max(MIN_PART, preferred)
    while -(-total_bytes // size) > MAX_PARTS:
        size *= 2
    return min(size, MAX_PART)

def plan_parts(total_bytes, preferred=8 * MIB):
    if total_bytes <= 0:
        raise ValueError("nothing to upload")
    size = part_size(total_bytes, preferred)
    parts, start, n = [], 0, 1
    while start < total_bytes:
        end = min(start + size, total_bytes)
        parts.append((n, start, end - 1))
        start, n = end, n + 1
    return parts

def resume(parts, uploaded):
    done = set(uploaded)
    return [p for p in parts if p[0] not in done]
`,
      checks: [
        { name: "Part size respects the limits", points: 12, tests: `MIB = 1024 * 1024
assert part_size(100 * MIB) == 8 * MIB
assert part_size(100 * 1024 * MIB) == 16 * MIB, "100 GiB in 8 MiB parts would need 12,800 parts"
assert part_size(500 * 1024 ** 3) == 64 * MIB
assert part_size(100 * MIB, preferred=1 * MIB) == 5 * MIB, "parts are at least 5 MiB"
try:
    part_size(5 * 1024 ** 3 * 10_000 + 1)
except ValueError:
    pass
else:
    raise AssertionError("too large for 10,000 parts of 5 GiB")
` },
        { name: "Byte ranges cover the object exactly", points: 12, tests: `MIB = 1024 * 1024
assert plan_parts(20 * MIB) == [(1, 0, 8 * MIB - 1), (2, 8 * MIB, 16 * MIB - 1), (3, 16 * MIB, 20 * MIB - 1)]
_p = plan_parts(500 * 1024 ** 3)
assert len(_p) == 8000 and _p[-1][2] == 500 * 1024 ** 3 - 1
assert all(b[1] == a[2] + 1 for a, b in zip(_p, _p[1:]))
try:
    plan_parts(0)
except ValueError:
    pass
else:
    raise AssertionError("an empty object cannot be planned")
` },
        { name: "Resume skips uploaded parts", points: 9, tests: `MIB = 1024 * 1024
_p = plan_parts(20 * MIB)
assert resume(_p, [1, 3]) == [(2, 8 * MIB, 16 * MIB - 1)]
assert resume(_p, []) == _p and resume(_p, {1, 2, 3}) == []
` },
      ],
    },
    {
      id: 'scr-cloud-autoscale',
      title: "Simulate a target-tracking autoscaler",
      domain: 'cloud',
      brief: `Endpoints scale on a metric such as requests per second per instance.

\`desired(current, metric, target, min_n, max_n)\` returns the instance count target tracking would choose: \`ceil(current × metric / target)\`, clamped to \`[min_n, max_n]\`.

\`simulate(samples, target, min_n, max_n, start, cooldown_out, cooldown_in)\` runs the autoscaler over \`samples\`, a list of \`(time_seconds, total_load)\`. At each sample the metric is \`total_load / n\` for the current count \`n\`. Scale out to the desired count if at least \`cooldown_out\` seconds have passed since the last scale-out (or there was none). Scale in only if at least \`cooldown_in\` seconds have passed since both the last scale-in and the last scale-out. Return a list of \`(time, n)\` after each sample.`,
      starter: `import math

def desired(current, metric, target, min_n, max_n):
    return current

def simulate(samples, target, min_n, max_n, start, cooldown_out, cooldown_in):
    return [(t, start) for t, _ in samples]
`,
      solution: `import math

def desired(current, metric, target, min_n, max_n):
    want = math.ceil(current * metric / target - 1e-9)
    return max(min_n, min(max_n, want))

def simulate(samples, target, min_n, max_n, start, cooldown_out, cooldown_in):
    n, last_out, last_in, history = start, None, None, []
    for t, load in samples:
        metric = load / n
        want = desired(n, metric, target, min_n, max_n)
        if want > n and (last_out is None or t - last_out >= cooldown_out):
            n, last_out = want, t
        elif want < n and (last_in is None or t - last_in >= cooldown_in) and (last_out is None or t - last_out >= cooldown_in):
            n, last_in = want, t
        history.append((t, n))
    return history
`,
      checks: [
        { name: "Desired count from the metric", points: 11, tests: `assert desired(4, 90, 60, 1, 10) == 6
assert desired(4, 30, 60, 1, 10) == 2
assert desired(2, 60, 60, 1, 10) == 2, "exactly on target: no change"
assert desired(10, 200, 60, 2, 8) == 8, "clamped to the maximum"
assert desired(3, 1, 60, 2, 8) == 2, "clamped to the minimum"
` },
        { name: "Scale out fast, respecting the cooldown", points: 12, tests: `_h = simulate([(0, 300), (60, 300), (120, 600), (180, 600)], 60, 2, 20, 2, 120, 300)
assert _h == [(0, 5), (60, 5), (120, 10), (180, 10)], _h
_h = simulate([(0, 300), (60, 900)], 60, 2, 20, 2, 120, 300)
assert _h == [(0, 5), (60, 5)], "the second scale-out waits for the cooldown"
` },
        { name: "Scale in slowly", points: 10, tests: `_h = simulate([(0, 300), (60, 100), (300, 100), (400, 100)], 60, 2, 20, 2, 120, 300)
assert _h == [(0, 5), (60, 5), (300, 2), (400, 2)], _h
_h = simulate([(0, 120), (100, 600), (200, 60), (500, 60)], 60, 1, 20, 2, 60, 300)
assert _h == [(0, 2), (100, 10), (200, 10), (500, 1)], _h
` },
      ],
    },
    {
      id: 'scr-cloud-lifecycle',
      title: "Apply bucket lifecycle rules",
      domain: 'cloud',
      brief: `Simulate a bucket's lifecycle rules for one day and price the result.

Each object is a dict with \`id\`, \`key\`, \`created\` (day number), \`class\` (storage class) and \`gb\`; noncurrent versions also have \`current: False\` and \`noncurrent_since\` (day number). Each rule has a \`prefix\` and any of: \`expire_days\` (delete current objects at least that old), \`transition_days\` with \`transition_class\` (move current STANDARD objects at least that old), and \`noncurrent_days\` (delete noncurrent versions noncurrent for at least that many days).

\`apply_rules(objects, rules, today)\` returns a dict from object id to \`"delete"\` or \`"to:<CLASS>"\` for objects that a rule acts on; a deletion wins over a transition. Objects no rule acts on are left out.

\`monthly_cost(objects, actions, prices)\` returns the monthly storage cost after the actions, rounded to cents: deleted objects cost nothing, transitioned ones are priced in their new class.`,
      starter: `def apply_rules(objects, rules, today):
    return {}

def monthly_cost(objects, actions, prices):
    return 0.0
`,
      solution: `def apply_rules(objects, rules, today):
    actions = {}
    for o in objects:
        age = today - o["created"]
        for r in rules:
            if not o["key"].startswith(r["prefix"]):
                continue
            if o.get("current", True):
                if "expire_days" in r and age >= r["expire_days"]:
                    actions[o["id"]] = "delete"
                    break
                if "transition_days" in r and age >= r["transition_days"] and o["class"] == "STANDARD":
                    actions.setdefault(o["id"], "to:" + r["transition_class"])
            else:
                since = today - o["noncurrent_since"]
                if "noncurrent_days" in r and since >= r["noncurrent_days"]:
                    actions[o["id"]] = "delete"
                    break
    return actions

def monthly_cost(objects, actions, prices):
    total = 0.0
    for o in objects:
        act = actions.get(o["id"])
        if act == "delete":
            continue
        cls = act[3:] if act else o["class"]
        total += o["gb"] * prices[cls]
    return round(total, 2)
`,
      checks: [
        { name: "Expiration and noncurrent versions", points: 12, tests: `O = [{"id": "a", "key": "checkpoints/r1/1.pt", "created": 0, "class": "STANDARD", "gb": 100},
     {"id": "b", "key": "checkpoints/r2/1.pt", "created": 80, "class": "STANDARD", "gb": 100},
     {"id": "c", "key": "checkpoints/r1/last.pt", "created": 0, "class": "STANDARD", "gb": 50, "current": False, "noncurrent_since": 90}]
R = [{"prefix": "checkpoints/", "expire_days": 30, "noncurrent_days": 7}]
assert apply_rules(O, R, 100) == {"a": "delete", "c": "delete"}
assert apply_rules(O, R, 95) == {"a": "delete"}, "c has been noncurrent for only 5 days"
` },
        { name: "Transitions by prefix", points: 12, tests: `O = [{"id": "d", "key": "datasets/archive/v1.tar", "created": 10, "class": "STANDARD", "gb": 1000},
     {"id": "e", "key": "datasets/v7/a.tar", "created": 10, "class": "STANDARD", "gb": 2000},
     {"id": "f", "key": "datasets/archive/v0.tar", "created": 0, "class": "GLACIER", "gb": 500}]
R = [{"prefix": "datasets/archive/", "transition_days": 30, "transition_class": "STANDARD_IA"}]
assert apply_rules(O, R, 100) == {"d": "to:STANDARD_IA"}
assert apply_rules(O, R, 20) == {}
R2 = R + [{"prefix": "datasets/archive/", "expire_days": 60}]
assert apply_rules(O, R2, 100) == {"d": "delete", "f": "delete"}, "deletion wins"
` },
        { name: "The bill after the rules", points: 10, tests: `O = [{"id": "a", "key": "checkpoints/r1/1.pt", "created": 0, "class": "STANDARD", "gb": 100},
     {"id": "b", "key": "checkpoints/r2/1.pt", "created": 80, "class": "STANDARD", "gb": 100},
     {"id": "c", "key": "checkpoints/r1/last.pt", "created": 0, "class": "STANDARD", "gb": 50, "current": False, "noncurrent_since": 90},
     {"id": "d", "key": "datasets/archive/v1.tar", "created": 10, "class": "STANDARD", "gb": 1000},
     {"id": "e", "key": "datasets/v7/a.tar", "created": 10, "class": "STANDARD", "gb": 2000}]
R = [{"prefix": "checkpoints/", "expire_days": 30, "noncurrent_days": 7},
     {"prefix": "datasets/archive/", "transition_days": 30, "transition_class": "STANDARD_IA"}]
P = {"STANDARD": 0.023, "STANDARD_IA": 0.0125}
assert monthly_cost(O, {}, P) == 74.75
assert monthly_cost(O, apply_rules(O, R, 100), P) == 60.8
` },
      ],
    },
  ],
};
