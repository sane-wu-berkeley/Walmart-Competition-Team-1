# Gift Circles: judge-style review

Written from the point of view of a case-competition judge, after reading the deck, presenter script, Q&A sheet, pilot plan and ROI workbook, and re-running the tests and eval on `main` (Dec 9). I did not click through the live demo in a browser, check the source links, or watch the backup video.

## Overall

I like this team. The idea is clear and a little different: the person who knows the right gift is the recipient, so let her choose what to share. The privacy handling reads as real design, not a disclaimer. You also report 6/11 instead of the flattering 11/11, which makes me trust the rest of the numbers. 22 tests pass and the eval reproduces.

My worries sit in three places. The demo isn't running the thing you evaluated. The pilot doesn't test the break-even you're asking Walmart to fund. And the live demo shows a small slice of what the brief asked for.

## Must change

**1. Show the ranker you evaluated** (owners: Bevis for `demo.py`, Mehreen for the ranker)
- The live demo runs the temporary heuristic ranker (`service/ranking.py`, loaded through the shim), not `service/ranking/ranker.py`.
- With the real ranker on the exact demo search (Maya, $35, Dec 18, photography + music), hints on gives the Altec Lansing waterproof speaker, then headphones, then film. Hints off gives headphones first. The clean "film vs headphones" flip on slide 3 does not reproduce.
- The assortment gap has the same problem. The demo's "no close match" comes from the token-overlap matcher. The TF-IDF matcher scores the Paterson tank at 0.29 on our fixture, above its own 0.25 gap cutoff.
- Slide 5's footnote admits the demo ranker is different, but a judge will still ask why.
- Fix: wire `rank()` into `demo.py` with a small adapter, then find a demo case that flips honestly.
- The ranker averages interest over all terms, so one unmatched hint term halves a product's interest score. That's the best place for the one allowed tuning pass. If it's done, the deck must say the weights were tuned once.

**2. Fix the pilot claim** (owner: Laura, then Sane for slides 6 and 7)
- The script says 1.33 points is "the threshold the pilot is designed to test." At 20% adoption, 1.33 points among users is only about 0.27 points across all assigned shoppers.
- 70,000 per arm can detect 0.5 points across all shoppers, which is about 2.5 points among users. That is nearly double the break-even.
- Laura's own pilot plan says the base case needs about 356,000 per arm.
- Either size the pilot near 200,000 per arm (roughly 80 days at 5,000 new shoppers a day; recompute this properly) or change what the pilot claims to test.

**3. Rewrite the business case** (owner: Laura)
- "The base case needs a larger lift to break even" is a self-defeating headline. Lead with the decision rule instead.
- Show the economics at a Walmart-realistic scale, not one million sessions.
- Say whether a 1.33-point lift on a 10% baseline (about 13% relative) is plausible, and anchor it to a published benchmark.
- Name the upside beyond conversion (repeat gifting, Marketplace expansion) and the metric that would test each.

**4. Say which challenges you solve** (owner: Sane)
- The brief says teams must show which customer and business challenges they address, and I couldn't find a slide that maps them.
- Add one slide marking each of the six customer and seven business challenges as built, mocked or future.
- Include the existing gift registry integration, which nothing in the deck mentions.

**5. Replace the hero card** (owner: Jessica or Sane)
- Slide 3's key example for a niece aged 18 to 24 is "iClever Kids Headphones." The full product name is a kids' headphone with cat ears.
- Use a different example, or add an age filter to the ranker.

## Could change

- **Show more in the live demo** (Sane, Ruoyu). It's 70 seconds of hints on and off. The gift note, last year's gift, the trending chip and the link-to-shelf match are in the appendix or not shown. Even one line like "you gave Maya this last year" would add wow factor cheaply.
- **Cut the number of voices** (Sane). Six presenters in five minutes means a lot of handoffs. Three or four voices would sound steadier.
- **Confirm the time slot** (Sane). The README walkthrough is four minutes, and the deck and script are five.
- **Frame the ranker result as "6× the baseline"** (Sane, Mehreen). A big 6/11 on its own reads as weak, so show the comparison and the hint-reader result next to it.
- **Tighten the hint-reader claim** (Yashi, Mehreen). Slide 5 says 15/15, which counts "expected tag found." Exact match is 12/15 because the reader also returns brand tags. Footnote the definition or fix the fixture labels.
- **Add a Q&A answer on TF-IDF vs keyword matching** (Mehreen). They tie on the 13 labeled examples (precision@3 0.462 each), so have a line ready.
- **Be upfront about trends and gift notes** (Yashi, xinyi). Trends are US-only and category-level, with no regional or social signal. Gift notes are templates, so "in my style" is only partly met. Say so before a judge does.

## Nice to have

- Delete the `service/ranking/__init__.py` shim once `demo.py` imports `service.ranking.ranker` directly.
- Confirm the backup video is saved and the deck PDF is exported.
- Do one rehearsal where someone other than Ruoyu drives the demo.
- Check that the same numbers appear on the slides, in the script and in `eval/results.md`. They do today. Keep it that way after any changes.

## What is already strong

- The Jordan and Maya story, from slide 1 to checkout.
- Recipient-controlled hints, with source chips and a one-switch off.
- Honest labeling: sample data, synthetic posts, "Demo: no real account is connected."
- The Q&A sheet, with one owner per question.
- A pilot plan that is careful about randomization, guardrails and spillover.
