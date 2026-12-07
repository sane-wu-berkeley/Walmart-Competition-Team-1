# Gift Circles evaluation handoff

Business and Validation wrote these labels from the team’s 102-product catalog and seeded Circle data before seeing ranking output. Catalog prices, positive stock, and at least one fulfillment path by the deadline were checked using the demo clock of December 10, 2026. Acceptable IDs represent scripted gift relevance judgments.

[Catalog snapshot](https://github.com/sane-wu-berkeley/Walmart-Competition-Team-1/blob/35d8537a8c20266d125b85df781073cacfc43960/data/catalog.json) · [Circle snapshot](https://github.com/sane-wu-berkeley/Walmart-Competition-Team-1/blob/35d8537a8c20266d125b85df781073cacfc43960/data/circle.json)

| ID | Scenario | Acceptable product IDs | Validation |
|---|---|---|---|
| S01 | Film photography graduation gift | P001, P005 | A camera or camera bag works as a standalone gift. Exclude out-of-stock P012 and late P014 from all picks. |
| S02 | Birthday gift needed tomorrow | P018, P025 | Both acceptable audio products fit $20 and qualify for next-day pickup. Check the returned fulfillment method and date. |
| S03 | Holiday gift for a hiker | P007, P008, P051, P052, P053 | Trail gear under $30. P006 exceeds the budget and P013 exceeds the budget and is out of stock. |
| S04 | Gift for a watercolor hobbyist | P070, P071, P072, P073 | Select painting-specific supplies from the catalog. The scripted recipient prefers watercolor. |
| S05 | Holiday gift for a home cook | P079, P083, P084, P089 | A kitchen scale, an air fryer, or a cookbook fits the stated interest. |
| S06 | Nothing can arrive in time | None | The deadline is the same day as the fixed demo date. Expect 0 eligible items, no picks, and a prompt to change the deadline. Score separately from hit@3. |
| S07 | Budget refinement | P063, P064, P065, P066, P067 | Run through the recommendation endpoint to exercise parsing. Every returned product must satisfy the refined budget. |
| S08 | Maya’s film-photography wish | P001, P005 | Credit the camera or camera bag. The evidence can use Maya’s approved wish. P044 was previously gifted and is excluded from acceptable IDs, with reranking governed by the history penalty. |
| S09 | Maya’s saved camera links | P009, P001, P010 | P009 is the direct L1 product match. P001 and P010 match her film-camera interests. Separately record whether the exact linked item appears. |
| S10 | Maya’s linked social signal | P001, P005, P006, P007, P008, P051, P052, P053 | Photography and trail gear count as acceptable on this mixed-interest case. Run before and after unlink with the same request. Regeneration should remove the social tag and its attribution. A top-pick change is the scripted hypothesis and may fail. |
| S11 | Maya with wishes and links switched off | P006, P007, P008, P051, P052, P053 | Turn off only wishes_links from the seeded profile. Social can remain active. Wish/link inputs and their attribution must disappear from giver-visible data and ranking. |
| S12 | Sam has sharing disabled | P029, P030, P031, P033, P037, P041 | Expect zero shared hints and matching recommendations to a paired Quick Start run with the same giver inputs. |

## Run instructions for Modeling and Evaluation

- Put the JSON at `eval/scenarios.json`. Reset seeded state before each scenario and variant. Run the standard filter-and-rating baseline and personalized ranker against the same catalog. Compare Quick Start, wishes plus links, and wishes plus links plus social on the same applicable Circle requests. Keep the giver’s interests, budget, deadline and catalog snapshot fixed. Record the specific cases and denominator for each comparison.
- Calculate hit@3 on the 11 cases with acceptable IDs as the share with at least one acceptable ID in the first three. Score S06 as a separate empty-result pass/fail. Count invalid picks separately for over-budget, out-of-stock or late gifts. Preserve the labels after seeing outputs.
- For S10, reset Maya to linked state and record top pick, used hint IDs and reasons. Unlink using the service and rerun the same request. Verify that T3 and its attribution disappear, plus that independently permitted wish/link hints remain. Report whether the top ID changes. The seeded social hint is hiking. Maya’s saved links include hiking items, so an unchanged pick can be explained by retained sources or ranking weights. Run an extra diagnostic with wishes/links off both before and after unlink if isolation is needed, with that diagnostic reported separately.
- On S11 and S12, verify both ranking inputs and giver-visible output. During the mock checkout flow verify private gift selections stay out of recipient-visible results and raw social content stays out of giver-visible results.
- Use Role 6’s labeled trend/link and hint-reader fixtures for the separate matcher precision@3 and link-tag checks. Ask Role 7 for per-case picks, hit@3 numerators and denominators, constraint violations, consent and empty-case results, matcher precision@3, and link-tag accuracy.

[Role 6 fixtures](https://github.com/sane-wu-berkeley/Walmart-Competition-Team-1/tree/35d8537a8c20266d125b85df781073cacfc43960/data/fixtures)

## GitHub branch review and preliminary checks

Reviewed all four visible branches on December 7, 2026. The `ai-copy` and `data/role6-deliverables` files were already represented on `main`. The `role4-api-demo` branch at `5b97c16` contains a working Python demo API, its temporary heuristic ranker, and a token-overlap link matcher. The formal Role 7 baseline comparison and TF-IDF results were absent from the visible branches. The scenario JSON follows the build guide’s contract. The integration branch uses `POST /api/recommendations`.

| Check on the integration branch | Observed |
|---|---|
| Existing HTTP tests | All 8 passed locally. |
| S06 empty result | Returned 0 eligible products and no picks. The frontend has copy asking for a different budget, date or fulfillment option. |
| S07 refinement | The current API ignores `refine_text`. It found 88 eligible products at the original $60 and 72 when the numeric budget was changed explicitly to $35. Use the updated budget field with this branch and verify free-text handling separately in the final flow. |
| S09 exact linked item | The top three included the acceptable half-frame camera P001. The directly linked Instax P009 stayed outside the top three. |
| S10 unlink | The active hint count fell from 3 to 2. P001 stayed first because the same request retained photography signals. |
| S10 isolated diagnostic | With wishes/links off in both runs, a $20 birthday request with a travel interest ranked hiking bottle P051 first while linked. After unlinking, the API returned general fallback picks with P089 first. The catalog has no travel-tagged product under that budget. This demonstrates a change in top pick when the social signal is isolated. Keep this diagnostic outside the 12 scored cases. |
| S11 and S12 | With wishes/links off, Maya’s one social hint remained active. Sam’s sharing-disabled case used zero hints. |

[GitHub branches](https://github.com/sane-wu-berkeley/Walmart-Competition-Team-1/branches) · [Integration snapshot](https://github.com/sane-wu-berkeley/Walmart-Competition-Team-1/tree/5b97c1681e19a44dd9fae9c5989eefad9f8fa68b) · [Integration PR](https://github.com/sane-wu-berkeley/Walmart-Competition-Team-1/pull/3)
