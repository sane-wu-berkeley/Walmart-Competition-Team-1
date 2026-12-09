# Response to the judge-style review (Dec 9)

What changed for each item in `docs/judge_review.md`.

## Must change

1. **Show the ranker you evaluated: done.** The demo API now calls `service/ranking/ranker.py` through `service/demo_ranking.py`. The temporary heuristic and the `service/ranking/__init__.py` shim are gone. The adapter only leaves out previously gifted items (checkout refuses them anyway) and adds fulfillment options, reasons and the product-level trend badge. `rank()` gained an optional `limit`; scoring is unchanged and `eval/run_eval.py` reproduces the same numbers. **No tuning pass**, so the deck keeps saying "untuned".
   - New honest demo flip: Jordan enters **no interests** ($35, Dec 18). Hints on → ISO 400 film ("From a wish Maya saved"); hints off → Lip Balm Trio (generic popular pick). It matches the eval's no-giver-interest diagnostic.
   - **Link-to-shelf gap: not changed.** Saved links still use the stricter word-overlap matcher; TF-IDF is the trend matcher. Q&A #13 explains the difference.
2. **Fix the pilot claim: done.** The pilot is now sized to the break-even: 0.27 pp across all shoppers = 1.33 pp among 20% adopters → ~202K per arm, about 12 weeks at 5,000 a day. Slides 6–7, script, Q&A #18 and `business/pilot_plan.md` (update section) all match.
3. **Rewrite the business case: done.** Slide 6 leads with the decision rule (1.33 pp), anchors it to McKinsey's 10–15% personalization revenue lift (flagged as a different metric), shows break-even at 1M / 5M / 10M sessions (1.33 / 0.53 / 0.43 pp) and names repeat gifting and Marketplace gaps with a metric each. The scale rows are assumptions; the ROI workbook is unchanged.
4. **Say which challenges you solve: done, as appendix slide 8**, because the main deck stays at 7 slides for the 5-minute slot. It covers all 13 challenges as built, partly built, mocked or future, including gift registry (roadmap step 2 on slide 7).
5. **Replace the hero card: done.** The kids' cat-ear headphones no longer appear; the hints-off pick is a lip balm trio.

## Could change

- **More in the demo: partly done.** Added a giver-side line, "Your last gift to Maya: Compact Camera Tripod (holiday 2025). Sparky won't suggest it again." Gift note and link-to-shelf stay as Q&A beats, to keep the demo at 70 seconds.
- **Fewer voices: not changed.** That's Sane's call.
- **Time slot: done.** README now says the pitch is 5 minutes with a 70-second demo.
- **"6× the baseline": done** on slide 5 and in the script.
- **Hint-reader definition: done.** Slide 5 footnote and Q&A #10: 15/15 expected tag found, 12/15 exact.
- **TF-IDF vs keyword: done** (Q&A #13).
- **Trend and note limits: done.** Q&A #12 and #15, and the data appendix footer.

## Nice to have

- Shim deleted (see 1).
- Deck PDF exported. Backup video recorded: `media/gift_circles_backup_demo.mp4`.
- Rehearsal with a second driver: on the run sheet in `docs/rehearsal_checklist.md`; the team still has to do it.
- Slides, script, Q&A and `eval/results.md` numbers checked against each other.
