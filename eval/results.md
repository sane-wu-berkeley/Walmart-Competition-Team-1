# Gift Circles: evaluation results

Run with `python -m eval.run_eval` from the repo root (raw numbers in `eval/results.json`). Catalog: 102 sample products. Demo date: 2026-12-10. Scenario labels are Business and Validation's (`eval/scenarios.json`) and were not edited after seeing output. Ranker weights were not tuned.

## Headline

| Check | Ranker | Baseline |
|---|---|---|
| hit@3, 11 labeled scenarios | **6 / 11** | 1 / 11 |
| S06 (nothing can arrive in time) | Pass: 0 eligible, no picks | Same |
| Constraint violations (budget, stock, date), all runs | **0** | 0 |

Baseline = same filters, then sort by rating. It returns nearly the same three top-rated items for every request (P098, P089, P101), so it only hits when those happen to fit (S05).

## Per scenario (top 3 picks)

| ID | Ranker | Hit | Baseline | Hit | Eligible |
|---|---|---|---|---|---|
| S01 | P002, P004, P003 | no | P098, P089, P086 | no | 83 |
| S02 | P018, P025, P016 | yes | P098, P089, P101 | no | 37 |
| S03 | P053, P052, P051 | yes | P098, P089, P101 | no | 68 |
| S04 | P076, P071, P074 | yes | P098, P089, P101 | no | 72 |
| S05 | P091, P097, P096 | no | P098, P089, P086 | yes | 94 |
| S06 | none | n/a | none | n/a | 0 |
| S07 | P068, P065, P066 | yes | P098, P089, P101 | no | 72 |
| S08 | P002, P004, P003 | no | P098, P089, P086 | no | 83 |
| S09 | P002, P004, P003 | no | P098, P089, P086 | no | 96 |
| S10 | P002, P004, P003 | no | P098, P089, P086 | no | 83 |
| S11 | P053, P052, P051 | yes | P098, P089, P101 | no | 72 |
| S12 | P023, P033, P029 | yes | P098, P089, P101 | no | 80 |

S07 applies the refine text ("under $35") as a new budget.

### Two examples where the ranker beat the baseline

- **S02, $20 music gift needed tomorrow.** Ranker: Sony MDR-E9LPB headphones ($12.25) and Mi in-ear headphones ($14.99), both pickup tomorrow. Baseline: a $11.49 tumbler, a cookbook and a photo frame, which match nothing the giver asked for.
- **S03, hiker, $30.** Ranker: trail first aid pouch, merino hiking socks and a third trail item (P051). Baseline again returns the tumbler, cookbook and frame.

## Consent and unlink checks (Maya, S10 to S12)

| Check | Result |
|---|---|
| S10: unlink social, rerun | Social tag T3 gone; hints used stay T1, T2 |
| S10: top pick changes after unlink | **No** (P002 before and after) |
| S11: wishes and links switched off | No wish or link hints used (T1, T2 absent) |
| S12: Sam, sharing off | Zero hints; picks identical to the paired Quick Start run |

S10's top pick stays the same because Maya's wish and link hints, plus the giver's own "photography", still drive it. The scenario notes allowed for this outcome.

## Ablation: do hints help?

Same request each time, giver's interests fixed. Quick Start, then wishes and links, then social. Cases S08 to S11 (4 cases).

| Variant | hit@3 (of 4) |
|---|---|
| Quick Start | 1 |
| + wishes and links | 1 |
| + social | 1 |

No change, and the reason matters. S08 to S10 already give the giver's interest as "photography", which counts 1.0, so Maya's hints add nothing.

**Diagnostic (reported separately, not part of the 12 scored cases).** S08 to S10 rerun with the giver's interests left blank, so hints alone drive the picks:

| Variant | Top 3 | hit@3 (of 3) |
|---|---|---|
| Quick Start | P058, P061, P057 (beauty items) | 0 |
| + wishes and links | P002, P004, P003 (film, photo album) | 0 |
| + social | P002, P004, P003 | 0 |

Hints clearly change the picks: from unrelated beauty items to photography products. All three variants still score 0 hits because the labels name only cameras (see limitations).

## Matcher: TF-IDF vs keyword (13 labeled trend and link examples)

| Method | precision@3 | hit@3 |
|---|---|---|
| TF-IDF | 0.462 | 12 / 13 |
| Keyword count | 0.462 | 12 / 13 |

A tie. TF-IDF is better on the watercolor example; keyword is better on wireless earbuds. precision@3 cannot exceed 0.33 to 0.67 on most examples because they have only 1 or 2 acceptable products. No example is flagged as an assortment gap at the 0.25 cutoff. The Paterson film-developing tank, intended as the gap case, scores 0.29. The cutoff is kept at 0.25 as specified; the data owner should swap in a clearer off-catalog item for the demo.

## Hint reader (15 labeled wishes and links)

| Measure | Result |
|---|---|
| Expected tag found | 15 / 15 |
| Exact match to the label | 12 / 15 |

All three exact-match misses are extra brand tags (`brand:Nintendo`, `brand:Fujifilm`), which the contract allows but the labels do not list. Rerun on Dec 9 after the AI and copy hint-matching update; the earlier run found 14 / 15 (L6, the Gregory Kiro 20 daypack link, was missed).

## Limitations

- **Small scenario set.** 12 scripted scenarios, 11 scored. Treat the numbers as a demonstration, not a statistical estimate. Weights were not tuned on these scenarios.
- **Label scope.** Acceptable IDs for S01 and S08 to S10 list only cameras and a camera bag. Film (P002) and accessories rank first, and they are plausible photography gifts, so some "misses" are label-scope misses. Labels were left as written, per the plan.
- **Ablation cannot show hint value on the scored cases** because the giver's interest already covers the hint. The blank-interest diagnostic is the evidence that hints change picks.
- **Synthetic data.** Catalog, ETAs, Maya's posts and gift history are sample data. Some trend inputs are single-source (uncorroborated) and are labeled that way.
- **Matcher shows no advantage over keyword matching** on this small fixture set.
